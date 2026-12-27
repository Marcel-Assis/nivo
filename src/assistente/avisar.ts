/* "Avisar sobre esta resposta" (frente 05; regra do Google Play para conteúdo gerado por IA): a pessoa marca uma resposta do Nivo
   como errada, ofensiva ou perigosa. Com conta, vai para a tabela avisos_ia (só a resposta e o motivo); sem conta, a resposta é
   do exemplo, e o aviso só agradece. */
import { configurado, supabase } from '../dados/supabase';

export type Motivo = 'errada' | 'ofensiva' | 'perigosa' | 'outro';
export const MOTIVOS: { k: Motivo; nome: string }[] = [
  { k: 'errada', nome: 'Está errada' },
  { k: 'ofensiva', nome: 'É ofensiva' },
  { k: 'perigosa', nome: 'É perigosa' },
  { k: 'outro', nome: 'Outro motivo' },
];

export async function avisar(resposta: string, motivo: Motivo, logado: boolean) {
  if (!configurado || !logado || !resposta.trim()) return true;
  const { error } = await supabase.from('avisos_ia').insert({ resposta: resposta.slice(0, 4000), motivo });
  return !error;
}
