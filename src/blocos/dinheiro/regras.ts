/* Frente 04: o dinheiro pessoal (a Finanças pessoal que saiu do Homya; regras nos catálogos dinheiro.* do homya-app).
   Só regras puras, sem tela e sem guardar nada. No Nivo tudo é da pessoa: sem bolsos (até o Gus decidir), sem dividir com morador,
   sem mercado da casa. Valores em centavos (número inteiro), meses em 'AAAA-MM', dias em 'AAAA-MM-DD' no fuso do aparelho. */
import { diaDe, entre, novoId, somarDias } from '../../dados/datas';

/* ---------- tipos de gasto e os três grupos do plano 50/30/20 ---------- */
export type Grupo = 'necessidades' | 'desejos' | 'guardar';
export const TIPOS = [
  { k: 'moradia', nome: 'Moradia', grupo: 'necessidades' },
  { k: 'contas', nome: 'Contas de casa', grupo: 'necessidades' },
  { k: 'mercado', nome: 'Mercado', grupo: 'necessidades' },
  { k: 'transporte', nome: 'Transporte', grupo: 'necessidades' },
  { k: 'saude', nome: 'Saúde', grupo: 'necessidades' },
  { k: 'educacao', nome: 'Educação', grupo: 'necessidades' },
  { k: 'restaurante', nome: 'Comer fora', grupo: 'desejos' },
  { k: 'lazer', nome: 'Lazer', grupo: 'desejos' },
  { k: 'compras', nome: 'Compras', grupo: 'desejos' },
  { k: 'assinaturas', nome: 'Assinaturas', grupo: 'desejos' },
  { k: 'outros', nome: 'Outros', grupo: 'desejos' },
  { k: 'dividas', nome: 'Dívidas', grupo: 'guardar' },
  { k: 'cartao', nome: 'Cartão', grupo: 'necessidades' },
] as const satisfies readonly { k: string; nome: string; grupo: Grupo }[];
export type TipoGasto = (typeof TIPOS)[number]['k'];
export const nomeDoTipo = (k: string) => TIPOS.find(t => t.k === k)?.nome ?? 'Outros';
export const grupoDoTipo = (k: string): Grupo => TIPOS.find(t => t.k === k)?.grupo ?? 'desejos';
export const NOME_GRUPO: Record<Grupo, string> = { necessidades: 'Essencial', desejos: 'Desejos', guardar: 'Guardar' };
/* os tipos que a pessoa escolhe num gasto (o cartão é uma conta, não um tipo de gasto) */
export const TIPOS_DE_GASTO = TIPOS.filter(t => t.k !== 'cartao' && t.k !== 'dividas');

/* o tipo pelo nome, quando a pessoa não escolhe ("Uber" vira Transporte) */
const PALAVRAS: [TipoGasto, RegExp][] = [
  ['moradia', /aluguel|condom[ií]nio|iptu|financiamento/],
  ['contas', /\bluz\b|energia|[aá]gua|\bg[aá]s\b|internet|telefone|celular|net\b/],
  ['mercado', /mercado|feira|padaria|a[çc]ougue|hortifruti|atacad/],
  ['transporte', /uber|99|[oô]nibus|metr[oô]|gasolina|combust[ií]vel|estacionamento|ped[aá]gio|t[aá]xi/],
  ['saude', /farm[aá]cia|rem[eé]dio|m[eé]dico|consulta|dentista|plano de sa[uú]de|academia|exame/],
  ['educacao', /curso|escola|faculdade|livro|mensalidade/],
  ['restaurante', /restaurante|lanche|ifood|pizza|caf[eé]|bar\b|almo[çc]o|jantar|delivery/],
  ['assinaturas', /netflix|spotify|prime|disney|youtube|assinatura|max\b|globoplay/],
  ['lazer', /cinema|show|viagem|passeio|ingresso|jogo/],
  ['compras', /roupa|sapato|loja|shopping|presente|eletr[oô]nico/],
];
export function tipoPeloNome(nome: string): TipoGasto {
  const n = nome.toLowerCase();
  return PALAVRAS.find(([, re]) => re.test(n))?.[0] ?? 'outros';
}

/* ---------- valores ---------- */
/* "1.234,56", "1234,5", "80", "R$ 12" viram centavos; vazio ou inválido = null */
export function lerValor(s: string): number | null {
  const t = s.replace(/r\$|\s/gi, '');
  if (!t) return null;
  let n: number;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) n = Number(t.replace(/\./g, '').replace(',', '.'));
  else if (/^\d+(,\d{1,2})?$/.test(t)) n = Number(t.replace(',', '.'));
  else if (/^\d+\.\d{1,2}$/.test(t)) n = Number(t);
  else return null;
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}
/* centavos para "R$ 1.234,56" (sem centavos quando é redondo: "R$ 1.240"); com espaço que não quebra depois do R$ */
export function reais(c: number, sempreCentavos = false) {
  const neg = c < 0;
  const v = Math.abs(Math.round(c));
  const inteiro = String(Math.floor(v / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cent = v % 100;
  return `${neg ? '−' : ''}R$\u00a0${inteiro}${cent || sempreCentavos ? ',' + String(cent).padStart(2, '0') : ''}`;
}
/* o valor no campo, para editar: "1234,56" ou "80" */
export const noCampo = (c: number | null) => (c == null ? '' : c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100));
/* arredonda para o passo (de 50 em 50 reais = 5000 centavos) */
export const arredondar = (c: number, passo = 5000) => Math.round(c / passo) * passo;

/* ---------- meses ---------- */
export const mesDe = (dia: string) => dia.slice(0, 7);
export function somarMeses(mes: string, n: number) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export const mesesEntre = (de: string, ate: string) => {
  const [a1, m1] = de.split('-').map(Number);
  const [a2, m2] = ate.split('-').map(Number);
  return (a2 - a1) * 12 + (m2 - m1);
};
export const diasNoMes = (mes: string) => {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m, 0).getDate();
};
/* o dia N naquele mês (dia 31 em fevereiro vira o último dia) */
export const diaNoMes = (mes: string, dia: number) => `${mes}-${String(Math.min(dia, diasNoMes(mes))).padStart(2, '0')}`;
const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeDoMes = (mes: string) => NOMES_MES[Number(mes.slice(5, 7)) - 1];
export const nomeDoMesComAno = (mes: string, hojeMes: string) => (mes.slice(0, 4) === hojeMes.slice(0, 4) ? nomeDoMes(mes) : `${nomeDoMes(mes)} de ${mes.slice(0, 4)}`);

/* ---------- os documentos (cada um vira uma linha da tabela dinheiro, documento inteiro) ---------- */
export type Repete = 'mes' | 'uma' | { parcelas: number };
export type Pago = { valor: number; dia: string } | { deixada: true };
export type Conta = {
  id: string;
  nome: string;
  tipo: TipoGasto;
  /* null = o valor varia (luz, água): anota quando chega */
  valor: number | null;
  /* mudou o valor fixo: vale a partir daquele mês (os meses antes, ainda sem pagar, guardam o de antes) */
  trocas?: { desde: string; valor: number | null }[];
  dia: number; // vencimento, 1 a 31
  inicio: string; // mês em que começa
  repete: Repete;
  fim: string | null; // último mês (encerrada)
  /* só no tipo cartão: o dia em que a fatura fecha (sem ele, 7 dias antes do vencimento) */
  fecha?: number | null;
  pagos: Record<string, Pago>; // por mês
  divida?: string | null; // a dívida que esta parcela abate
  area: string | null;
  atualizado: number;
};
export type Forma = 'pix' | 'debito' | 'cartao' | 'dinheiro';
export type Gasto = {
  id: string;
  nome: string;
  valor: number;
  dia: string;
  tipo: TipoGasto;
  forma: Forma;
  cartao: string | null; // a conta do cartão (forma cartão)
  parcela?: { g: string; i: number; n: number } | null; // compra parcelada: grupo, qual, de quantas
  area: string | null;
  atualizado: number;
};
/* uma fonte de renda (salário, freela). valor null = varia: entra pelo que caiu (as entradas com a fonte) */
export type Fonte = { id: string; nome: string; valor: number | null; dia: number | null; inicio: string; fim: string | null; atualizado: number };
export type Entrada = { id: string; nome: string; valor: number; dia: string; fonte: string | null; atualizado: number };
export type Divida = {
  id: string;
  nome: string;
  saldo: number; // quanto devia quando anotou
  desde: string;
  juros: number | null; // % ao mês
  minima: number | null; // parcela mínima por mês
  dia: number | null;
  pagamentos: { dia: string; valor: number }[];
  atualizado: number;
};
export type Objetivo = {
  id: string;
  nome: string;
  alvo: number;
  prazo: string | null; // mês
  reserva: boolean; // a reserva de emergência (o imprevisto tira daqui)
  lancamentos: { dia: string; valor: number }[]; // negativo = tirou
  criado: string;
  atualizado: number;
  plano?: string; // o plano de juntar em que este objetivo virou (Marcel, 27/12/2026; src/dados/juntar.ts)
};
export type Divisao = Record<Grupo, number>; // porcentagens que somam 100
/* o plano da pessoa: um documento só (id 'plano') */
export type PlanoDinheiro = {
  id: 'plano';
  divisao: Divisao;
  limites: Partial<Record<TipoGasto, number>>;
  porMes: number | null; // quanto vai para as dívidas por mês (o escolhido)
  ordem: 'juros' | 'menor';
  pausa: string | null; // mês em que o extra das dívidas ficou pausado (imprevisto)
  abertas: string[]; // dívidas que já foram vistas com saldo (o "quitei" só abre para elas)
  quitadasVistas: string[];
  revistos: string[]; // meses já revistos (a revisão do mês não volta a aparecer)
  area: string | null; // a área onde o bloco Dinheiro aparece
  atualizado: number;
};
export const DIVISAO_PADRAO: Divisao = { necessidades: 50, desejos: 30, guardar: 20 };
export const planoVazio = (): PlanoDinheiro => ({
  id: 'plano', divisao: { ...DIVISAO_PADRAO }, limites: {}, porMes: null, ordem: 'juros', pausa: null, abertas: [], quitadasVistas: [], revistos: [], area: null, atualizado: 0,
});
export type Dados04 = { contas: Conta[]; gastos: Gasto[]; fontes: Fonte[]; entradas: Entrada[]; dividas: Divida[]; objetivos: Objetivo[]; plano: PlanoDinheiro };
export const VAZIO04 = (): Dados04 => ({ contas: [], gastos: [], fontes: [], entradas: [], dividas: [], objetivos: [], plano: planoVazio() });

export const novaConta = (mes: string, area: string | null = null): Conta => ({
  id: novoId(), nome: '', tipo: 'outros', valor: null, dia: 10, inicio: mes, repete: 'mes', fim: null, pagos: {}, area, atualizado: Date.now(),
});
export const novoGasto = (dia: string, area: string | null = null): Gasto => ({
  id: novoId(), nome: '', valor: 0, dia, tipo: 'outros', forma: 'pix', cartao: null, area, atualizado: Date.now(),
});

/* ---------- contas do mês ---------- */
export function valeNoMes(c: Conta, mes: string) {
  if (mes < c.inicio || (c.fim && mes > c.fim)) return false;
  if (c.repete === 'uma') return mes === c.inicio;
  if (typeof c.repete === 'object') return mesesEntre(c.inicio, mes) < c.repete.parcelas;
  return true;
}
export function valorNoMes(c: Conta, mes: string): number | null {
  const t = [...(c.trocas ?? [])].filter(x => x.desde > mes).sort((a, b) => a.desde.localeCompare(b.desde))[0];
  return t ? t.valor : c.valor;
}
/* mudar o valor fixo a partir de um mês: os meses antes, ainda sem pagar, guardam o de antes (até 36 trocas) */
export function mudarValor(c: Conta, valor: number | null, aPartir: string): Conta {
  if (valor === c.valor) return c;
  const trocas = [...(c.trocas ?? []).filter(t => t.desde <= aPartir), { desde: aPartir, valor: c.valor }].slice(-36);
  return { ...c, valor, trocas: aPartir > c.inicio ? trocas : c.trocas, atualizado: Date.now() };
}
/* "3/10": qual parcela é neste mês */
export const parcelaDoMes = (c: Conta, mes: string) => (typeof c.repete === 'object' ? `${mesesEntre(c.inicio, mes) + 1}/${c.repete.parcelas}` : null);

/* ---------- fatura do cartão ---------- */
/* o dia em que fecha a fatura que vence no mês: com o dia escrito, nesse dia (no mesmo mês, se vem antes do vencimento; senão no anterior);
   sem ele, 7 dias antes do vencimento. O gasto do dia do fechamento ainda entra. */
export function fechamento(c: Conta, mes: string) {
  const vence = diaNoMes(mes, c.dia);
  if (c.fecha) return c.fecha < c.dia ? diaNoMes(mes, c.fecha) : diaNoMes(somarMeses(mes, -1), c.fecha);
  return somarDias(vence, -7);
}
/* em qual fatura (mês do vencimento) o gasto no cartão cai */
export function mesDaFatura(c: Conta, dia: string) {
  for (let n = 0; n <= 3; n++) {
    const m = somarMeses(mesDe(dia), n);
    if (dia <= fechamento(c, m) && dia > fechamento(c, somarMeses(m, -1))) return m;
  }
  return somarMeses(mesDe(dia), 1);
}
export const gastosDaFatura = (c: Conta, gastos: Gasto[], mes: string) => gastos.filter(g => g.forma === 'cartao' && g.cartao === c.id && mesDaFatura(c, g.dia) === mes);

export type ContaDoMes = {
  conta: Conta;
  mes: string;
  vence: string;
  valor: number | null; // o devido (o fixo, a fatura ou o anotado ao pagar)
  pago: number | null; // quanto foi pago (null = não pagou)
  deixada: boolean;
  fatura: number; // soma dos gastos no cartão desta fatura (já contados nos gastos)
  parcela: string | null;
};
export function contaNoMes(c: Conta, mes: string, gastos: Gasto[]): ContaDoMes {
  const p = c.pagos[mes];
  const fatura = c.tipo === 'cartao' ? gastosDaFatura(c, gastos, mes).reduce((s, g) => s + g.valor, 0) : 0;
  const fixo = valorNoMes(c, mes);
  const devido = c.tipo === 'cartao' && fatura ? Math.max(fatura, fixo ?? 0) : fixo;
  return {
    conta: c, mes, vence: diaNoMes(mes, c.dia),
    valor: p && 'valor' in p ? p.valor : devido,
    pago: p && 'valor' in p ? p.valor : null,
    deixada: !!(p && 'deixada' in p),
    fatura,
    parcela: parcelaDoMes(c, mes),
  };
}
export const contasDoMes = (d: Pick<Dados04, 'contas' | 'gastos'>, mes: string) =>
  d.contas.filter(c => valeNoMes(c, mes)).map(c => contaNoMes(c, mes, d.gastos)).sort((a, b) => a.vence.localeCompare(b.vence) || a.conta.nome.localeCompare(b.conta.nome, 'pt-BR'));

/* atrasadas: venceu antes de hoje, não foi paga nem deixada; segue em todo mês até pagar; olha até 12 meses para trás,
   só depois de a conta começar */
export function atrasadas(d: Pick<Dados04, 'contas' | 'gastos'>, hoje: string): ContaDoMes[] {
  const agora = mesDe(hoje);
  const r: ContaDoMes[] = [];
  for (let n = 12; n >= 0; n--) {
    const mes = somarMeses(agora, -n);
    for (const c of d.contas) {
      if (!valeNoMes(c, mes)) continue;
      const x = contaNoMes(c, mes, d.gastos);
      if (x.pago == null && !x.deixada && x.vence < hoje) r.push(x);
    }
  }
  return r;
}
export const estadoDaConta = (x: ContaDoMes, hoje: string) => {
  if (x.pago != null) return 'paga';
  if (x.deixada) return 'deixada sem pagar';
  const n = entre(hoje, x.vence);
  return n < 0 ? 'atrasada' : n === 0 ? 'vence hoje' : n === 1 ? 'vence amanhã' : `vence dia ${Number(x.vence.slice(8))}`;
};
export function pagar(c: Conta, mes: string, valor: number, dia: string): Conta {
  return { ...c, pagos: { ...c.pagos, [mes]: { valor, dia } }, atualizado: Date.now() };
}
export function desfazerPagamento(c: Conta, mes: string): Conta {
  const pagos = { ...c.pagos };
  delete pagos[mes];
  return { ...c, pagos, atualizado: Date.now() };
}
export const deixarNoMes = (c: Conta, mes: string): Conta => ({ ...c, pagos: { ...c.pagos, [mes]: { deixada: true } }, atualizado: Date.now() });
/* pagar num toque só quando o valor é certo (fixo, sem ser cartão com fatura que ainda muda) */
export const pagaNumToque = (x: ContaDoMes) => x.valor != null && x.conta.tipo !== 'cartao';

/* ---------- gastos ---------- */
export const gastosDoMes = (gastos: Gasto[], mes: string) => gastos.filter(g => mesDe(g.dia) === mes).sort((a, b) => b.dia.localeCompare(a.dia) || b.atualizado - a.atualizado);
/* a compra em n vezes vira n gastos, um por mês no dia da compra (o último dia no mês mais curto), com "(i/n)" no nome.
   Sem valor de parcela, o total é dividido e os centavos que sobram vão na primeira; com valor escrito (juros), todas têm esse valor. */
export function parcelar(g: Gasto, n: number, valorParcela?: number | null): Gasto[] {
  if (n <= 1) return [{ ...g, parcela: null }];
  const grupo = novoId();
  const base = valorParcela ?? Math.floor(g.valor / n);
  const sobra = valorParcela ? 0 : g.valor - base * n;
  const dia = Number(g.dia.slice(8));
  return Array.from({ length: n }, (_, i) => ({
    ...g,
    id: i === 0 ? g.id : novoId(),
    nome: `${g.nome} (${i + 1}/${n})`,
    valor: base + (i === 0 ? sobra : 0),
    dia: diaNoMes(somarMeses(mesDe(g.dia), i), dia),
    parcela: { g: grupo, i: i + 1, n },
  }));
}
export const nomeSemParcela = (nome: string) => nome.replace(/\s*\(\d+\/\d+\)$/, '');
export type Compra = { grupo: string; nome: string; total: number; n: number; pagas: number; falta: number; proxima: string | null; parcelas: Gasto[] };
/* as compras parceladas: quantas parcelas já passaram e quanto falta */
export function comprasParceladas(gastos: Gasto[], hoje: string): Compra[] {
  const grupos = new Map<string, Gasto[]>();
  for (const g of gastos) if (g.parcela) grupos.set(g.parcela.g, [...(grupos.get(g.parcela.g) ?? []), g]);
  return [...grupos.entries()]
    .map(([grupo, ps]) => {
      const ord = ps.sort((a, b) => a.parcela!.i - b.parcela!.i);
      const futuras = ord.filter(p => p.dia > hoje);
      return {
        grupo, nome: nomeSemParcela(ord[0].nome), total: ord.reduce((s, p) => s + p.valor, 0), n: ord[0].parcela!.n,
        pagas: ord.length - futuras.length, falta: futuras.reduce((s, p) => s + p.valor, 0), proxima: futuras[0]?.dia ?? null, parcelas: ord,
      };
    })
    .filter(c => c.falta > 0)
    .sort((a, b) => (a.proxima ?? '').localeCompare(b.proxima ?? ''));
}

/* ---------- renda ---------- */
export const fonteNoMes = (f: Fonte, mes: string) => mes >= f.inicio && (!f.fim || mes <= f.fim);
/* a renda do mês: as fontes de valor certo mais tudo o que caiu (as entradas do mês, das fontes que variam e as avulsas) */
export function rendaDoMes(d: Pick<Dados04, 'fontes' | 'entradas'>, mes: string) {
  const certa = d.fontes.filter(f => f.valor != null && fonteNoMes(f, mes)).reduce((s, f) => s + (f.valor ?? 0), 0);
  const caiu = d.entradas.filter(e => mesDe(e.dia) === mes).reduce((s, e) => s + e.valor, 0);
  return certa + caiu;
}
/* a renda de costume, para planejar o mês antes de cair: as fontes certas mais a média das que variam nos 3 meses antes */
export function rendaPrevista(d: Pick<Dados04, 'fontes' | 'entradas'>, mes: string) {
  const certa = d.fontes.filter(f => f.valor != null && fonteNoMes(f, mes)).reduce((s, f) => s + (f.valor ?? 0), 0);
  const variaveis = d.fontes.filter(f => f.valor == null && fonteNoMes(f, mes));
  const media = variaveis.reduce((s, f) => {
    const meses = [1, 2, 3].map(n => d.entradas.filter(e => e.fonte === f.id && mesDe(e.dia) === somarMeses(mes, -n)).reduce((x, e) => x + e.valor, 0)).filter(v => v > 0);
    return s + (meses.length ? Math.round(meses.reduce((a, b) => a + b, 0) / meses.length) : 0);
  }, 0);
  const caiuVariavel = d.entradas.filter(e => mesDe(e.dia) === mes).reduce((s, e) => s + e.valor, 0);
  return certa + Math.max(media, caiuVariavel);
}

/* ---------- o mês: quanto saiu, por tipo, falta pagar e sobra ---------- */
/* a conta do cartão só conta a parte que os gastos no cartão não cobrem (os gastos já contam pelo tipo deles) */
const partePropria = (x: ContaDoMes, quanto: number | null) => Math.max(0, (quanto ?? 0) - x.fatura);
/* o que já saiu no mês, por tipo: os gastos (no dia em que foram feitos) e as contas pagas. O guardar não é gasto. */
export function saiuPorTipo(d: Pick<Dados04, 'contas' | 'gastos'>, mes: string, ate?: string) {
  const r: Partial<Record<TipoGasto, number>> = {};
  for (const g of gastosDoMes(d.gastos, mes)) if (!ate || g.dia <= ate) r[g.tipo] = (r[g.tipo] ?? 0) + g.valor;
  for (const x of contasDoMes(d, mes)) {
    if (x.pago == null) continue;
    const v = partePropria(x, x.pago);
    if (v) r[x.conta.tipo] = (r[x.conta.tipo] ?? 0) + v;
  }
  return r;
}
export const soma = (r: Partial<Record<string, number>>) => Object.values(r).reduce<number>((s, v) => s + (v ?? 0), 0);
/* falta pagar: as contas do mês sem pagamento (com valor) e, no mês de hoje, as atrasadas de meses antes */
export function faltaPagar(d: Pick<Dados04, 'contas' | 'gastos'>, mes: string, hoje: string) {
  const doMes = contasDoMes(d, mes).filter(x => x.pago == null && !x.deixada);
  const antes = mes === mesDe(hoje) ? atrasadas(d, hoje).filter(x => x.mes < mes) : [];
  const lista = [...antes, ...doMes];
  return { total: lista.reduce((s, x) => s + (x.valor ?? 0), 0), contas: lista, semValor: lista.filter(x => x.valor == null).length };
}
/* o previsto do mês, por tipo: o que já saiu mais o que falta pagar das contas */
export function previstoPorTipo(d: Pick<Dados04, 'contas' | 'gastos'>, mes: string) {
  const r = saiuPorTipo(d, mes);
  for (const x of contasDoMes(d, mes)) if (x.pago == null && !x.deixada) {
    const v = partePropria(x, x.valor);
    if (v) r[x.conta.tipo] = (r[x.conta.tipo] ?? 0) + v;
  }
  return r;
}
export function resumoDoMes(d: Dados04, mes: string, hoje: string) {
  const renda = mes <= mesDe(hoje) && rendaDoMes(d, mes) ? rendaDoMes(d, mes) : rendaPrevista(d, mes);
  const saiu = soma(saiuPorTipo(d, mes));
  const falta = faltaPagar(d, mes, hoje);
  const guardado = guardadoNoMes(d, mes);
  const previsto = soma(previstoPorTipo(d, mes));
  /* o que foi pago de dívida também sai da sobra (no plano, conta no grupo Guardar) */
  const dividas = pagoEmDividas(d, mes);
  return { renda, saiu, falta, guardado, dividas, previsto, sobra: renda - previsto - guardado - dividas };
}
export const guardadoNoMes = (d: Pick<Dados04, 'objetivos' | 'dividas'>, mes: string) =>
  d.objetivos.reduce((s, o) => s + o.lancamentos.filter(l => mesDe(l.dia) === mes).reduce((x, l) => x + l.valor, 0), 0);

/* ---------- plano 50/30/20 e limites ---------- */
export const porGrupo = (r: Partial<Record<string, number>>) => {
  const g: Record<Grupo, number> = { necessidades: 0, desejos: 0, guardar: 0 };
  for (const [k, v] of Object.entries(r)) g[grupoDoTipo(k)] += v ?? 0;
  return g;
};
/* quanto cabe em cada grupo pela renda */
export const tetoDoGrupo = (renda: number, divisao: Divisao) =>
  Object.fromEntries((Object.keys(divisao) as Grupo[]).map(g => [g, Math.round((renda * divisao[g]) / 100)])) as Record<Grupo, number>;
/* o guardar do mês conta o que foi guardado e o que foi pago de dívida além do gasto */
export function planoDoMes(d: Dados04, mes: string, hoje: string) {
  const { renda } = resumoDoMes(d, mes, hoje);
  const teto = tetoDoGrupo(renda, d.plano.divisao);
  const usado = porGrupo(previstoPorTipo(d, mes));
  usado.guardar += guardadoNoMes(d, mes) + pagoEmDividas(d, mes);
  return { renda, teto, usado };
}
export const pagoEmDividas = (d: Pick<Dados04, 'dividas'>, mes: string) =>
  d.dividas.reduce((s, x) => s + x.pagamentos.filter(p => mesDe(p.dia) === mes).reduce((a, p) => a + p.valor, 0), 0);
/* sugestão de limite por tipo: a média dos gastos do dia a dia nos meses fechados com gasto (até 3, de 50 em 50); as contas fixas
   ficam fora (não há o que limitar nelas); sem gasto, nada */
export function limiteSugerido(d: Pick<Dados04, 'contas' | 'gastos'>, tipo: TipoGasto, mes: string) {
  const vals = [1, 2, 3].map(n => gastosDoMes(d.gastos, somarMeses(mes, -n)).filter(g => g.tipo === tipo).reduce((s, g) => s + g.valor, 0)).filter(v => v > 0);
  if (!vals.length) return null;
  return Math.max(5000, arredondar(vals.reduce((a, b) => a + b, 0) / vals.length));
}
/* os limites do mês: quanto saiu no tipo e quanto sobra ou passou */
export function limitesDoMes(d: Dados04, mes: string) {
  const saiu = previstoPorTipo(d, mes);
  return (Object.entries(d.plano.limites) as [TipoGasto, number][])
    .filter(([, v]) => v > 0)
    .map(([tipo, limite]) => ({ tipo, limite, saiu: saiu[tipo] ?? 0, resta: limite - (saiu[tipo] ?? 0) }))
    .sort((a, b) => a.resta - b.resta);
}

/* ---------- dívidas: juros, ordem e a data de ficar livre ---------- */
export const saldoDa = (x: Divida) => Math.max(0, x.saldo - x.pagamentos.reduce((s, p) => s + p.valor, 0));
/* sem mínima escrita, 3% do saldo (pelo menos R$ 20) */
export const minimaDa = (x: Divida) => x.minima ?? Math.max(2000, Math.round(saldoDa(x) * 0.03));
export const abertas = (ds: Divida[]) => ds.filter(x => saldoDa(x) > 0);
export const ordenar = (ds: Divida[], ordem: 'juros' | 'menor') =>
  [...abertas(ds)].sort((a, b) => (ordem === 'juros' ? (b.juros ?? 0) - (a.juros ?? 0) || saldoDa(a) - saldoDa(b) : saldoDa(a) - saldoDa(b) || (b.juros ?? 0) - (a.juros ?? 0)));
export const somaDasMinimas = (ds: Divida[]) => abertas(ds).reduce((s, x) => s + minimaDa(x), 0);
/* o sugerido: 30% acima das mínimas, de 50 em 50 */
export const porMesSugerido = (ds: Divida[]) => Math.max(somaDasMinimas(ds), arredondar(somaDasMinimas(ds) * 1.3));
/* quanto vai por mês é o mesmo em toda tela: o escolhido ou, antes de escolher, o sugerido (nunca abaixo das mínimas) */
export const porMesDe = (d: Pick<Dados04, 'dividas' | 'plano'>) => Math.max(somaDasMinimas(d.dividas), d.plano.porMes ?? porMesSugerido(d.dividas));

export type Simulacao = { meses: number | null; juros: number; quando: Record<string, number> };
/* Mês a mês: cada dívida cresce pelos juros; pagam-se as mínimas de todas e o resto do valor por mês vai para a primeira da ordem;
   quando uma acaba, o dela passa para a próxima. meses null = não acaba em 50 anos (os juros comem o que vai por mês).
   pausaUmMes: o extra (o que passa das mínimas) não vai no primeiro mês (o imprevisto pausou). */
export function simular(ds: Divida[], porMes: number, ordem: 'juros' | 'menor', pausaUmMes = false): Simulacao {
  const fila = ordenar(ds, ordem).map(x => ({ id: x.id, saldo: saldoDa(x), juros: (x.juros ?? 0) / 100, minima: minimaDa(x) }));
  const quando: Record<string, number> = {};
  let jurosTotal = 0;
  for (let m = 1; m <= 600; m++) {
    const vivas = fila.filter(x => x.saldo > 0);
    if (!vivas.length) return { meses: m - 1, juros: jurosTotal, quando };
    for (const x of vivas) {
      const j = Math.round(x.saldo * x.juros);
      x.saldo += j;
      jurosTotal += j;
    }
    let caixa = pausaUmMes && m === 1 ? Math.min(porMes, vivas.reduce((s, x) => s + x.minima, 0)) : porMes;
    for (const x of vivas) {
      const p = Math.min(x.saldo, x.minima, caixa);
      x.saldo -= p;
      caixa -= p;
    }
    for (const x of vivas) {
      if (caixa <= 0) break;
      const p = Math.min(x.saldo, caixa);
      x.saldo -= p;
      caixa -= p;
    }
    for (const x of vivas) if (x.saldo <= 0 && !quando[x.id]) quando[x.id] = m;
  }
  return { meses: null, juros: jurosTotal, quando };
}
/* a dívida que nunca acaba pagando só a mínima (os juros do mês são do tamanho da mínima) */
export const nuncaAcaba = (x: Divida) => (x.juros ?? 0) > 0 && Math.round(saldoDa(x) * (x.juros ?? 0) / 100) >= minimaDa(x);
/* "março de 2028": o mês em que fica livre, contando do mês de hoje */
export const mesLivre = (hojeMes: string, meses: number | null) => (meses == null ? null : somarMeses(hojeMes, meses));
/* as dívidas que acabaram de ser quitadas e ainda não tiveram o momento "quitei" (só as que já foram vistas com saldo) */
export const paraQuitei = (d: Pick<Dados04, 'dividas' | 'plano'>) =>
  d.dividas.filter(x => saldoDa(x) === 0 && d.plano.abertas.includes(x.id) && !d.plano.quitadasVistas.includes(x.id));

/* ---------- objetivos (guardar) ---------- */
export const guardadoEm = (o: Objetivo) => o.lancamentos.reduce((s, l) => s + l.valor, 0);
/* com prazo: quanto por mês até lá; na primeira semana só diz quanto dá por mês; depois compara com o esperado até hoje */
export function ritmo(o: Objetivo, hoje: string) {
  const tem = guardadoEm(o);
  if (tem >= o.alvo) return { estado: 'batido' as const, porMes: 0 };
  if (!o.prazo) return { estado: 'sem prazo' as const, porMes: 0 };
  const restam = Math.max(1, mesesEntre(mesDe(hoje), o.prazo) + 1);
  const porMes = Math.ceil((o.alvo - tem) / restam / 100) * 100;
  if (hoje > diaNoMes(o.prazo, 31)) return { estado: 'atrasado' as const, porMes };
  if (entre(o.criado, hoje) < 7) return { estado: 'começando' as const, porMes };
  const total = Math.max(1, entre(o.criado, diaNoMes(o.prazo, 31)));
  const esperado = (o.alvo * entre(o.criado, hoje)) / total;
  const r = esperado ? tem / esperado : 1;
  return { estado: r > 1.1 ? ('adiantado' as const) : r >= 0.95 ? ('no ritmo' as const) : ('atrás' as const), porMes };
}
export const reservaDe = (os: Objetivo[]) => os.find(o => o.reserva) ?? null;
/* a reserva ideal: 3 meses das contas fixas */
export const reservaIdeal = (d: Pick<Dados04, 'contas' | 'gastos'>, mes: string) => 3 * contasDoMes(d, mes).reduce((s, x) => s + (x.valor ?? 0), 0);

/* ---------- seu próximo passo (o caminho: dívida → reserva → limites → objetivo) ---------- */
export type Passo = { etapa: 1 | 2 | 3 | 4; texto: string; href: string };
export function proximoPasso(d: Dados04, hoje: string): Passo | null {
  const mes = mesDe(hoje);
  const vivas = ordenar(d.dividas, d.plano.ordem);
  if (vivas.length) {
    const x = vivas[0];
    const pagouNoMes = x.pagamentos.some(p => mesDe(p.dia) === mes);
    return { etapa: 1, texto: pagouNoMes ? 'As dívidas deste mês já foram. Ver quando você fica livre.' : `Pagar ${reais(minimaDa(x))} da dívida ${x.nome}.`, href: '/dinheiro/dividas' };
  }
  const r = reservaDe(d.objetivos);
  const ideal = reservaIdeal(d, mes);
  if (ideal > 0 && (!r || guardadoEm(r) < ideal))
    return { etapa: 2, texto: r ? `Reserva: faltam ${reais(ideal - guardadoEm(r))} para 3 meses de contas.` : 'Começar a reserva para imprevistos.', href: r ? `/dinheiro/objetivo/${r.id}` : '/dinheiro/objetivo/reserva' };
  if (!Object.keys(d.plano.limites).length && rendaDoMes(d, mes) > 0) return { etapa: 3, texto: 'Pôr limites nos gastos do mês.', href: '/dinheiro/plano' };
  const o = d.objetivos.find(x => !x.reserva && guardadoEm(x) < x.alvo);
  return { etapa: 4, texto: o ? `Guardar para ${o.nome}.` : 'Escolher para o que guardar.', href: o ? `/dinheiro/objetivo/${o.id}` : '/dinheiro/objetivo/nova' };
}

/* ---------- imprevisto: de onde tirar ---------- */
export type Fonte_ = { tipo: 'limite'; k: TipoGasto; valor: number } | { tipo: 'reserva'; valor: number } | { tipo: 'extra'; valor: number };
/* cada limite dos desejos pode perder até metade do que ainda sobra nele (de 10 em 10), do maior para o menor; depois a reserva;
   depois o extra da dívida (o que passa das mínimas). Liga só até cobrir; a última usa só o que falta. */
export function deOndeTirar(d: Dados04, valor: number, mes: string): { fontes: Fonte_[]; cobre: number } {
  const fontes: Fonte_[] = [];
  let falta = valor;
  const lims = limitesDoMes(d, mes)
    .filter(l => grupoDoTipo(l.tipo) === 'desejos' && l.resta > 0)
    .map(l => ({ k: l.tipo, pode: Math.floor(l.resta / 2 / 1000) * 1000 }))
    .filter(l => l.pode > 0)
    .sort((a, b) => b.pode - a.pode);
  for (const l of lims) {
    if (falta <= 0) break;
    const v = Math.min(l.pode, falta);
    fontes.push({ tipo: 'limite', k: l.k, valor: v });
    falta -= v;
  }
  const r = reservaDe(d.objetivos);
  if (falta > 0 && r && guardadoEm(r) > 0) {
    const v = Math.min(guardadoEm(r), falta);
    fontes.push({ tipo: 'reserva', valor: v });
    falta -= v;
  }
  const extra = abertas(d.dividas).length ? porMesDe(d) - somaDasMinimas(d.dividas) : 0;
  if (falta > 0 && extra > 0 && d.plano.pausa !== mes) {
    const v = Math.min(extra, falta);
    fontes.push({ tipo: 'extra', valor: v });
    falta -= v;
  }
  return { fontes, cobre: valor - Math.max(0, falta) };
}

/* ---------- virada do mês ---------- */
/* o limite que passou sobe para perto do real (de 50 em 50, até 1,5 vez o limite) e os que sobraram cobrem a diferença;
   o total nunca muda e, sem de onde cobrir, sobe só o que dá */
export function virada(d: Dados04, mesQueFechou: string): Partial<Record<TipoGasto, number>> {
  const saiu = saiuPorTipo(d, mesQueFechou);
  const lim = { ...d.plano.limites } as Record<TipoGasto, number>;
  const passaram = (Object.keys(lim) as TipoGasto[]).filter(k => (saiu[k] ?? 0) > lim[k]);
  const sobraram = (Object.keys(lim) as TipoGasto[]).filter(k => (saiu[k] ?? 0) < lim[k]).map(k => ({ k, folga: Math.floor((lim[k] - (saiu[k] ?? 0)) / 5000) * 5000 })).filter(x => x.folga > 0);
  let caixa = sobraram.reduce((s, x) => s + x.folga, 0);
  const novo: Partial<Record<TipoGasto, number>> = { ...lim };
  let usado = 0;
  for (const k of passaram) {
    const alvo = Math.min(arredondar(saiu[k] ?? 0), Math.round(lim[k] * 1.5 / 5000) * 5000);
    const sobe = Math.min(Math.max(0, alvo - lim[k]), caixa);
    novo[k] = lim[k] + sobe;
    caixa -= sobe;
    usado += sobe;
  }
  for (const x of sobraram.sort((a, b) => b.folga - a.folga)) {
    if (usado <= 0) break;
    const tira = Math.min(x.folga, usado);
    novo[x.k] = lim[x.k] - tira;
    usado -= tira;
  }
  return novo;
}

/* ---------- análises ---------- */
/* a conta que mudou: paga com diferença de 10% e R$ 5 contra a média dos até 3 meses antes */
export function contasQueMudaram(d: Pick<Dados04, 'contas' | 'gastos'>, mes: string) {
  return contasDoMes(d, mes)
    .filter(x => x.pago != null)
    .map(x => {
      const antes = [1, 2, 3].map(n => x.conta.pagos[somarMeses(mes, -n)]).filter((p): p is { valor: number; dia: string } => !!p && 'valor' in p).map(p => p.valor);
      const media = antes.length ? antes.reduce((a, b) => a + b, 0) / antes.length : null;
      return { x, media, dif: media == null ? 0 : (x.pago ?? 0) - media };
    })
    .filter(c => c.media != null && Math.abs(c.dif) >= 500 && Math.abs(c.dif) >= c.media! * 0.1);
}
/* é assinatura: o mesmo nome uma vez por mês em 2 dos últimos 4 meses ou mais, que ainda não é conta */
export function assinaturas(d: Pick<Dados04, 'contas' | 'gastos'>, mes: string) {
  const nomes = new Map<string, Set<string>>();
  const valores = new Map<string, number>();
  for (let n = 0; n < 4; n++) {
    const m = somarMeses(mes, -n);
    for (const g of gastosDoMes(d.gastos, m)) {
      const k = nomeSemParcela(g.nome).toLowerCase().trim();
      if (!k || g.parcela) continue;
      nomes.set(k, new Set([...(nomes.get(k) ?? []), m]));
      valores.set(k, g.valor);
    }
  }
  const contas = new Set(d.contas.map(c => c.nome.toLowerCase().trim()));
  return [...nomes.entries()].filter(([k, ms]) => ms.size >= 2 && !contas.has(k)).map(([k]) => ({ nome: k, valor: valores.get(k)! })).sort((a, b) => b.valor - a.valor).slice(0, 3);
}

/* ---------- o que vai para o Hoje ---------- */
export type ItemHoje04 = { id: string; titulo: string; detalhe: string; area: string | null; feito: boolean; marcavel: boolean; conta: string; mes: string };
/* as contas que vencem hoje (com valor certo, marcar = pagar) e uma linha só para as atrasadas (sem amontoar) */
export function noHoje(d: Pick<Dados04, 'contas' | 'gastos' | 'plano'>, dia: string): ItemHoje04[] {
  const mes = mesDe(dia);
  const r: ItemHoje04[] = contasDoMes(d, mes)
    .filter(x => x.vence === dia && !x.deixada)
    .map(x => ({
      id: `conta:${x.conta.id}:${mes}`,
      titulo: `Pagar ${x.conta.nome}`,
      detalhe: x.pago != null ? `Paga · ${reais(x.pago)}` : x.valor != null ? `Vence hoje · ${reais(x.valor)}` : 'Vence hoje · anote o valor',
      area: x.conta.area ?? d.plano.area,
      feito: x.pago != null,
      marcavel: x.pago != null || pagaNumToque(x),
      conta: x.conta.id,
      mes,
    }));
  const atr = atrasadas(d, dia);
  if (atr.length)
    r.push({
      id: 'conta:atrasadas',
      titulo: atr.length === 1 ? `Conta atrasada: ${atr[0].conta.nome}` : `${atr.length} contas atrasadas`,
      detalhe: atr.length === 1 ? `Venceu ${Number(atr[0].vence.slice(8))}/${atr[0].vence.slice(5, 7)}${atr[0].valor != null ? ` · ${reais(atr[0].valor)}` : ''}` : reais(atr.reduce((s, x) => s + (x.valor ?? 0), 0)),
      area: d.plano.area,
      feito: false,
      marcavel: false,
      conta: atr.length === 1 ? atr[0].conta.id : '',
      mes: atr.length === 1 ? atr[0].mes : mes,
    });
  return r;
}

export const hojeDia = () => diaDe(new Date());
