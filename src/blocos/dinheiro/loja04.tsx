/* Os dados do dinheiro (frente 04): contas, gastos, renda, dívidas, objetivos e o plano. Ficam no aparelho, numa chave própria, e,
   com login, sobem para a tabela dinheiro do banco (migração f04_dinheiro): uma linha por coisa, com o documento inteiro.
   Mesmo jeito da loja da frente 03: a tela muda na hora, a fila sobe depois (sem internet, tenta de novo), a primeira leitura é
   completa e as seguintes pedem só o que mudou; o mais recente ganha. Apagar sobe como apagado. Toda mudança devolve o de antes,
   para o Desfazer da tela. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { useConta } from '../../dados/conta';
import { aPartir, espera, maiorHora, naoRepete } from '../../dados/fila';
import { configurado, supabase } from '../../dados/supabase';
import { VAZIO04, planoVazio, type Dados04, type PlanoDinheiro } from './regras';

const CHAVE = 'nivo-f04-v1';
const CHAVE_FILA = 'nivo-f04-fila-v1';
const CHAVE_LIDO = 'nivo-f04-lido-v1';
type Lista = 'contas' | 'gastos' | 'fontes' | 'entradas' | 'dividas' | 'objetivos';
const LISTAS: Lista[] = ['contas', 'gastos', 'fontes', 'entradas', 'dividas', 'objetivos'];
/* o nome do tipo no banco (coluna tipo); o plano é um documento só, com id 'plano' */
const NO_BANCO: Record<Lista | 'plano', string> = { contas: 'conta', gastos: 'gasto', fontes: 'fonte', entradas: 'entrada', dividas: 'divida', objetivos: 'objetivo', plano: 'plano' };
const DO_BANCO = Object.fromEntries(Object.entries(NO_BANCO).map(([k, v]) => [v, k])) as Record<string, Lista | 'plano'>;
const chave = (t: Lista | 'plano', id: string) => `${t}:${id}`;
export type ItemDe<K extends Lista> = Dados04[K][number];

type Api04 = Dados04 & {
  pronto: boolean;
  /* grava (cria ou troca) e devolve o de antes (undefined = era novo) */
  gravar: <K extends Lista>(tipo: K, item: ItemDe<K>) => ItemDe<K> | undefined;
  /* grava vários de uma vez (a compra parcelada, o imprevisto) */
  gravarVarios: <K extends Lista>(tipo: K, itens: ItemDe<K>[]) => void;
  apagar: <K extends Lista>(tipo: K, id: string) => ItemDe<K> | undefined;
  apagarVarios: <K extends Lista>(tipo: K, ids: string[]) => ItemDe<K>[];
  /* muda o plano e devolve o de antes */
  mudarPlano: (f: (p: PlanoDinheiro) => PlanoDinheiro) => PlanoDinheiro;
  /* relê o que mudou no banco (o que o Nivo anotou), no máximo a cada 20 s: o Dinheiro chama ao abrir */
  reler: () => void;
};

const Ctx = createContext<Api04 | null>(null);

export function Loja04Provider({ children }: { children: ReactNode }) {
  const { usuario, geracao } = useConta();
  const [d, setD] = useState<Dados04>(VAZIO04);
  const [pronto, setPronto] = useState(false);
  const fila = useRef(new Set<string>());
  const enviando = useRef(false);
  const tentativa = useRef(0);
  const [cutucar, setCutucar] = useState(0);
  const [lerDeNovo, setLerDeNovo] = useState(0);
  const dRef = useRef(d);
  dRef.current = d;

  useEffect(() => {
    let vivo = true;
    /* outra conta entrou neste aparelho (src/conta/dono.ts): começa do vazio e lê de novo */
    if (geracao) {
      setPronto(false);
      setD(VAZIO04());
      fila.current.clear();
      ultimaLeitura.current = 0;
    }
    Promise.all([AsyncStorage.getItem(CHAVE), AsyncStorage.getItem(CHAVE_FILA)])
      .then(([t, f]) => {
        if (!vivo) return;
        if (t) {
          const o = JSON.parse(t);
          setD({ ...VAZIO04(), ...o, plano: { ...planoVazio(), ...o.plano } });
        }
        if (f) (JSON.parse(f) as string[]).forEach(k => fila.current.add(k));
      })
      .catch(() => {})
      .finally(() => vivo && setPronto(true));
    return () => {
      vivo = false;
    };
  }, [geracao]);
  const guardarFila = () => AsyncStorage.setItem(CHAVE_FILA, JSON.stringify([...fila.current])).catch(() => {});
  useEffect(() => {
    if (!pronto) return;
    AsyncStorage.setItem(CHAVE, JSON.stringify(d));
    guardarFila();
  }, [d, pronto]);

  useEffect(() => {
    const voltou = () => {
      tentativa.current = 0;
      setCutucar(n => n + 1);
      setLerDeNovo(n => n + 1);
    };
    const s = AppState.addEventListener('change', e => e === 'active' && voltou());
    const web = Platform.OS === 'web' && typeof window !== 'undefined';
    if (web) window.addEventListener('online', voltou);
    return () => {
      s.remove();
      if (web) window.removeEventListener('online', voltou);
    };
  }, []);

  /* lê do banco: a primeira vez da conta, tudo (e o que só existe no aparelho entra na fila); depois, só o que mudou (no máximo a cada 5 min) */
  const ultimaLeitura = useRef(0);
  const forcar = useRef(false);
  useEffect(() => {
    if (!configurado || !usuario || !pronto) return;
    if (lerDeNovo && Date.now() - ultimaLeitura.current < (forcar.current ? 20_000 : 5 * 60_000)) return;
    forcar.current = false;
    ultimaLeitura.current = Date.now();
    (async () => {
      let marca: { usuario: string; desde?: string } = { usuario };
      try {
        const m = JSON.parse((await AsyncStorage.getItem(CHAVE_LIDO)) ?? 'null');
        if (m?.usuario === usuario) marca = m;
      } catch {}
      const completa = !marca.desde;
      let q = supabase.from('dinheiro').select('tipo, id, documento, apagado, atualizado_em');
      if (!completa) q = q.gt('atualizado_em', aPartir(marca.desde)!);
      const r = await q;
      if (r.error) return; // sem a tabela ou sem internet: fica no aparelho
      setD(atual => {
        const novo = { ...atual };
        for (const t of LISTAS) {
          const porId = new Map((atual[t] as ItemDe<typeof t>[]).map(x => [x.id, x]));
          for (const row of r.data.filter(x => DO_BANCO[x.tipo] === t)) {
            if (fila.current.has(chave(t, row.id))) continue;
            const local = porId.get(row.id);
            const quando = Date.parse(row.atualizado_em);
            if (row.apagado) {
              if (local && local.atualizado <= quando) porId.delete(row.id);
            } else if (row.documento && (!local || local.atualizado < (row.documento as { atualizado: number }).atualizado)) porId.set(row.id, row.documento as never);
          }
          if (completa) {
            const remotos = new Set(r.data.filter(x => DO_BANCO[x.tipo] === t).map(x => x.id));
            for (const x of atual[t]) if (!remotos.has(x.id)) fila.current.add(chave(t, x.id));
          }
          (novo as Record<Lista, unknown[]>)[t] = [...porId.values()];
        }
        const p = r.data.find(x => x.tipo === 'plano' && !x.apagado);
        if (p?.documento && !fila.current.has(chave('plano', 'plano')) && (p.documento as PlanoDinheiro).atualizado > atual.plano.atualizado)
          novo.plano = { ...planoVazio(), ...(p.documento as PlanoDinheiro) };
        else if (completa && !p && atual.plano.atualizado) fila.current.add(chave('plano', 'plano'));
        return novo;
      });
      const desde = maiorHora(r.data.map(x => x.atualizado_em), marca.desde ?? new Date(0).toISOString());
      AsyncStorage.setItem(CHAVE_LIDO, JSON.stringify({ usuario, desde })).catch(() => {});
      setCutucar(n => n + 1);
    })();
  }, [usuario, pronto, lerDeNovo]);

  /* sobe a fila, um envio por vez; o que falha volta e tenta de novo com espera crescente */
  useEffect(() => {
    if (!configurado || !usuario || !pronto || enviando.current || !fila.current.size) return;
    const lote = [...fila.current];
    fila.current = new Set();
    enviando.current = true;
    (async () => {
      let falhou = false;
      const linhas = lote.map(k => {
        const [t, id] = k.split(/:(.*)/s) as [Lista | 'plano', string];
        const item = t === 'plano' ? dRef.current.plano : (dRef.current[t] as { id: string; atualizado: number }[] | undefined)?.find(x => x.id === id);
        return {
          k,
          row: { owner_id: usuario, tipo: NO_BANCO[t], id, documento: item ?? null, apagado: !item, atualizado_em: new Date(item?.atualizado || Date.now()).toISOString() },
        };
      });
      const ok = linhas.filter(l => l.row.tipo);
      if (ok.length) {
        const r = await supabase.from('dinheiro').upsert(ok.map(l => l.row), { onConflict: 'owner_id,tipo,id' });
        if (r.error && !naoRepete(r.error.code)) {
          ok.forEach(l => fila.current.add(l.k));
          falhou = true;
        }
      }
      enviando.current = false;
      guardarFila();
      if (falhou) {
        tentativa.current += 1;
        setTimeout(() => setCutucar(n => n + 1), espera(tentativa.current));
      } else {
        tentativa.current = 0;
        if (fila.current.size) setCutucar(n => n + 1);
      }
    })();
  }, [d, usuario, pronto, cutucar]);

  const api = useMemo<Api04>(() => {
    const trocar = <K extends Lista>(tipo: K, f: (lista: ItemDe<K>[]) => ItemDe<K>[]) => setD(a => ({ ...a, [tipo]: f(a[tipo] as ItemDe<K>[]) }));
    return {
      ...d,
      pronto,
      gravar: (tipo, item) => {
        fila.current.add(chave(tipo, item.id));
        const antes = (d[tipo] as ItemDe<typeof tipo>[]).find(x => x.id === item.id);
        trocar(tipo, l => (l.some(x => x.id === item.id) ? l.map(x => (x.id === item.id ? item : x)) : [...l, item]));
        return antes;
      },
      gravarVarios: (tipo, itens) => {
        itens.forEach(i => fila.current.add(chave(tipo, i.id)));
        const ids = new Set(itens.map(i => i.id));
        trocar(tipo, l => [...l.filter(x => !ids.has(x.id)), ...itens]);
      },
      apagar: (tipo, id) => {
        fila.current.add(chave(tipo, id));
        const antes = (d[tipo] as ItemDe<typeof tipo>[]).find(x => x.id === id);
        trocar(tipo, l => l.filter(x => x.id !== id));
        return antes;
      },
      apagarVarios: (tipo, ids) => {
        const s = new Set(ids);
        ids.forEach(id => fila.current.add(chave(tipo, id)));
        const antes = (d[tipo] as ItemDe<typeof tipo>[]).filter(x => s.has(x.id));
        trocar(tipo, l => l.filter(x => !s.has(x.id)));
        return antes;
      },
      reler: () => {
        forcar.current = true;
        setLerDeNovo(n => n + 1);
      },
      mudarPlano: f => {
        fila.current.add(chave('plano', 'plano'));
        const antes = d.plano;
        setD(a => ({ ...a, plano: { ...f(a.plano), atualizado: Date.now() } }));
        return antes;
      },
    };
  }, [d, pronto]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLoja04() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLoja04 fora do Loja04Provider');
  return c;
}
