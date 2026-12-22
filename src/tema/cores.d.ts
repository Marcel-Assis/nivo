type Nome =
  | 'fundo' | 'cartao' | 'sup2' | 'borda' | 'linha' | 'texto' | 'apagado' | 'lima' | 'sobre-lima' | 'acao' | 'sobre-acao'
  | 'p1' | 'p2' | 'p3' | 'p4' | 'ok' | 'perigo' | 'nivel' | 'sobre-nivel' | 'nivel-forte' | 'nivel-suave' | 'alerta';
type Tema = Record<Exclude<Nome, 'nivel' | 'sobre-nivel' | 'nivel-forte' | 'nivel-suave' | 'alerta'>, string>;
export const COR: Record<Nome, string>;
export const CLARO: Tema;
export const ESCURO: Tema;
