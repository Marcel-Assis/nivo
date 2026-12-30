/* A Roda da Vida (proposta, Marcel 30/12/2026: "cada plano fazer subir cada nível dessas áreas"). As fatias são as próprias áreas
   da pessoa: nada de um segundo tipo de área. O nível de uma área vem do que ela fez nos planos dela e só sobe: um dia parado
   não tira nada (sem culpa, como a constância). Conta tudo do aparelho, sem tabela nova: os feitos já sobem para o banco.
   Pontos: cada hábito marcado num dia e cada tarefa feita = 1; cada etapa em que a pessoa disse "cheguei" = 5; plano terminado = 10. */
import { etapasDe } from './etapas';
import { somarDias } from './datas';
import type { Area, Plano } from './tipos';

/* quantos pontos cada nível pede (nível 0 a 10): o começo sobe rápido, depois pede mais. Um plano com 2 hábitos por dia
   chega ao nível 5 em cerca de 5 semanas e ao 10 em uns 4 meses. Depois do 10 a fatia fica cheia e os pontos seguem contando. */
export const LIMIARES = [0, 5, 15, 30, 50, 75, 105, 140, 180, 225, 275];
export const NIVEL_MAX = LIMIARES.length - 1;

export type NivelArea = { area: Area; pontos: number; nivel: number; falta: number; fracao: number; naSemana: number; subiu: boolean };

const planoDe = (chave: string) => (chave.startsWith('h:') ? chave.split(':')[2] : chave.startsWith('t:') ? chave.split(':')[1] : null);
const diaDe = (chave: string, quando: number) => (chave.startsWith('h:') ? chave.split(':')[1] : new Date(quando).toISOString().slice(0, 10));

export function nivelDe(pontos: number) {
  let n = 0;
  while (n < NIVEL_MAX && pontos >= LIMIARES[n + 1]) n++;
  const prox = LIMIARES[n + 1];
  return { nivel: n, falta: prox === undefined ? 0 : prox - pontos, fracao: prox === undefined ? 1 : (pontos - LIMIARES[n]) / (prox - LIMIARES[n]) };
}

/* o nível de cada área, na ordem das áreas. subiu = passou de nível nos últimos 7 dias (o lima da roda) */
export function roda(areas: Area[], planos: Plano[], feitos: Record<string, number>, dia: string): NivelArea[] {
  const areaDoPlano = new Map(planos.map(p => [p.id, p.area]));
  const desde = somarDias(dia, -6);
  const soma = new Map<string, { total: number; semana: number }>();
  const pôr = (area: string | undefined, n: number, quando: string) => {
    if (!area) return;
    const s = soma.get(area) ?? { total: 0, semana: 0 };
    s.total += n;
    if (quando >= desde && quando <= dia) s.semana += n;
    soma.set(area, s);
  };
  for (const [chave, quando] of Object.entries(feitos)) {
    const p = planoDe(chave);
    if (p) pôr(areaDoPlano.get(p), 1, diaDe(chave, quando));
  }
  for (const p of planos) {
    if (p.status === 'proposta') continue;
    for (const e of etapasDe(p)) if (e.chegou) pôr(p.area, 5, e.chegou);
    if (p.status === 'concluido') pôr(p.area, 10, new Date(p.atualizado).toISOString().slice(0, 10));
  }
  return areas.map(area => {
    const s = soma.get(area.id) ?? { total: 0, semana: 0 };
    const agora = nivelDe(s.total);
    return { area, pontos: s.total, ...agora, naSemana: s.semana, subiu: agora.nivel > nivelDe(s.total - s.semana).nivel };
  });
}
