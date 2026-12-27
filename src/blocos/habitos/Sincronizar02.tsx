/* Frente 02 · sobe e desce a rotina, os hábitos e a dieta (tabela dados02). Sem login ou sem internet, tudo fica no aparelho.
   Ao entrar: lê os 3 documentos (1 pedido); o mais novo de cada lado ganha. Depois de uma mudança, sobe em 2 s; o que falha
   tenta de novo com espera crescente, quando a internet volta e quando o app volta para a frente. Não desenha nada. */
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { useConta } from '../../dados/conta';
import { espera, naoRepete } from '../../dados/fila';
import { configurado, supabase } from '../../dados/supabase';
import { aoMudar, DOCS02, fonte, lerMeta, marcarSujo, metaAtual, subiu, veio, type Doc02 } from './fonte02';
import { registrarHabitos02 } from './guardar';
import { registrarRotina02 } from '../rotina/guardar';

/* as fontes precisam existir antes da primeira leitura: chamadas aqui, e não por um import só pelo efeito (que o build da web tira) */
registrarHabitos02();
registrarRotina02();

export function Sincronizar02() {
  const { usuario } = useConta();
  const tentativa = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const enviando = useRef(false);

  useEffect(() => {
    if (!configurado || !usuario) return;
    let vivo = true;

    const subir = async () => {
      if (enviando.current || !vivo) return;
      const sujos = [...metaAtual().sujo];
      if (!sujos.length) return;
      enviando.current = true;
      let falhou = false;
      for (const d of sujos) {
        const f = fonte(d);
        if (!f) continue;
        await f.pronta();
        const quando = metaAtual().quando[d] ?? Date.now();
        const r = await supabase.from('dados02').upsert({ owner_id: usuario, chave: d, documento: f.ler(), atualizado_em: new Date(quando).toISOString() }, { onConflict: 'owner_id,chave' });
        if (!r.error || naoRepete(r.error.code)) subiu(d, quando);
        else falhou = true;
      }
      enviando.current = false;
      if (falhou && vivo) {
        tentativa.current += 1;
        timer.current = setTimeout(subir, espera(tentativa.current));
      } else tentativa.current = 0;
    };
    const logo = () => { clearTimeout(timer.current); timer.current = setTimeout(subir, 2000); };

    (async () => {
      await lerMeta();
      await Promise.all(DOCS02.map(d => fonte(d)?.pronta()));
      const r = await supabase.from('dados02').select('chave, documento, atualizado_em');
      if (!vivo) return;
      if (!r.error) {
        const remotos = new Map(r.data.map(x => [x.chave as Doc02, x]));
        for (const d of DOCS02) {
          const x = remotos.get(d);
          const local = metaAtual().quando[d] ?? 0;
          const quando = x ? Date.parse(x.atualizado_em) : 0;
          if (metaAtual().sujo.includes(d)) continue; // a mudança deste aparelho ainda vai subir
          if (x && quando > local) veio(d, x.documento, quando);
          else if (!x || local > quando) marcarSujo(d); // o banco ainda não tem, ou o daqui é mais novo
        }
      }
      subir();
    })();

    const tirar = aoMudar(logo);
    const voltou = () => { tentativa.current = 0; logo(); };
    const s = AppState.addEventListener('change', e => e === 'active' && voltou());
    const web = Platform.OS === 'web' && typeof window !== 'undefined';
    if (web) window.addEventListener('online', voltou);
    return () => {
      vivo = false;
      tirar();
      s.remove();
      clearTimeout(timer.current);
      if (web) window.removeEventListener('online', voltou);
    };
  }, [usuario]);
  return null;
}
