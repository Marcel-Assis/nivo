/* Frente 03 · liga os lembretes ao serviço de avisos (src/blocos/avisos, frente 02): tarefa com hora, compromisso com aviso, dose de
   remédio e anotação com lembrete, para os próximos 14 dias, cada um com a data. Refaz a lista a cada mudança e ao virar o dia.
   Não desenha nada; fica uma linha em _layout.tsx. */
import { useEffect, useState } from 'react';
import { definirAvisos, type Aviso } from '../avisos/avisos';
import { hoje, somarDias } from '../../dados/datas';
import { avisosDoDia } from './lembretes';
import { useLoja03 } from './loja03';

const ORIGEM = { tarefa: 'tarefas', compromisso: 'compromissos', remedio: 'remedios', nota: 'notas' } as const;

export function Avisos03() {
  const f03 = useLoja03();
  const [dia, setDia] = useState(hoje());
  useEffect(() => {
    const t = setInterval(() => setDia(hoje()), 10 * 60_000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!f03.pronto) return;
    const por: Record<string, Aviso[]> = { tarefas: [], compromissos: [], remedios: [], notas: [] };
    for (let i = 0; i < 14; i++) {
      const d = somarDias(dia, i);
      for (const a of avisosDoDia(d, f03, 999)) por[ORIGEM[a.origem]].push({ id: a.id, titulo: a.titulo, texto: a.texto, hora: a.hora, data: d });
    }
    for (const [o, l] of Object.entries(por)) definirAvisos(o, l);
  }, [f03, dia]);
  return null;
}
