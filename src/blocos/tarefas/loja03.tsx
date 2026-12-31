/* Os dados da frente 03 (tarefas, anotações, listas e, nos próximos lotes, compromissos, projetos e remédios).
   Ficam no aparelho, numa chave própria (não mexe nos dados da frente 01), e, com login, sobem para a tabela itens do banco
   (migração f03_itens): uma linha por item, com o item inteiro em documento. Mesmo jeito da loja da 01 (src/dados/fila.ts):
   a tela muda na hora, a fila sobe depois (sem internet, tenta de novo), a primeira leitura é completa e as seguintes pedem só
   o que mudou; o mais recente ganha. Apagar sobe como apagado, para o outro aparelho também apagar.
   Toda mudança devolve o item de antes, para o Desfazer da tela. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { useConta } from '../../dados/conta';
import { aPartir, espera, maiorHora, naoRepete } from '../../dados/fila';
import { configurado, supabase } from '../../dados/supabase';
import * as A from '../agenda/regras';
import type { Compromisso } from '../agenda/regras';
import * as L from '../listas/regras';
import * as N from '../notas/regras';
import * as P from '../projetos/regras';
import type { Projeto } from '../projetos/regras';
import * as R from '../remedios/regras';
import { REMEDIOS } from '../remedios/ligado';
import type { Remedio } from '../remedios/regras';
import type { ItemHoje } from './comum';
import * as T from './regras';
import { marcarTirados } from '../../importar/guardarTirados';

const CHAVE = 'nivo-f03-v1';
export type Dados03 = {
  tarefas: T.Tarefa[];
  notas: N.Nota[];
  listas: L.Lista[];
  compromissos: Compromisso[];
  projetos: Projeto[];
  remedios: Remedio[];
};
const VAZIO: Dados03 = { tarefas: [], notas: [], listas: [], compromissos: [], projetos: [], remedios: [] };
type Tipo = 'tarefas' | 'notas' | 'listas' | 'compromissos' | 'projetos' | 'remedios';
const TIPOS: Tipo[] = ['tarefas', 'notas', 'listas', 'compromissos', 'projetos', 'remedios'];
/* o nome do tipo no banco (coluna tipo) */
const NO_BANCO: Record<Tipo, string> = { tarefas: 'tarefa', notas: 'nota', listas: 'lista', compromissos: 'compromisso', projetos: 'projeto', remedios: 'remedio' };
const DO_BANCO = Object.fromEntries(TIPOS.map(t => [NO_BANCO[t], t])) as Record<string, Tipo>;
const CHAVE_FILA = 'nivo-f03-fila-v1';
const CHAVE_LIDO = 'nivo-f03-lido-v1';
/* a fila: "tipo:id" do que mudou e ainda não subiu */
const chave = (t: Tipo, id: string) => `${t}:${id}`;
type ItemDe<K extends Tipo> = Dados03[K][number];

type Api03 = Dados03 & {
  pronto: boolean;
  /* a primeira leitura do banco já terminou (ou não há conta): o que estava na conta já chegou ao aparelho */
  lida: boolean;
  /* grava (cria ou troca) e devolve o de antes (undefined = era novo) */
  gravar: <K extends Tipo>(tipo: K, item: ItemDe<K>) => ItemDe<K> | undefined;
  /* apaga e devolve o apagado, para o Desfazer */
  apagar: <K extends Tipo>(tipo: K, id: string) => ItemDe<K> | undefined;
  /* marca ou desmarca uma linha do Hoje que é desta frente */
  marcarHoje: (i: ItemHoje, dia: string) => void;
};

const Ctx = createContext<Api03 | null>(null);

export function Loja03Provider({ children }: { children: ReactNode }) {
  const { usuario, geracao } = useConta();
  const [d, setD] = useState<Dados03>(VAZIO);
  const [pronto, setPronto] = useState(false);
  const [lida, setLida] = useState(false);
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
      setLida(false);
      setD(VAZIO);
      fila.current.clear();
      ultimaLeitura.current = 0;
    }
    Promise.all([AsyncStorage.getItem(CHAVE), AsyncStorage.getItem(CHAVE_FILA)])
      .then(([t, f]) => {
        if (!vivo) return;
        if (t) setD({ ...VAZIO, ...JSON.parse(t) });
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

  /* a internet voltou ou o app voltou para a frente: sobe a fila e relê o que mudou */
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
  useEffect(() => {
    if (pronto && (!configurado || !usuario)) setLida(true);
    if (!configurado || !usuario || !pronto) return;
    if (lerDeNovo && Date.now() - ultimaLeitura.current < 5 * 60_000) return;
    ultimaLeitura.current = Date.now();
    (async () => {
      let marca: { usuario: string; desde?: string } = { usuario };
      try {
        const m = JSON.parse((await AsyncStorage.getItem(CHAVE_LIDO)) ?? 'null');
        if (m?.usuario === usuario) marca = m;
      } catch {}
      const completa = !marca.desde;
      let q = supabase.from('itens').select('tipo, id, documento, apagado, atualizado_em');
      if (!completa) q = q.gt('atualizado_em', aPartir(marca.desde)!);
      const r = await q;
      if (r.error) return setLida(true); // sem a tabela ou sem internet: fica no aparelho
      setD(atual => {
        const novo = { ...atual };
        for (const t of TIPOS) {
          const porId = new Map((atual[t] as ItemDe<typeof t>[]).map(x => [x.id, x]));
          for (const row of r.data.filter(x => DO_BANCO[x.tipo] === t)) {
            if (fila.current.has(chave(t, row.id))) continue; // a mudança deste aparelho ainda vai subir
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
          (novo as Record<Tipo, unknown[]>)[t] = [...porId.values()];
        }
        return novo;
      });
      setLida(true);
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
        const [t, id] = k.split(/:(.*)/s) as [Tipo, string];
        const item = (dRef.current[t] as { id: string; atualizado: number }[] | undefined)?.find(x => x.id === id);
        return {
          k,
          row: {
            owner_id: usuario, tipo: NO_BANCO[t], id, documento: item ?? null, apagado: !item,
            atualizado_em: new Date(item?.atualizado ?? Date.now()).toISOString(),
          },
        };
      });
      const ok = linhas.filter(l => l.row.tipo);
      if (ok.length) {
        const r = await supabase.from('itens').upsert(ok.map(l => l.row), { onConflict: 'owner_id,tipo,id' });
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

  const api = useMemo<Api03>(() => {
    const trocar = <K extends Tipo>(tipo: K, f: (lista: ItemDe<K>[]) => ItemDe<K>[]) =>
      setD(a => ({ ...a, [tipo]: f(a[tipo] as ItemDe<K>[]) }));
    return {
      ...d,
      pronto,
      lida,
      gravar: (tipo, item) => {
        fila.current.add(chave(tipo, item.id));
        const antes = (d[tipo] as ItemDe<typeof tipo>[]).find(x => x.id === item.id);
        if (!antes) marcarTirados([], [item.id]); // voltou pelo Desfazer
        trocar(tipo, l => (l.some(x => x.id === item.id) ? l.map(x => (x.id === item.id ? item : x)) : [...l, item]));
        return antes;
      },
      apagar: (tipo, id) => {
        marcarTirados([id]); // o que veio do Homya não volta num Trazer de novo
        fila.current.add(chave(tipo, id));
        const antes = (d[tipo] as ItemDe<typeof tipo>[]).find(x => x.id === id);
        trocar(tipo, l => l.filter(x => x.id !== id));
        return antes;
      },
      marcarHoje: (i, dia) => {
        const [, id, mais] = i.id.split(':');
        if (i.origem === 'tarefa') {
          fila.current.add(chave('tarefas', id));
          trocar('tarefas', l => l.map(t => (t.id !== id ? t : i.feito ? T.desmarcarHoje(t, dia) : T.concluir(T.emDia(t, dia), dia))));
        } else if (i.origem === 'remedio') {
          fila.current.add(chave('remedios', id));
          trocar('remedios', l => l.map(r => (r.id === id ? R.tomar(r, dia, i.id.slice(`remedio:${id}:`.length)) : r)));
        } else if (i.origem === 'projeto') {
          fila.current.add(chave('projetos', id));
          trocar('projetos', l => l.map(p => (p.id === id ? P.marcarEtapa(p, mais, dia) : p)));
        }
      },
    };
  }, [d, pronto, lida]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLoja03() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLoja03 fora do Loja03Provider');
  return c;
}

/* tudo o que a frente 03 manda para o Hoje deste dia */
export const hojeDa03 = (d: Dados03, dia: string): ItemHoje[] => [
  ...A.noHoje(d.compromissos, dia), ...(REMEDIOS ? R.noHoje(d.remedios, dia) : []), ...T.noHoje(d.tarefas, dia), ...P.noHoje(d.projetos, dia),
  ...N.noHoje(d.notas, dia), ...L.noHoje(d.listas, dia),
].sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''));
