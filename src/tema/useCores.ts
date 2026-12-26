/* As cores do tema de agora, em hexadecimal, para ícones e estilos (as classes já trocam sozinhas pelas variáveis CSS). */
import { useColorScheme } from 'react-native';
import { CLARO, ESCURO } from './cores';

export const useCores = () => (useColorScheme() === 'dark' ? ESCURO : CLARO);
export const useEscuro = () => useColorScheme() === 'dark';

/* as 4 cores de área, na ordem em que aparecem para escolher: Céu, Pêssego, Menta, Lilás */
export const CORES_AREA = [
  { k: 'a1', nome: 'Céu' },
  { k: 'a2', nome: 'Pêssego' },
  { k: 'a3', nome: 'Menta' },
  { k: 'a4', nome: 'Lilás' },
] as const;
export type CorArea = (typeof CORES_AREA)[number]['k'];
export const corVar = (k: CorArea | undefined) => (k ? `var(--cor-${k})` : 'var(--cor-anel)');
