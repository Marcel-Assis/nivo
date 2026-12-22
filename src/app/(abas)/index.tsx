/* Hoje: a tela inicial. Só o próximo passo de cada plano (proposta de visual v1, 22/12/2026): no alto, o campo do assistente
   ("Hoje estou sem tempo…": a pessoa conta como está o dia e o Nivo ajusta); o cartão lima responde "quanto falta?" (feitos e minutos)
   com 3 degraus que escurecem; depois "Seus passos", um cartão por passo, com a cor do plano à esquerda e o marcar à direita.
   O feito vai para o fim. O que ficou para trás não amontoa no dia: fica recolhido, com "Hoje" em cada linha e "Reorganizar com o Nivo". */
import { router } from 'expo-router';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Botao, CampoIA, Escada, Passo, Secao, Tela } from '../../components/ui';
import { curto, hoje } from '../../dados/datas';
import { useLoja, visivel, type ItemDoDia } from '../../dados/loja';
import { maisPasso, progresso } from '../../dados/medidas';
import { COR } from '../../tema/cores';
import { corDoPlano } from '../../tema/useCores';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeDe = (i: ItemDoDia) => (i.tipo === 'habito' ? i.habito.nome : i.tarefa.nome);

/* minutos que ainda faltam num passo: o hábito em minutos (o que falta do alvo) ou o tempo escrito no alvo ("15 min", "1 h") */
function minutosDe(i: ItemDoDia) {
  if (i.feito || i.tipo !== 'habito') return 0;
  if (i.medida?.unidade === 'min') return Math.max(0, i.medida.alvo - i.valor);
  if (i.medida?.unidade === 'h') return Math.max(0, i.medida.alvo - i.valor) * 60;
  const m = i.habito.alvo?.match(/(\d+)\s*(min|h)\b/);
  return m ? Number(m[1]) * (m[2] === 'h' ? 60 : 1) : 0;
}
const tempo = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`);

export default function Hoje() {
  const { doDia, atrasadas, alternar, marcar, somar, paraODia, avulsa, planos } = useLoja();
  const dia = hoje();
  const itens = doDia(dia);
  const atras = atrasadas(dia);
  const feitos = itens.filter(i => i.feito).length;
  const ativos = planos.filter(p => p.status === 'ativo' && visivel(p));
  const rotina = ativos.flatMap(p => p.rotina.map(b => ({ ...b, plano: p.nome }))).sort((a, b) => a.hora.localeCompare(b.hora));
  const [abrirAtras, setAbrirAtras] = useState(false);
  const [nova, setNova] = useState('');
  const vazio = ativos.length === 0 && itens.length === 0 && atras.length === 0;
  const d = new Date();
  const data = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
  const faltaMin = itens.reduce((s, i) => s + minutosDe(i), 0);
  const falta = itens.length - feitos;
  const degraus = itens.length ? Math.round((feitos / itens.length) * 3) : 0;

  return (
    <Tela estreito>
      <CampoIA texto={vazio ? 'Quero começar um plano…' : 'Hoje estou sem tempo…'} />
      <Text className="text-[15px] font-semibold text-apagado">{data}</Text>
      <Text className="mb-4 font-titulo text-[34px] font-bold leading-[38px] text-texto">Hoje</Text>

      {vazio ? (
        <View className="rounded-3xl bg-lima p-5">
          <Text className="font-titulo text-[28px] font-bold leading-8 text-sobre-lima">Aonde você quer chegar?</Text>
          <Text className="mb-5 mt-2 text-base text-sobre-lima">Conte numa frase, como "quero voltar a correr". O Nivo monta o caminho em passos pequenos e eles aparecem aqui.</Text>
          <View className="self-start">
            <Botao href="/conversa">Começar um plano</Botao>
          </View>
        </View>
      ) : (
        <>
          <View
            className="flex-row items-center gap-4 rounded-3xl bg-lima p-4 pl-5"
            accessibilityLabel={`${feitos} de ${itens.length} feitos hoje${falta ? `, faltam ${faltaMin ? tempo(faltaMin) : falta}` : ''}`}
          >
            <View className="flex-1">
              <Text className="font-titulo text-[30px] font-bold leading-[32px] text-sobre-lima">
                {itens.length ? `${feitos} de ${itens.length}` : 'Dia livre'}
              </Text>
              <Text className="mt-1 text-[15px] text-sobre-lima">
                {!itens.length
                  ? 'Nada marcado nos seus planos hoje'
                  : falta === 0
                    ? 'feitos · o dia está em dia'
                    : `feitos · faltam ${faltaMin ? tempo(faltaMin) : falta === 1 ? '1 passo' : `${falta} passos`}`}
              </Text>
            </View>
            <View style={{ width: 70 }}>
              <Escada total={3} feitos={degraus} altura={52} sobreCor />
            </View>
          </View>

          {itens.length ? <Secao>Seus passos</Secao> : null}
          {itens.map(i => {
            const cor = corDoPlano(planos, i.plano.id).valor;
            const medida = i.tipo === 'habito' ? i.medida : null;
            return (
              <Passo
                key={i.chave}
                titulo={nomeDe(i)}
                detalhe={detalheDe(i)}
                cor={cor}
                feito={i.feito}
                onMarcar={() => marcar(i)}
                onAbrir={i.tipo === 'habito' ? () => router.push({ pathname: '/habito/[plano]/[id]', params: { plano: i.plano.id, id: i.habito.id } }) : undefined}
                direita={
                  medida && !i.feito ? (
                    <Pressable
                      onPress={() => somar(i.chave, medida.passo, medida)}
                      accessibilityRole="button"
                      accessibilityLabel={`Somar ${maisPasso(medida)} em ${nomeDe(i)}`}
                      className="min-h-toque justify-center rounded-full bg-sup2 px-3 hover:opacity-80"
                    >
                      <Text className="text-sm font-semibold text-texto">{maisPasso(medida)}</Text>
                    </Pressable>
                  ) : null
                }
              />
            );
          })}
          <View className="mt-1 min-h-[60px] flex-row items-center gap-3 rounded-[20px] border border-dashed border-borda px-4">
            <Plus size={20} color={COR.apagado} strokeWidth={2} />
            <TextInput
              value={nova}
              onChangeText={setNova}
              onSubmitEditing={() => {
                avulsa(nova);
                setNova('');
              }}
              placeholder="Adicionar um passo para hoje"
              placeholderTextColor={COR.apagado}
              returnKeyType="done"
              accessibilityLabel="Adicionar um passo para hoje"
              className="flex-1 py-3 text-texto"
              style={{ fontSize: 17 }}
            />
          </View>

          {atras.length ? (
            <>
              <Pressable
                onPress={() => setAbrirAtras(a => !a)}
                accessibilityRole="button"
                accessibilityState={{ expanded: abrirAtras }}
                className="mt-6 min-h-toque flex-row items-center gap-2"
              >
                {abrirAtras ? <ChevronDown size={18} color={COR.apagado} /> : <ChevronRight size={18} color={COR.apagado} />}
                <Text className="flex-1 text-sm font-semibold text-apagado">Ficou para trás ({atras.length})</Text>
              </Pressable>
              {abrirAtras ? (
                <>
                  {atras.map(i => (
                    <Passo
                      key={i.chave}
                      titulo={i.tarefa.nome}
                      detalhe={`Era para ${curto(i.data)}${visivel(i.plano) ? ` · ${i.plano.nome}` : ''}`}
                      cor={corDoPlano(planos, i.plano.id).valor}
                      onMarcar={() => alternar(i.chave)}
                      direita={
                        <Pressable
                          onPress={() => paraODia(i.plano.id, i.tarefa.id, dia)}
                          accessibilityRole="button"
                          accessibilityLabel={`Trazer ${i.tarefa.nome} para hoje`}
                          className="min-h-toque justify-center rounded-full bg-sup2 px-3"
                        >
                          <Text className="text-sm font-semibold text-texto">Hoje</Text>
                        </Pressable>
                      }
                    />
                  ))}
                  <Text className="mt-1 text-sm text-apagado">Nada disso entra sozinho no seu dia. Traga o que couber, ou peça ao Nivo para redistribuir.</Text>
                  <View className="mt-3 self-start">
                    <Botao
                      tipo="secundario"
                      onPress={() => router.push({ pathname: '/conversa', params: { texto: `Ficaram ${atras.length} passos para trás. Reorganize sem me sobrecarregar.` } })}
                    >
                      Reorganizar com o Nivo
                    </Botao>
                  </View>
                </>
              ) : null}
            </>
          ) : null}

          {rotina.length ? (
            <>
              <Secao>Rotina do dia</Secao>
              <View className="rounded-3xl border border-linha bg-cartao px-4 py-1">
                {rotina.map((b, n) => (
                  <View key={`${b.hora}${b.nome}`} className={`min-h-[52px] flex-row items-center gap-4 py-2.5 ${n ? 'border-t border-linha' : ''}`}>
                    <Text className="w-12 text-sm font-semibold text-apagado">{b.hora}</Text>
                    <Text className="flex-1 text-base text-texto">{b.nome}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </>
      )}
    </Tela>
  );
}

/* "Plano · tempo": de qual plano vem e quanto leva (ou quanto já foi, no hábito que se mede). Hábito sem plano diz "Hábito". */
function detalheDe(i: ItemDoDia) {
  const origem = visivel(i.plano) ? i.plano.nome : i.tipo === 'habito' ? 'Hábito' : 'Passo solto';
  const quanto = i.tipo === 'habito' ? (i.medida ? progresso(i.valor, i.medida) : i.habito.alvo) : null;
  return [origem, quanto].filter(Boolean).join(' · ');
}
