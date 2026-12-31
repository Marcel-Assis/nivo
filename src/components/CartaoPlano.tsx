/* O plano proposto, na conversa (Caderno: sem cartão), enxuto (Marcel, 28/12/2026: "o mais minimalista possível, com agrupamentos
   que se expandem"): o ritmo em cinza, o nome em Bricolage e duas linhas recolhidas. "O que tem" mostra o resumo ("3 hábitos · 4 tarefas")
   e abre os grupos, na ordem em que o plano foi montado: De fora (com a fonte), De você, Etapas (com o "cheguei" da primeira), Hábitos,
   Tarefas (com o dia), Compromissos, Listas e Anotações; grupo sem nada não aparece. "Área" mostra a escolhida e abre a escolha
   (já aberta quando falta escolher). Depois o botão cheio "Começar este plano". */
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { diasPorExtenso, somarDias } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { medidaDe, valor } from '../dados/medidas';
import type { Plano } from '../dados/tipos';
import { CORES_AREA } from '../tema/useCores';
import { EscolherArea, NOVA } from './EscolherArea';
import { Abrir, Acao, Botao, LinhaBloco, Secao } from './ui';
import { useExtras } from '../blocos/habitos/guardar';
import { DESCANSO_PADRAO, lerTreino, metaDoExercicio } from '../blocos/habitos/treino';

/* textoAceitar: a prévia da próxima etapa de um plano que já existe ("Pôr nesta etapa"): sem escolher área */
export function CartaoPlano(o: { plano: Plano; area?: string; onAceitar?: (area: string) => void; onMudar?: () => void; textoAceitar?: string }) {
  const { plano, area, onAceitar, onMudar, textoAceitar } = o;
  const { areas, criarArea } = useLoja();
  const extras = useExtras();
  const proposta = plano.status === 'proposta';
  /* a área nova que o Nivo sugeriu entra marcada; só vira área de verdade no "Começar este plano" */
  const sugerida = plano.areaSugerida && !areas.some(a => a.nome.toLowerCase() === plano.areaSugerida!.toLowerCase()) ? plano.areaSugerida : undefined;
  const [escolhida, setEscolhida] = useState<string | undefined>(
    plano.area ?? area ?? (sugerida ? NOVA : areas.find(a => a.nome.toLowerCase() === plano.areaSugerida?.toLowerCase())?.id ?? (areas.length === 1 ? areas[0].id : undefined)),
  );
  const comecar = () => {
    if (!escolhida || !onAceitar) return;
    if (escolhida === NOVA && sugerida) return onAceitar(criarArea(sugerida, CORES_AREA[areas.length % 4].k).id);
    onAceitar(escolhida);
  };
  const ate = curtoDia(somarDias(plano.inicio, plano.semanas * 7 - 1));
  const grupos = !!(plano.fontes?.length || plano.etapas?.length || plano.listas?.length || plano.compromissos?.length);
  const conta = (n: number | undefined, um: string, varios: string) => (n ? `${n} ${n === 1 ? um : varios}` : '');
  const resumo = [
    conta(plano.etapas?.length, 'etapa', 'etapas'),
    conta(plano.habitos.length, 'hábito', 'hábitos'),
    conta(plano.tarefas.length, 'tarefa', 'tarefas'),
    conta(plano.compromissos?.length, 'compromisso', 'compromissos'),
    conta(plano.listas?.length, 'lista', 'listas'),
  ]
    .filter(Boolean)
    .slice(0, 3)
    .join(' · ');
  const nomeArea = escolhida === NOVA ? sugerida : areas.find(a => a.id === escolhida)?.nome;
  return (
    <View>
      <Text className="text-[15px] text-apagado">{proposta ? `Objetivo · ${plano.semanas} semanas · até ${ate}` : `${plano.semanas} semanas`}</Text>
      <Text className="mb-2 mt-0.5 font-titulo text-[22px] font-bold leading-[27px] tracking-tight text-texto">{plano.nome}</Text>
      <Abrir nome="O que tem" resumo={resumo}>
        {plano.fontes?.length ? (
          <>
            <Secao>De fora</Secao>
            {plano.fontes.map(f => (
              <Pressable key={f.url + f.texto} accessibilityRole="link" accessibilityHint="Abre a fonte" onPress={() => Linking.openURL(f.url)} className="min-h-toque justify-center py-1 active:opacity-70">
                <Text className="text-[17px] leading-6 text-texto">{f.texto}</Text>
                <Text className="text-[15px] text-apagado">{[f.fonte, dominio(f.url)].filter(Boolean).join(' · ')}</Text>
              </Pressable>
            ))}
          </>
        ) : null}
        {plano.usou?.length ? (
          <>
            <Secao>De você</Secao>
            {plano.usou.map(u => (
              <Text key={u} className="py-2 text-[17px] leading-6 text-texto">
                {u}
              </Text>
            ))}
          </>
        ) : null}
        {plano.etapas?.length ? (
          <>
            <Secao>Etapas</Secao>
            {plano.etapas.map((e, i) => (
              <View key={`${i}-${e.nome}`}>
                <LinhaBloco nome={`${i + 1}. ${e.nome}`} estado={`${e.semanas} sem`} destaque={i === 0} />
                {i === 0 && e.cheguei ? <Text className="-mt-1 pb-1 text-[15px] text-apagado">Cheguei: {e.cheguei}</Text> : null}
              </View>
            ))}
          </>
        ) : null}

        {grupos && plano.habitos.length ? <Secao>Hábitos</Secao> : null}
        {plano.habitos.map(h => {
          const m = medidaDe(h);
          const t = h.tipo === 'gym' ? lerTreino(extras.de(`${plano.id}:${h.id}`).treino) : null;
          return (
            <View key={h.id}>
              <LinhaBloco nome={h.nome} estado={m ? valor(m.alvo, m.unidade) : diasPorExtenso(h.dias)} />
              {/* o treino que o Nivo montou: cada ficha com os dias e os exercícios (séries × repetições) */}
              {t?.fichas.map(f => (
                <View key={f.id} className="mb-2 mt-1">
                  <Text className="text-[15px] font-semibold text-texto">{`${f.nome} · ${diasPorExtenso(f.dias)}`}</Text>
                  {f.ex.map(id => {
                    const e = t.ex.find(x => x.id === id);
                    return (
                      <View key={id} className="flex-row justify-between py-0.5">
                        <Text className="shrink text-[15px] text-apagado">{e?.nome}</Text>
                        <Text className="ml-3 text-[15px] text-apagado">{metaDoExercicio(e)}</Text>
                      </View>
                    );
                  })}
                </View>
              ))}
              {t?.fichas.length ? <Text className="mb-1 text-[15px] text-apagado">{`Descanso de ${t.descanso ?? DESCANSO_PADRAO} s entre séries. Dá para mudar depois, no Editar do treino.`}</Text> : null}
            </View>
          );
        })}
        {grupos && plano.tarefas.length ? (
          <>
            <Secao>Tarefas</Secao>
            {[...plano.tarefas]
              .sort((x, y) => x.dia - y.dia)
              .slice(0, 5)
              .map(t => (
                <LinhaBloco key={t.id} nome={t.nome} estado={quando(somarDias(plano.inicio, t.dia), plano.inicio)} />
              ))}
            {plano.tarefas.length > 5 ? <Text className="pb-1 text-[15px] text-apagado">e mais {plano.tarefas.length - 5} no objetivo inteiro</Text> : null}
          </>
        ) : plano.tarefas.length ? (
          <LinhaBloco nome={plano.tarefas.length === 1 ? '1 tarefa com data' : `${plano.tarefas.length} tarefas com data`} />
        ) : null}
        {plano.compromissos?.length ? (
          <>
            <Secao>{plano.compromissos.length === 1 ? 'Compromisso' : 'Compromissos'}</Secao>
            {plano.compromissos.map(c => (
              <LinhaBloco key={c.dia + c.nome} nome={c.nome} estado={diaEHora(c.dia, c.hora)} />
            ))}
          </>
        ) : null}
        {plano.listas?.map(l => (
          <View key={l.nome}>
            <Secao>Lista: {l.nome}</Secao>
            {l.itens.map(i => (
              <LinhaBloco key={i} nome={i} />
            ))}
          </View>
        ))}
        {plano.anotacoes?.length ? (
          <>
            <Secao>{plano.anotacoes.length === 1 ? 'Anotação' : 'Anotações'}</Secao>
            {plano.anotacoes.map(a => (
              <Text key={a} className="py-1 text-[17px] leading-6 text-texto">
                {a}
              </Text>
            ))}
          </>
        ) : null}
        <View className="mt-1">
          <Acao href={`/plano/${plano.id}`}>Ver o objetivo inteiro</Acao>
        </View>
      </Abrir>
      {proposta && onAceitar ? (
        <>
          {textoAceitar ? null : (
            <Abrir nome="Área" resumo={nomeArea ? (escolhida === NOVA ? `${nomeArea} (nova)` : nomeArea) : 'escolher'} aberto={!escolhida}>
              <EscolherArea valor={escolhida} onEscolher={setEscolhida} sugerida={sugerida} titulo={null} />
            </Abrir>
          )}
          <View className="mt-4 gap-1">
            <Botao desligado={!textoAceitar && !escolhida} onPress={textoAceitar ? () => onAceitar(area ?? '') : comecar}>
              {textoAceitar ?? 'Começar este objetivo'}
            </Botao>
            {onMudar ? (
              <Botao onPress={onMudar} tipo="secundario">
                Mudar algo
              </Botao>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const curtoDia = (dia: string) => `${Number(dia.slice(8, 10))}/${MESES[Number(dia.slice(5, 7)) - 1]}`;
/* o dia da tarefa contado do começo do plano: "hoje", "amanhã", o dia da semana nesta semana, senão "15/fev" */
function quando(dia: string, inicio: string) {
  const n = Math.round((new Date(`${dia}T12:00:00`).getTime() - new Date(`${inicio}T12:00:00`).getTime()) / 864e5);
  if (n <= 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n < 7) return SEMANA[new Date(`${dia}T12:00:00`).getDay()];
  return curtoDia(dia);
}
/* "15/mar · 14h" (o dia da prova, a inscrição) */
export const diaEHora = (dia: string, hora: string | null) => (hora ? `${curtoDia(dia)} · ${Number(hora.slice(0, 2))}h${hora.endsWith(':00') ? '' : hora.slice(3)}` : curtoDia(dia));
export const dominio = (url: string) => {
  const m = /^https:\/\/(?:www\.)?([^/]+)/.exec(url);
  return m ? m[1] : '';
};
