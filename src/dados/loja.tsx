/* Os dados da pessoa: planos, o que já fez e a conversa. Ficam no aparelho (funciona sem internet e sem conta) e,
   com login, sobem para o banco (tabelas planos, feitos e registros, RLS: cada pessoa só vê o que é dela). A conversa fica só no aparelho.
   registros: quanto a pessoa anotou num dia de um hábito que se mede (500 ml de 2000); ao chegar no alvo, o dia vira feito. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useConta } from './conta';
import { diaDaSemana, entre, hoje, novoId, somarDias } from './datas';
import { configurado, supabase } from './supabase';
import { limpar, medidaDe } from './medidas';
import type { Habito, Medida, Mensagem, Plano, PropostaIA, Status, Tarefa } from './tipos';

const CHAVE = 'nivo-dados-v1';
type Dados = { planos: Plano[]; feitos: Record<string, number>; registros: Record<string, number>; conversa: Mensagem[] };
const VAZIO: Dados = { planos: [], feitos: {}, registros: {}, conversa: [] };

/* chave do feito: hábito = dia + plano + hábito (um por dia); tarefa = plano + tarefa (uma vez) */
export const chaveHabito = (dia: string, p: string, h: string) => `h:${dia}:${p}:${h}`;
export const chaveTarefa = (p: string, t: string) => `t:${p}:${t}`;

/* tarefas e hábitos soltos, fora de um plano, ficam num plano escondido (não aparece em Planos) para usar o mesmo caminho de gravação */
export const AVULSOS = 'avulsos';
export const visivel = (p: Plano) => p.id !== AVULSOS;

export type ItemDoDia =
  | { tipo: 'habito'; plano: Plano; habito: Habito; chave: string; feito: boolean; atrasado: false; medida: Medida | null; valor: number }
  | { tipo: 'tarefa'; plano: Plano; tarefa: Tarefa; chave: string; feito: boolean; atrasado: boolean; data: string };

type Api = Dados & {
  pronto: boolean;
  proposta: (p: PropostaIA) => Plano;
  aceitar: (id: string) => void;
  mudarStatus: (id: string, s: Status) => void;
  apagar: (id: string) => Plano | undefined;
  restaurar: (p: Plano) => void;
  alternar: (chave: string) => void;
  /* marcar na linha: tarefa e hábito sem medida alternam; com medida, completa o alvo (ou zera, se já estava feito) */
  marcar: (i: ItemDoDia) => void;
  /* soma no dia de um hábito que se mede (+250 ml) ou põe o valor certo; devolve o valor de antes, para o Desfazer */
  somar: (chave: string, delta: number, m: Medida) => number;
  definirValor: (chave: string, valor: number, m: Medida) => void;
  mudarHabito: (planoId: string, habitoId: string, patch: Partial<Habito>) => void;
  falar: (m: Mensagem) => void;
  limparConversa: () => void;
  doDia: (dia?: string) => ItemDoDia[];
  /* o que ficou para trás: não entra sozinho no dia seguinte (não amontoa); a pessoa traz para hoje ou pede para reorganizar */
  atrasadas: (dia?: string) => Extract<ItemDoDia, { tipo: 'tarefa' }>[];
  paraODia: (planoId: string, tarefaId: string, dia: string) => void;
  avulsa: (nome: string) => void;
};

const Ctx = createContext<Api | null>(null);

export function LojaProvider({ children }: { children: ReactNode }) {
  const { usuario } = useConta();
  const [d, setD] = useState<Dados>(VAZIO);
  const [pronto, setPronto] = useState(false);
  const subir = useRef<{ planos: Set<string>; feitos: Set<string>; registros: Set<string> }>({ planos: new Set(), feitos: new Set(), registros: new Set() });

  useEffect(() => {
    AsyncStorage.getItem(CHAVE).then(t => {
      if (t) setD({ ...VAZIO, ...JSON.parse(t) });
      setPronto(true);
    });
  }, []);
  useEffect(() => {
    if (pronto) AsyncStorage.setItem(CHAVE, JSON.stringify(d));
  }, [d, pronto]);

  /* ao entrar: junta o que está no banco com o que está no aparelho (o mais recente ganha) e sobe o resto */
  useEffect(() => {
    if (!configurado || !usuario || !pronto) return;
    (async () => {
      const [p, f, rg] = await Promise.all([
        supabase.from('planos').select('id, documento, atualizado_em'),
        supabase.from('feitos').select('chave, feito_em'),
        supabase.from('registros').select('chave, valor'),
      ]);
      if (p.error || f.error) return;
      setD(atual => {
        const porId = new Map(atual.planos.map(x => [x.id, x]));
        for (const r of p.data) {
          const doc = r.documento as Plano;
          const local = porId.get(r.id);
          if (!local || local.atualizado < doc.atualizado) porId.set(r.id, doc);
        }
        const feitos = { ...atual.feitos };
        for (const r of f.data) feitos[r.chave] = Date.parse(r.feito_em);
        const remotos = new Set(p.data.map(r => r.id));
        atual.planos.forEach(x => x.status !== 'proposta' && !remotos.has(x.id) && subir.current.planos.add(x.id));
        const remotosF = new Set(f.data.map(r => r.chave));
        Object.keys(atual.feitos).forEach(k => !remotosF.has(k) && subir.current.feitos.add(k));
        /* registros: o banco ganha (a soma de dois aparelhos fica com o último que gravou); sem a tabela ainda, ficam só no aparelho */
        const registros = { ...atual.registros };
        if (!rg.error) {
          for (const r of rg.data) registros[r.chave] = Number(r.valor);
          const remotosR = new Set(rg.data.map(r => r.chave));
          Object.keys(atual.registros).forEach(k => !remotosR.has(k) && subir.current.registros.add(k));
        }
        return { ...atual, planos: [...porId.values()], feitos, registros };
      });
    })();
  }, [usuario, pronto]);

  /* envia o que mudou (proposta não sobe: só o plano aceito); sem internet, tenta de novo na próxima mudança */
  useEffect(() => {
    if (!configurado || !usuario) return;
    const ps = [...subir.current.planos];
    const fs = [...subir.current.feitos];
    const rs = [...subir.current.registros];
    if (!ps.length && !fs.length && !rs.length) return;
    subir.current = { planos: new Set(), feitos: new Set(), registros: new Set() };
    (async () => {
      for (const id of ps) {
        const pl = d.planos.find(x => x.id === id);
        const r = pl
          ? await supabase.from('planos').upsert({ id, owner_id: usuario, nome: pl.nome, status: pl.status, documento: pl, atualizado_em: new Date(pl.atualizado).toISOString() }, { onConflict: 'owner_id,id' })
          : await supabase.from('planos').delete().eq('id', id);
        if (r.error) subir.current.planos.add(id);
      }
      for (const k of fs) {
        const r =
          k in d.feitos
            ? await supabase.from('feitos').upsert({ owner_id: usuario, chave: k, feito_em: new Date(d.feitos[k]).toISOString() }, { onConflict: 'owner_id,chave' })
            : await supabase.from('feitos').delete().eq('chave', k);
        if (r.error) subir.current.feitos.add(k);
      }
      for (const k of rs) {
        const r =
          k in d.registros
            ? await supabase.from('registros').upsert({ owner_id: usuario, chave: k, valor: d.registros[k], atualizado_em: new Date().toISOString() }, { onConflict: 'owner_id,chave' })
            : await supabase.from('registros').delete().eq('chave', k);
        if (r.error) subir.current.registros.add(k);
      }
    })();
  }, [d, usuario]);

  const api = useMemo<Api>(() => {
    const mudarPlano = (id: string, f: (p: Plano) => Plano) => {
      subir.current.planos.add(id);
      setD(a => ({ ...a, planos: a.planos.map(p => (p.id === id ? { ...f(p), atualizado: Date.now() } : p)) }));
    };
    /* grava o valor do dia e acerta o feito: chegou no alvo, o dia conta como feito (Evolução e o Hoje leem os feitos) */
    const porValor = (chave: string, v: number, m: Medida) => {
      const novo = Math.max(0, Math.round(v * 100) / 100);
      subir.current.registros.add(chave);
      subir.current.feitos.add(chave);
      setD(a => {
        const registros = { ...a.registros };
        if (novo > 0) registros[chave] = novo;
        else delete registros[chave];
        const feitos = { ...a.feitos };
        if (novo >= m.alvo) feitos[chave] = feitos[chave] ?? Date.now();
        else delete feitos[chave];
        return { ...a, registros, feitos };
      });
    };
    return {
      ...d,
      pronto,
      proposta: ia => {
        const p: Plano = {
          id: novoId(),
          nome: ia.nome,
          objetivo: ia.objetivo,
          semanas: Math.max(1, Math.min(52, Math.round(ia.semanas || 4))),
          inicio: hoje(),
          status: 'proposta',
          habitos: ia.habitos.map(h => ({ ...h, id: novoId(), dias: h.dias.filter(x => x >= 0 && x <= 6), medida: h.medida === null ? null : (limpar(h.medida) ?? medidaDe({ ...h, id: '', medida: undefined })) })),
          tarefas: ia.tarefas.map(t => ({ ...t, id: novoId(), dia: Math.max(0, Math.round(t.dia)) })),
          rotina: ia.rotina,
          dicas: ia.dicas,
          atualizado: Date.now(),
        };
        setD(a => ({ ...a, planos: [...a.planos, p] }));
        return p;
      },
      aceitar: id => mudarPlano(id, p => ({ ...p, status: 'ativo', inicio: hoje() })),
      mudarStatus: (id, s) => mudarPlano(id, p => ({ ...p, status: s })),
      apagar: id => {
        const p = d.planos.find(x => x.id === id);
        subir.current.planos.add(id);
        setD(a => ({ ...a, planos: a.planos.filter(x => x.id !== id) }));
        return p;
      },
      restaurar: p => {
        subir.current.planos.add(p.id);
        setD(a => ({ ...a, planos: [...a.planos.filter(x => x.id !== p.id), { ...p, atualizado: Date.now() }] }));
      },
      alternar: chave => {
        subir.current.feitos.add(chave);
        setD(a => {
          const feitos = { ...a.feitos };
          if (chave in feitos) delete feitos[chave];
          else feitos[chave] = Date.now();
          return { ...a, feitos };
        });
      },
      marcar: i => {
        if (i.tipo === 'habito' && i.medida) return porValor(i.chave, i.feito ? 0 : i.medida.alvo, i.medida);
        subir.current.feitos.add(i.chave);
        setD(a => {
          const feitos = { ...a.feitos };
          if (i.chave in feitos) delete feitos[i.chave];
          else feitos[i.chave] = Date.now();
          return { ...a, feitos };
        });
      },
      somar: (chave, delta, m) => {
        const antes = d.registros[chave] ?? 0;
        porValor(chave, antes + delta, m);
        return antes;
      },
      definirValor: (chave, v, m) => porValor(chave, v, m),
      mudarHabito: (planoId, habitoId, patch) => mudarPlano(planoId, p => ({ ...p, habitos: p.habitos.map(h => (h.id === habitoId ? { ...h, ...patch } : h)) })),
      falar: m => setD(a => ({ ...a, conversa: [...a.conversa, m].slice(-200) })),
      limparConversa: () => setD(a => ({ ...a, conversa: [], planos: a.planos.filter(p => p.status !== 'proposta') })),
      doDia: (dia = hoje()) => {
        const sem = diaDaSemana(dia);
        const itens: ItemDoDia[] = [];
        for (const p of d.planos) {
          if (p.status !== 'ativo') continue;
          const n = entre(p.inicio, dia);
          if (n < 0 || n >= p.semanas * 7) continue;
          for (const h of p.habitos) {
            if (!h.dias.includes(sem)) continue;
            const chave = chaveHabito(dia, p.id, h.id);
            const medida = medidaDe(h);
            const valor = d.registros[chave] ?? 0;
            itens.push({ tipo: 'habito', plano: p, habito: h, chave, feito: chave in d.feitos || (!!medida && valor >= medida.alvo), atrasado: false, medida, valor });
          }
          for (const t of p.tarefas) {
            const data = somarDias(p.inicio, t.dia);
            const chave = chaveTarefa(p.id, t.id);
            const feito = chave in d.feitos;
            if (data === dia) itens.push({ tipo: 'tarefa', plano: p, tarefa: t, chave, feito, atrasado: false, data });
          }
        }
        const hora = (i: ItemDoDia) => (i.tipo === 'habito' ? (i.habito.hora ?? '99') : '98');
        return itens.sort((a, b) => Number(a.feito) - Number(b.feito) || hora(a).localeCompare(hora(b)));
      },
      atrasadas: (dia = hoje()) => {
        const lista: Extract<ItemDoDia, { tipo: 'tarefa' }>[] = [];
        for (const p of d.planos) {
          if (p.status !== 'ativo') continue;
          for (const t of p.tarefas) {
            const data = somarDias(p.inicio, t.dia);
            const chave = chaveTarefa(p.id, t.id);
            if (data < dia && !(chave in d.feitos)) lista.push({ tipo: 'tarefa', plano: p, tarefa: t, chave, feito: false, atrasado: true, data });
          }
        }
        return lista.sort((a, b) => a.data.localeCompare(b.data));
      },
      paraODia: (planoId, tarefaId, dia) =>
        mudarPlano(planoId, p => ({ ...p, tarefas: p.tarefas.map(t => (t.id === tarefaId ? { ...t, dia: entre(p.inicio, dia) } : t)) })),
      avulsa: nome => {
        const t = nome.trim();
        if (!t) return;
        subir.current.planos.add(AVULSOS);
        setD(a => {
          const dia = hoje();
          const atual = a.planos.find(p => p.id === AVULSOS);
          const base: Plano = atual ?? {
            id: AVULSOS, nome: 'Avulsos', objetivo: '', semanas: 520, inicio: dia, status: 'ativo',
            habitos: [], tarefas: [], rotina: [], dicas: [], atualizado: 0,
          };
          const nova = { ...base, tarefas: [...base.tarefas, { id: novoId(), nome: t.slice(0, 120), dia: entre(base.inicio, dia) }], atualizado: Date.now() };
          return { ...a, planos: [...a.planos.filter(p => p.id !== AVULSOS), nova] };
        });
      },
    };
  }, [d, pronto]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLoja() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLoja fora do LojaProvider');
  return c;
}
