/* Junta os projetos com os objetivos (30/12/2026), sem tela: cada projeto que ainda não virou objetivo vira um, com o mesmo id, e o
   projeto fica guardado com virou (src/blocos/projetos/regras.ts, paraObjetivo). Espera as duas lojas lerem o aparelho e a conta,
   para não converter de novo o que outro aparelho já converteu. O objetivo que já existe (veio da conta) não é regravado. */
import { useEffect } from 'react';
import { hoje } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { useLoja03 } from '../tarefas/loja03';
import { paraObjetivo, precisaVirar } from './regras';

export function JuntarProjetos() {
  const { pronto, lida, planos, restaurar } = useLoja();
  const f03 = useLoja03();
  const faltam = f03.projetos.filter(precisaVirar);
  useEffect(() => {
    if (!pronto || !lida || !f03.pronto || !f03.lida || !faltam.length) return;
    const dia = hoje();
    for (const pr of faltam) {
      if (!planos.some(p => p.id === pr.id)) restaurar(paraObjetivo(pr, dia));
      f03.gravar('projetos', { ...pr, virou: pr.id, arquivado: true, atualizado: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto, lida, f03.pronto, f03.lida, faltam.map(p => p.id).join()]);
  return null;
}
