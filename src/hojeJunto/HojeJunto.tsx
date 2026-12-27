/* Frente 07 · o Homya dentro do Nivo: a marca "trouxe do Homya" (mostra "Abrir o Homya" em Você, P8 do combinado) e o Hoje junto
   (combinado docs/integracao-homya.md v9, seção 10). Tudo fica no aparelho (a última lista "Da casa" aparece sem internet) e conversa
   com o Homya só pela função homya-hoje do Nivo, que guarda o token. Sincroniza ao abrir, ao voltar para o app e depois de marcar algo:
   1) manda o que foi marcado aqui e ficou na fila; 2) pega o que a pessoa marcou no bloco "Do Nivo" do Homya e aplica aqui;
   3) manda a lista de hoje do Nivo (passos e hábitos, até 40); 4) recebe o "Da casa" de hoje. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useConta } from '../dados/conta';
import { hoje } from '../dados/datas';
import { useLoja } from '../dados/loja';
import { configurado, supabase } from '../dados/supabase';
import { hojeDa03, useLoja03 } from '../blocos/tarefas/loja03';
import { chamar } from '../importar/entrar';
import { listaDoNivo, aplicarMudancas, type ItemDaCasa, type Onde } from './regras';

const CHAVE = 'nivo-homya-v1';
type Estado = {
  trazidoEm: string | null;
  ligado: boolean;
  desde: string | null;
  onde: Onde;
  /* a ligação continua no Homya, mas o token venceu: a pessoa entra com o Homya de novo (plano B do combinado) */
  entrar: boolean;
  dia: string | null;
  itens: ItemDaCasa[];
  /* marcados aqui e ainda não confirmados pelo Homya (sem internet, sobem depois) */
  fila: { id: string; tipo: 'tarefa' | 'conta' }[];
};
const VAZIO: Estado = { trazidoEm: null, ligado: false, desde: null, onde: 'nivo', entrar: false, dia: null, itens: [], fila: [] };

type Api = Estado & {
  pronto: boolean;
  /* o "Da casa" de hoje que a tela mostra (o que está na fila aparece riscado) */
  daCasa: (ItemDaCasa & { feito: boolean })[];
  sincronizar: () => void;
  /* marca a tarefa ou paga a conta no Homya; 'pague' = a conta só se paga pelo Homya */
  marcar: (i: ItemDaCasa) => Promise<'ok' | 'pague' | 'depois'>;
  escolher: (onde: Onde) => Promise<boolean>;
  desligar: () => Promise<void>;
  /* depois do Entrar com o Homya (tela /homya/volta) */
  ligou: (d: { onde?: unknown; desde?: unknown }) => void;
  trouxe: (quando: string) => void;
};

const Ctx = createContext<Api | null>(null);

export function HomyaProvider({ children }: { children: ReactNode }) {
  const { usuario, geracao } = useConta();
  const loja = useLoja();
  const f03 = useLoja03();
  const [e, setE] = useState<Estado>(VAZIO);
  const [pronto, setPronto] = useState(false);
  const eRef = useRef(e);
  eRef.current = e;
  const lojas = useRef({ loja, f03 });
  lojas.current = { loja, f03 };
  const rodando = useRef(false);
  const ultima = useRef(0);

  useEffect(() => {
    let vivo = true;
    /* outra conta entrou neste aparelho (src/conta/dono.ts): começa do vazio */
    if (geracao) {
      setPronto(false);
      setE(VAZIO);
    }
    AsyncStorage.getItem(CHAVE).then(t => {
      if (!vivo) return;
      if (t) setE({ ...VAZIO, ...JSON.parse(t) });
      setPronto(true);
    });
    return () => {
      vivo = false;
    };
  }, [geracao]);
  useEffect(() => {
    if (pronto) AsyncStorage.setItem(CHAVE, JSON.stringify(e)).catch(() => {});
  }, [e, pronto]);

  /* a marca "trouxe" vem do banco (outro aparelho pode ter trazido) */
  useEffect(() => {
    if (!configurado || !usuario || !pronto) return;
    supabase.from('homya_trazido').select('levado_em').maybeSingle().then(({ data }) => {
      if (data?.levado_em) setE(x => ({ ...x, trazidoEm: data.levado_em }));
    });
  }, [usuario, pronto]);

  const sincronizar = useCallback(async () => {
    if (!configurado || !usuario || !eRef.current.ligado || rodando.current) return;
    rodando.current = true;
    ultima.current = Date.now();
    try {
      // 1) o que ficou na fila (marcado sem internet)
      for (const f of eRef.current.fila) {
        const r = await chamar('homya-hoje', { acao: 'feito', ...f });
        if (!r.ok && r.erro === 'sem_internet') return;
        setE(x => ({ ...x, fila: x.fila.filter(y => y.id !== f.id) }));
      }
      const dia = hoje();
      const { loja: l, f03: g } = lojas.current;
      const r = await chamar('homya-hoje', { acao: 'sincronizar', dia, itens: listaDoNivo(l.doDia(dia), hojeDa03(g, dia), l.areas) });
      if (!r.ok) return;
      const d = r.dados;
      if (d.ligado === false) return setE(x => ({ ...x, ligado: false, itens: [], entrar: false }));
      if (d.entrar) return setE(x => ({ ...x, entrar: true }));
      // 2) o que a pessoa marcou no Homya vale aqui
      aplicarMudancas(Array.isArray(d.mudancas) ? (d.mudancas as { id: string; feito: boolean }[]) : [], dia, lojas.current.loja, lojas.current.f03);
      setE(x => ({
        ...x, entrar: false, onde: (d.onde as Onde) ?? x.onde, dia: typeof d.dia === 'string' ? d.dia : dia,
        itens: Array.isArray(d.itens) ? (d.itens as ItemDaCasa[]) : [], desde: x.desde ?? (typeof d.desde === 'string' ? d.desde : null),
      }));
    } finally {
      rodando.current = false;
    }
  }, [usuario]);

  /* ao abrir, ao voltar para o app e quando algo do dia muda aqui (com um respiro, para juntar vários toques) */
  const assinatura = useMemo(() => listaDoNivo(loja.doDia(hoje()), hojeDa03(f03, hoje()), loja.areas).map(i => `${i.id}${i.feito ? 1 : 0}`).join(','), [loja, f03]);
  useEffect(() => {
    if (!pronto || !e.ligado) return;
    const t = setTimeout(sincronizar, 2500);
    return () => clearTimeout(t);
  }, [assinatura, pronto, e.ligado, sincronizar]);
  useEffect(() => {
    const s = AppState.addEventListener('change', x => x === 'active' && Date.now() - ultima.current > 20_000 && sincronizar());
    return () => s.remove();
  }, [sincronizar]);

  const api = useMemo<Api>(() => {
    const naFila = new Set(e.fila.map(f => f.id));
    const valeHoje = e.dia === hoje() || e.dia === null;
    return {
      ...e,
      pronto,
      daCasa: e.ligado && valeHoje ? e.itens.map(i => ({ ...i, feito: naFila.has(i.id) })) : [],
      sincronizar: () => void sincronizar(),
      marcar: async i => {
        setE(x => ({ ...x, fila: [...x.fila.filter(f => f.id !== i.id), { id: i.id, tipo: i.tipo }] }));
        const r = await chamar('homya-hoje', { acao: 'feito', id: i.id, tipo: i.tipo });
        if (!r.ok && r.erro === 'sem_internet') return 'depois';
        setE(x => ({ ...x, fila: x.fila.filter(f => f.id !== i.id), ...(r.ok ? { itens: x.itens.filter(y => y.id !== i.id) } : {}) }));
        if (!r.ok && r.erro === 'pague_no_homya') return 'pague';
        return 'ok';
      },
      escolher: async onde => {
        const antes = e.onde;
        setE(x => ({ ...x, onde }));
        const r = await chamar('homya-hoje', { acao: 'escolha', onde });
        if (r.ok && r.dados.ligado === false) setE(x => ({ ...x, ligado: false, itens: [] }));
        if (!r.ok) setE(x => ({ ...x, onde: antes }));
        return r.ok;
      },
      desligar: async () => {
        await chamar('homya-hoje', { acao: 'desligar' });
        setE(x => ({ ...x, ligado: false, desde: null, itens: [], fila: [], entrar: false }));
      },
      ligou: d => {
        setE(x => ({ ...x, ligado: true, entrar: false, onde: (['homya', 'nivo', 'dois'].includes(d.onde as string) ? d.onde : x.onde) as Onde, desde: typeof d.desde === 'string' ? d.desde : new Date().toISOString() }));
        setTimeout(sincronizar, 300);
      },
      trouxe: quando => setE(x => ({ ...x, trazidoEm: quando })),
    };
  }, [e, pronto, sincronizar]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useHomya() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useHomya fora do HomyaProvider');
  return c;
}
