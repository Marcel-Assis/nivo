/* As cores do tema de agora, em hexadecimal, para ícones e estilos (as classes já trocam sozinhas pelas variáveis CSS).
   O tema vem da Aparência (src/tema/aparencia.tsx, frente 06): Caderno claro/escuro ou Seda. useSeda() diz se as peças usam o vidro. */
import { useAparencia } from './aparencia';

export const useCores = () => useAparencia().cores;
export const useEscuro = () => useAparencia().escuro;
export const useSeda = () => useAparencia().seda;

/* as 4 cores de área, na ordem em que aparecem para escolher: Céu, Pêssego, Menta, Lilás */
export const CORES_AREA = [
  { k: 'a1', nome: 'Céu' },
  { k: 'a2', nome: 'Pêssego' },
  { k: 'a3', nome: 'Menta' },
  { k: 'a4', nome: 'Lilás' },
] as const;
export type CorArea = (typeof CORES_AREA)[number]['k'];
export const corVar = (k: CorArea | undefined) => (k ? `var(--cor-${k})` : 'var(--cor-anel)');
