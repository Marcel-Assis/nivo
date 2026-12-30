/* Revisão da semana com o Nivo (frente 05): os números saem daqui, no código (a IA nunca conta). Olha os últimos 7 dias até ontem:
   quantos passos o plano pedia e quantos a pessoa fez, por hábito. A conversa da área recebe a frase pronta, e o Nivo diz o que foi bem,
   pergunta se o "cheguei" da etapa aconteceu e oferece ajustar. Aparece na página do plano depois da primeira semana. */
import { diaDaSemana, entre, hoje, somarDias } from '../dados/datas';
import { chaveHabito, chaveTarefa } from '../dados/loja';
import { medidaDe } from '../dados/medidas';
import type { Plano } from '../dados/tipos';

export type Semana = { habitos: { nome: string; feitos: number; previstos: number }[]; tarefas: { feitas: number; total: number }; feitos: number; previstos: number };

/* os 7 dias até ontem; só os dias em que o plano já tinha começado */
export function semanaDo(p: Plano, feitos: Record<string, number>, registros: Record<string, number>, dia = hoje()): Semana {
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(dia, i - 7)).filter(d => d >= p.inicio);
  const habitos = p.habitos.map(h => {
    const m = medidaDe(h);
    const nos = dias.filter(d => h.dias.includes(diaDaSemana(d)));
    const ok = nos.filter(d => {
      const k = chaveHabito(d, p.id, h.id);
      return k in feitos || (!!m && (registros[k] ?? 0) >= m.alvo);
    }).length;
    return { nome: h.nome, feitos: ok, previstos: nos.length };
  });
  const daSemana = p.tarefas.filter(t => dias.includes(somarDias(p.inicio, t.dia)));
  const tarefas = { feitas: daSemana.filter(t => chaveTarefa(p.id, t.id) in feitos).length, total: daSemana.length };
  const somar = (f: (x: { feitos: number; previstos: number }) => number) => habitos.reduce((s, h) => s + f(h), 0);
  return { habitos, tarefas, feitos: somar(h => h.feitos) + tarefas.feitas, previstos: somar(h => h.previstos) + tarefas.total };
}

/* depois da primeira semana do plano, e só para plano ativo */
export const temRevisao = (p: Plano, dia = hoje()) => p.status === 'ativo' && entre(p.inicio, dia) >= 7;

export function pedidoRevisao(p: Plano, s: Semana, dia = hoje()) {
  const semana = Math.min(p.semanas, Math.floor(entre(p.inicio, dia) / 7) + 1);
  const hab = s.habitos.map(h => `${h.nome}: ${h.feitos} de ${h.previstos}`).join('; ');
  const tar = s.tarefas.total ? ` Tarefas: ${s.tarefas.feitas} de ${s.tarefas.total}.` : '';
  return `Revisão da semana do objetivo "${p.nome}" (semana ${semana} de ${p.semanas}). Nos últimos 7 dias fiz ${s.feitos} de ${s.previstos} passos. ${hab}.${tar} Como ajusto a próxima semana?`;
}
