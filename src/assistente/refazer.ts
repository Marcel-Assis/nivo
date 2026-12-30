/* "Você ficou 4 dias fora. Tudo bem." (frente 05): quando a vida aperta, o plano não amontoa nem dá bronca. Conta quantos dias a pessoa
   ficou sem nenhum passo num plano ativo e oferece 3 caminhos, com a data de chegada de cada um calculada aqui (nunca pela IA):
   continuar de onde parou (o plano anda os dias que ficou fora), uma versão mais leve (o Nivo refaz na conversa da área) ou seguir como está. */
import { entre, hoje, somarDias } from '../dados/datas';
import { chaveHabito, chaveTarefa } from '../dados/loja';
import type { Plano } from '../dados/tipos';

export const DIAS_FORA = 3; // a partir de quantos dias sem nenhum passo o plano oferece os caminhos
/* no objetivo de dinheiro o ritmo é de semana ou de mês (guardar no dia do pagamento): só depois de 2 semanas sem passo nem guardar */
export const foraDe = (p: { juntar?: unknown }) => (p.juntar ? 14 : DIAS_FORA);

/* dias sem nenhum passo no plano, contando até ontem, desde o último feito (ou desde o começo, ou desde a última escolha) */
export function diasFora(p: Plano, feitos: Record<string, number>, dia = hoje()) {
  if (p.status !== 'ativo') return 0;
  if (!p.habitos.length && !p.tarefas.length) return 0; // só o objetivo de dinheiro: não há passo para faltar
  const ontem = somarDias(dia, -1);
  const desde = [p.inicio, p.revisto ?? p.inicio].sort().at(-1)!;
  let ultimo = somarDias(desde, -1);
  for (let d = desde; d <= ontem; d = somarDias(d, 1)) if (p.habitos.some(h => chaveHabito(d, p.id, h.id) in feitos)) ultimo = d;
  /* tarefa feita conta pelo dia em que foi marcada */
  for (const t of p.tarefas) {
    const quando = feitos[chaveTarefa(p.id, t.id)];
    if (!quando) continue;
    const d = new Date(quando);
    const diaFeito = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (diaFeito >= desde && diaFeito <= ontem && diaFeito > ultimo) ultimo = diaFeito;
  }
  /* objetivo de dinheiro: guardar (ou tirar) também conta como ter passado pelo plano */
  for (const l of p.juntar?.lancamentos ?? []) if (l.dia >= desde && l.dia <= ontem && l.dia > ultimo) ultimo = l.dia;
  return Math.max(0, entre(ultimo, ontem));
}

export const chegadaDe = (p: Plano, empurrar = 0) => somarDias(p.inicio, p.semanas * 7 - 1 + empurrar);

/* a frase que vai para a conversa da área quando a pessoa pede a versão mais leve */
export const pedidoMaisLeve = (p: Plano, dias: number) =>
  `Fiquei ${dias} dias fora do objetivo "${p.nome}" (${p.habitos.map(h => `${h.nome}${h.alvo ? `, ${h.alvo}` : ''}`).join('; ')}). Monta uma versão mais leve dele, com menos dias e passos menores, para eu voltar sem peso.`;
