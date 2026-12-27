/* Os objetivos de guardar do Dinheiro antigo viram planos de juntar (Marcel, 27/12/2026: do Dinheiro fica só o objetivo, como plano).
   Uma vez por objetivo: o objetivo ganha a marca `plano` (na tabela dinheiro, nada é apagado) e o plano nasce na área do Dinheiro.
   Apagar o plano depois não traz o objetivo de volta. Sem tela. */
import { useEffect } from 'react';
import { useLoja } from '../../dados/loja';
import { planoDoObjetivo } from '../../dados/juntar';
import { useLoja04 } from './loja04';

export function ObjetivosViramPlanos() {
  const loja = useLoja();
  const f04 = useLoja04();
  useEffect(() => {
    if (!loja.pronto || !f04.pronto) return;
    const novos = f04.objetivos.filter(o => !o.plano && o.alvo > 0);
    if (!novos.length) return;
    const area = loja.areas.find(a => a.id === f04.plano.area)?.id;
    const agora = Date.now();
    const planos = novos.map(o => planoDoObjetivo(o, area, agora));
    loja.trazer({ areas: [], planos, feitos: {}, registros: {} });
    novos.forEach((o, i) => f04.gravar('objetivos', { ...o, plano: planos[i].id, atualizado: agora }));
  }, [loja, f04]);
  return null;
}
