/* Frente 02 · liga o serviço de avisos ao app: os lembretes dos hábitos com hora (dos planos ativos) e, no navegador, o vigia
   que toca o aviso com o Nivo aberto. Não desenha nada; fica uma linha em _layout.tsx. */
import { useEffect } from 'react';
import { useLoja, visivel } from '../../dados/loja';
import { definirAvisos, vigiarNoNavegador, type Aviso } from './avisos';

export function Avisos02() {
  const { planos, pronto } = useLoja();
  useEffect(() => vigiarNoNavegador(), []);
  useEffect(() => {
    if (!pronto) return;
    const avisos: Aviso[] = planos
      .filter(p => p.status === 'ativo' && visivel(p))
      .flatMap(p => p.habitos.filter(h => h.hora && h.dias.length).map(h => ({ id: `${p.id}:${h.id}`, titulo: h.nome, texto: `Do objetivo ${p.nome}`, hora: h.hora!, dias: h.dias })));
    definirAvisos('habitos', avisos);
  }, [planos, pronto]);
  return null;
}
