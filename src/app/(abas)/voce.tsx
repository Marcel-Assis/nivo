/* Você (Caderno, prancha m4): a constância ("21 dias com algum passo", com os pontos das últimas 5 semanas; nada zera, um dia
   vazio não apaga nada), como cada plano foi nos últimos 7 dias, a conta e as coisas raras, tudo em texto, sem cartões. */
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { AvisoSair, useSair } from '../../conta/Sair';
import { Acao, Cartao, CampoIA, Frase, LinhaBloco, Marca, Ponto, Secao, Tela, Titulo } from '../../components/ui';
import { diasComFeito, placar, semanas } from '../../dados/constancia';
import { hoje, SEMANA_CURTA, somarDias } from '../../dados/datas';
import { useMemoria } from '../../assistente/memoria';
import { lista } from '../../assistente/conversas';
import { useConta } from '../../dados/conta';
import { useLoja, visivel } from '../../dados/loja';
import { configurado } from '../../dados/supabase';
import { useHomya } from '../../hojeJunto/HojeJunto';
import { abrirHomya } from '../../importar/entrar';
import { COR } from '../../tema/cores';
import { usePlano } from '../../plus/plano';
import { resumo, useAparencia } from '../../tema/aparencia';
import { DINHEIRO_COMPLETO } from '../../blocos/dinheiro/ligado';

export default function Voce() {
  const { email } = useConta();
  const saida = useSair();
  const { conversa, conversas, planos, feitos, areas } = useLoja();
  const nConversas = lista(conversas, conversa).length;
  const dia = hoje();
  const grade = semanas(dia, 5);
  const comFeito = diasComFeito(feitos);
  const nesta = grade[4].filter(d => comFeito.has(d)).length;
  const total = grade.flat().filter(d => comFeito.has(d)).length;
  const ativos = planos.filter(p => p.status === 'ativo' && visivel(p));
  const memoria = useMemoria();
  const plus = usePlano();
  const aparencia = useAparencia(); // frente 06
  const homya = useHomya();

  return (
    <Tela estreito>
      <CampoIA texto="Como foi meu mês?" />
      <Titulo sobre={email ?? undefined}>Você</Titulo>

      <Cartao>
      <Frase>
        {total ? <><Marca>{total} {total === 1 ? 'dia' : 'dias'}</Marca> com algum passo nas últimas 5 semanas.</> : 'Um passo hoje já conta. Seus dias aparecem aqui.'}
      </Frase>
      <Text className="-mt-4 mb-4 text-[15px] text-apagado">{nesta} de 7 nesta semana</Text>
      <View className="flex-row justify-between" style={{ maxWidth: 340 }}>
        {SEMANA_CURTA.map(s => (
          <Text key={s} className="w-8 text-center text-xs text-apagado">
            {s}
          </Text>
        ))}
      </View>
      {grade.map((sem, i) => (
        <View key={i} className="mt-2 flex-row justify-between" style={{ maxWidth: 340 }}>
          {sem.map(d => {
            const feito = comFeito.has(d);
            const futuro = d > dia;
            return (
              <View key={d} className="w-8 items-center" accessibilityLabel={`${d}: ${feito ? 'com passo' : 'sem passo'}`}>
                <View className={`h-3.5 w-3.5 rounded-full ${feito ? 'bg-texto' : futuro ? '' : 'bg-fraco'} ${d === dia ? 'border-2 border-lima' : ''}`} />
              </View>
            );
          })}
        </View>
      ))}
      <Text className="mt-4 text-[15px] text-apagado">Um dia sem nada não zera nada. O que conta é voltar.</Text>
      {/* compartilhar (28/12/2026): o recap da última semana, de segunda a domingo */}
      <View className="mt-2">
        <LinhaBloco nome="Sua semana" estado="Ver e compartilhar" href="/semana" />
      </View>
      </Cartao>

      {ativos.length ? (
        <Cartao>
          <Secao>Planos nos últimos 7 dias</Secao>
          {ativos.map(p => {
            const { previstos, feitos: f } = placar(p, somarDias(dia, -6), dia, feitos);
            return (
              <View key={p.id} className="min-h-toque flex-row items-center gap-2 py-1.5">
                <Ponto cor={areas.find(a => a.id === p.area)?.cor} />
                <Text className="flex-1 text-[17px] text-texto" numberOfLines={1}>
                  {p.nome}
                </Text>
                <Text className="text-[17px] text-apagado">{previstos ? `${f} de ${previstos}` : 'nada previsto'}</Text>
              </View>
            );
          })}
          <Acao href="/planos">Ver todos os planos</Acao>
        </Cartao>
      ) : null}

      <Cartao>
      <Secao>IA do Nivo</Secao>
      <Linha
        texto="O que o Nivo sabe de você"
        valor={memoria.pronto ? (memoria.itens.length ? String(memoria.itens.length) : 'nada ainda') : undefined}
        onPress={() => router.push('/memoria')}
      />
      <Linha texto="Conversas" valor={nConversas ? String(nConversas) : 'nenhuma ainda'} onPress={() => router.push('/conversas')} />
      </Cartao>

      <Cartao>
      {/* frente 08: o Plus numa linha (grátis ou até quando) e, para quem é admin, o painel */}
      <Linha
        texto="Nivo Plus"
        valor={plus.plus ? (plus.ate ? `até ${new Date(plus.ate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}` : 'ativo') : 'grátis'}
        onPress={() => router.push('/plus')}
      />
      {plus.admin ? <Linha texto="Painel do admin" onPress={() => router.push('/plus/admin')} /> : null}
      <Secao>Conta e mais</Secao>
      {!email && configurado ? <Linha texto="Entrar ou criar conta" onPress={() => router.push('/entrar')} /> : null}
      <Linha texto="Aparência" valor={resumo(aparencia.escolha)} onPress={() => router.push('/aparencia')} />
      <Linha texto="Rotina e escala" onPress={() => router.push('/rotina')} />
      <Linha texto="Dieta" onPress={() => router.push('/habito/dieta')} />
      <Linha texto="Ciclo" onPress={() => router.push('/habito/ciclo')} />
      {DINHEIRO_COMPLETO ? <Linha texto="Dinheiro" onPress={() => router.push('/dinheiro')} /> : null}
      <Linha texto="Avisos" onPress={() => router.push('/habito/avisos')} />
      {/* frente 07: Você › Homya (Trazer e Hoje junto); "Abrir o Homya" só para quem trouxe ou juntou (P8 do combinado) */}
      <Linha texto="Homya" valor={homya.ligado ? 'Hoje junto' : homya.trazidoEm ? 'trazido' : undefined} onPress={() => router.push('/homya')} />
      {homya.trazidoEm || homya.ligado ? <Linha texto="Abrir o Homya" onPress={abrirHomya} /> : null}
      <Linha texto="Conta" onPress={() => router.push('/conta' as never)} />
      {email ? <Linha texto="Sair deste aparelho" onPress={() => void saida.tentar()} /> : null}
      <AvisoSair aviso={saida.aviso} tentar={() => void saida.tentar()} />
      </Cartao>
      {!email ? (
        <Text className="mb-4 mt-2 text-[15px] text-apagado">
          {configurado ? 'Com a conta, seus planos ficam em qualquer aparelho e o Nivo responde de verdade.' : 'Por enquanto tudo fica neste aparelho.'}
        </Text>
      ) : null}
      {!email && configurado ? <Acao href="/entrar">Entrar ou criar conta</Acao> : null}
    </Tela>
  );
}

function Linha({ texto, valor, onPress }: { texto: string; valor?: string; onPress?: () => void }) {
  const conteudo = (
    <>
      <Text className="grow shrink-0 basis-auto text-[17px] text-texto">{texto}</Text>
      {valor ? <Text className="shrink text-right text-[17px] text-apagado" numberOfLines={1}>{valor}</Text> : null}
      {onPress ? <ChevronRight size={18} color={COR.apagado} /> : null}
    </>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[48px] flex-row items-center gap-3 py-1.5 active:opacity-70">
      {conteudo}
    </Pressable>
  ) : (
    <View className="min-h-[48px] flex-row items-center gap-3 py-1.5">{conteudo}</View>
  );
}
