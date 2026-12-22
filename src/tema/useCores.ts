/* As cores do tema de agora, em hexadecimal, para ícones e estilos (as classes já trocam sozinhas pelas variáveis CSS). */
import { useColorScheme } from 'react-native';
import { CLARO, ESCURO } from './cores';

export const useCores = () => (useColorScheme() === 'dark' ? ESCURO : CLARO);
export const CORES_PLANO = ['p2', 'p4', 'p1', 'p3'] as const;

/* a cor de cada plano (Lilás, Céu, Pêssego, Menta), pela ordem em que os planos foram criados: o primeiro é Céu, o segundo Menta…
   Volta: classe (bg-p2) e o valor (para a faixa da linha de passo). O plano escondido dos avulsos fica cinza. */
const BG = { p1: 'bg-p1', p2: 'bg-p2', p3: 'bg-p3', p4: 'bg-p4' } as const;
export function corDoPlano(planos: { id: string }[], id: string) {
  if (id === 'avulsos') return { bg: 'bg-sup2', valor: 'var(--cor-sup2)' };
  const n = Math.max(0, planos.filter(p => p.id !== 'avulsos').findIndex(p => p.id === id));
  const k = CORES_PLANO[n % CORES_PLANO.length];
  return { bg: BG[k], valor: `var(--cor-${k})` };
}
