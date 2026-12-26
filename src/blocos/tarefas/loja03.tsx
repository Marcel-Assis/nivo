/* Os dados da frente 03 (tarefas, anotações, listas e, nos próximos lotes, compromissos, projetos e remédios).
   Ficam no aparelho, numa chave própria (não mexe nos dados da frente 01); subir para o banco é o lote 3, com as tabelas
   da frente 03 e o ok do Marcel ou do Gus. Toda mudança devolve o item de antes, para o Desfazer da tela. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Compromisso } from '../agenda/regras';
import * as L from '../listas/regras';
import * as N from '../notas/regras';
import type { Projeto } from '../projetos/regras';
import type { Remedio } from '../remedios/regras';
import type { ItemHoje } from './comum';
import * as T from './regras';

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
type Tipo = 'tarefas' | 'notas' | 'listas';
type ItemDe<K extends Tipo> = Dados03[K][number];

type Api03 = Dados03 & {
  pronto: boolean;
  /* grava (cria ou troca) e devolve o de antes (undefined = era novo) */
  gravar: <K extends Tipo>(tipo: K, item: ItemDe<K>) => ItemDe<K> | undefined;
  /* apaga e devolve o apagado, para o Desfazer */
  apagar: <K extends Tipo>(tipo: K, id: string) => ItemDe<K> | undefined;
  /* marca ou desmarca uma linha do Hoje que é desta frente */
  marcarHoje: (i: ItemHoje, dia: string) => void;
};

const Ctx = createContext<Api03 | null>(null);

export function Loja03Provider({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Dados03>(VAZIO);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then(t => t && setD({ ...VAZIO, ...JSON.parse(t) }))
      .finally(() => setPronto(true));
  }, []);
  useEffect(() => {
    if (pronto) AsyncStorage.setItem(CHAVE, JSON.stringify(d));
  }, [d, pronto]);

  const api = useMemo<Api03>(() => {
    const trocar = <K extends Tipo>(tipo: K, f: (lista: ItemDe<K>[]) => ItemDe<K>[]) =>
      setD(a => ({ ...a, [tipo]: f(a[tipo] as ItemDe<K>[]) }));
    return {
      ...d,
      pronto,
      gravar: (tipo, item) => {
        const antes = (d[tipo] as ItemDe<typeof tipo>[]).find(x => x.id === item.id);
        trocar(tipo, l => (l.some(x => x.id === item.id) ? l.map(x => (x.id === item.id ? item : x)) : [...l, item]));
        return antes;
      },
      apagar: (tipo, id) => {
        const antes = (d[tipo] as ItemDe<typeof tipo>[]).find(x => x.id === id);
        trocar(tipo, l => l.filter(x => x.id !== id));
        return antes;
      },
      marcarHoje: (i, dia) => {
        if (i.origem !== 'tarefa') return;
        const id = i.id.slice('tarefa:'.length);
        trocar('tarefas', l => l.map(t => (t.id !== id ? t : i.feito ? T.desmarcarHoje(t, dia) : T.concluir(T.emDia(t, dia), dia))));
      },
    };
  }, [d, pronto]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLoja03() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLoja03 fora do Loja03Provider');
  return c;
}

/* tudo o que a frente 03 manda para o Hoje deste dia */
export const hojeDa03 = (d: Dados03, dia: string): ItemHoje[] => [...T.noHoje(d.tarefas, dia), ...N.noHoje(d.notas, dia), ...L.noHoje(d.listas, dia)];
