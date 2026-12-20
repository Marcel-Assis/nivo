/* O progresso do candidato, guardado no aparelho (AsyncStorage: localStorage na web).
   Nesta primeira versão não há login nem banco; o Supabase (projeto "nivo") entra quando o fluxo for validado. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ESPERA_ENTRE_TENTATIVAS_MIN, NOTA_PARA_PASSAR, TENTATIVAS_POR_DIA, vaga as acharVaga } from './exemplos';

const CHAVE = 'nivo-progresso-1';

export type Tentativa = { quando: number; nota: number };
export type Candidatura = { vaga: string; quando: number };

type Estado = {
  nome: string;
  tentativas: Record<string, Tentativa[]>; // por competência
  cursosVistos: string[];
  candidaturas: Candidatura[];
};

const VAZIO: Estado = { nome: '', tentativas: {}, cursosVistos: [], candidaturas: [] };
const DIA = 24 * 60 * 60 * 1000;

/* Regras da prova: passou quando alguma tentativa teve a nota mínima; até TENTATIVAS_POR_DIA em 24 h, com espera entre elas. */
export const aprovado = (ts: Tentativa[] = []) => ts.some(t => t.nota >= NOTA_PARA_PASSAR);
export const melhorNota = (ts: Tentativa[] = []) => (ts.length ? Math.max(...ts.map(t => t.nota)) : null);
export function liberaEm(ts: Tentativa[] = [], agora = Date.now()): number | null {
  const ultimas = ts.filter(t => agora - t.quando < DIA);
  if (ultimas.length >= TENTATIVAS_POR_DIA) return Math.min(...ultimas.map(t => t.quando)) + DIA;
  const ultima = ts[ts.length - 1];
  const espera = ultima ? ultima.quando + ESPERA_ENTRE_TENTATIVAS_MIN * 60 * 1000 : 0;
  return espera > agora ? espera : null;
}

type Api = Estado & {
  pronto: boolean;
  setNome: (n: string) => void;
  registrarTentativa: (competencia: string, nota: number) => void;
  marcarCurso: (id: string) => void;
  candidatar: (vaga: string) => void;
  podeCandidatar: (vaga: string) => boolean;
  apagarTudo: () => void;
};

const Ctx = createContext<Api | null>(null);

export function ProgressoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(VAZIO);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then(t => t && setEstado({ ...VAZIO, ...JSON.parse(t) }))
      .catch(() => {})
      .finally(() => setPronto(true));
  }, []);

  const mudar = useCallback((f: (e: Estado) => Estado) => {
    setEstado(e => {
      const novo = f(e);
      AsyncStorage.setItem(CHAVE, JSON.stringify(novo)).catch(() => {});
      return novo;
    });
  }, []);

  const api = useMemo<Api>(() => {
    const podeCandidatar = (id: string) => {
      const v = acharVaga(id);
      return !!v && (v.origem === 'externa' || v.exige.every(c => aprovado(estado.tentativas[c])));
    };
    return {
      ...estado,
      pronto,
      setNome: nome => mudar(e => ({ ...e, nome })),
      registrarTentativa: (c, nota) =>
        mudar(e => ({ ...e, tentativas: { ...e.tentativas, [c]: [...(e.tentativas[c] ?? []), { quando: Date.now(), nota }] } })),
      marcarCurso: id => mudar(e => (e.cursosVistos.includes(id) ? e : { ...e, cursosVistos: [...e.cursosVistos, id] })),
      candidatar: id =>
        mudar(e => (e.candidaturas.some(c => c.vaga === id) ? e : { ...e, candidaturas: [...e.candidaturas, { vaga: id, quando: Date.now() }] })),
      podeCandidatar,
      apagarTudo: () => mudar(() => VAZIO),
    };
  }, [estado, pronto, mudar]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useProgresso() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useProgresso fora do ProgressoProvider');
  return c;
}
