type Nome =
  | 'fundo' | 'texto' | 'apagado' | 'fraco' | 'anel' | 'linha' | 'lima' | 'sobre-lima' | 'acao' | 'sobre-acao'
  | 'a1' | 'a2' | 'a3' | 'a4' | 'ok' | 'perigo';
type Tema = Record<Nome, string>;
export const COR: Record<Nome, string>;
export const CLARO: Tema;
export const ESCURO: Tema;
export const TEMAS: Record<string, { claro: Tema; escuro: Tema }>;
