/* A área por objetivos (proposta, Marcel 30/12/2026: "que fique facilmente entendível"; "se precisar tirar algo do app me sugira,
   por exemplo os planos, etapas"). Em vez dos blocos Planos e Hábitos separados, cada objetivo (o plano de antes, com outro nome
   na tela) aparece inteiro: o nome, a etapa de agora e os passos dela (os hábitos e as próximas tarefas). A pessoa lê
   área → objetivo → etapa → passos de cima para baixo, sem abrir outra tela. Dois objetivos na mesma área = dois grupos. */
import { Text, View } from 'react-native';
import { diasPorExtenso, hoje, somarDias } from '../dados/datas';
import { chaveTarefa, useLoja, visivel } from '../dados/loja';
import { etapaAtual, etapasDe, valeNoDia } from '../dados/etapas';
import { semanaDoPlano } from '../dados/constancia';
import { medidaDe, valor } from '../dados/medidas';
import type { Area } from '../dados/tipos';
import { Acao, Cartao, LinhaBloco } from './ui';

export function ObjetivosDaArea({ area }: { area: Area }) {
  const { planos, feitos } = useLoja();
  const dia = hoje();
  const ativos = planos.filter(p => visivel(p) && p.area === area.id && p.status === 'ativo');
  return (
    <View>
      {ativos.map(p => {
        const es = etapasDe(p);
        const e = etapaAtual(p, dia);
        const habitos = p.habitos.filter(h => valeNoDia(p, h.etapa, dia));
        const tarefas = p.tarefas.filter(t => !(chaveTarefa(p.id, t.id) in feitos) && (!e || !t.etapa || t.etapa === e.id)).slice(0, 2);
        return (
          <Cartao key={p.id} cor={area.cor} className="mt-6">
            <Text className="font-titulo text-[24px] font-bold leading-7 tracking-tight text-texto">{p.nome}</Text>
            <Text className="mt-1 text-[15px] text-apagado">
              {e ? `Etapa ${es.findIndex(x => x.id === e.id) + 1} de ${es.length}: ${e.nome}` : `Semana ${semanaDoPlano(p, dia)} de ${p.semanas}`}
            </Text>
            <View className="mt-2">
              {habitos.map(h => {
                const m = medidaDe(h);
                return <LinhaBloco key={h.id} nome={h.nome} estado={m ? `${valor(m.alvo, m.unidade)} por dia` : diasPorExtenso(h.dias)} href={{ pathname: '/habito/[plano]/[id]', params: { plano: p.id, id: h.id } }} />;
              })}
              {tarefas.map(t => (
                <LinhaBloco key={t.id} nome={t.nome} estado={diaCurto(somarDias(p.inicio, t.dia), dia)} href={`/plano/${p.id}`} />
              ))}
            </View>
            <View className="mt-1">
              <Acao href={`/plano/${p.id}`}>Ver o objetivo</Acao>
            </View>
          </Cartao>
        );
      })}
      <View className="mt-5">
        <Acao mais href={{ pathname: '/plano/editar', params: { area: area.id } }}>
          Novo objetivo
        </Acao>
      </View>
    </View>
  );
}

const diaCurto = (d: string, hoje: string) => (d <= hoje ? 'hoje' : d === somarDias(hoje, 1) ? 'amanhã' : d.slice(8, 10) + '/' + d.slice(5, 7));
