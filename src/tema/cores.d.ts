type Nome =
  | 'fundo' | 'texto' | 'apagado' | 'fraco' | 'anel' | 'linha' | 'lima' | 'sobre-lima' | 'acao' | 'sobre-acao'
  | 'a1' | 'a2' | 'a3' | 'a4' | 'ok' | 'perigo'
  | 'vidro' | 'vidro-borda' | 'vidro-topo' | 'menu' | 'superficie' | 'marca' | 'simbolo' | 'sobre-simbolo';
export type Tema = Record<Nome, string>;
export type CorSeda = 'verde' | 'azul' | 'ambar' | 'ametista';
export const COR: Record<Nome, string>;
export const CLARO: Tema;
export const ESCURO: Tema;
export const TEMAS: Record<string, { claro: Tema; escuro: Tema }>;
export const CORES_SEDA: Record<CorSeda, { nome: string; escuro: string; claro: string }>;
export const seda: (cor: CorSeda, modo: 'claro' | 'escuro') => Tema;
export const linho: (modo: 'claro' | 'escuro') => Tema;
