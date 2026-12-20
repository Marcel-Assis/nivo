/* O progresso do candidato. Fica sempre no aparelho (AsyncStorage: localStorage na web) e, com login, também na conta
   (Supabase "nivo": provas com nota, cursos feitos e candidaturas). No login, o que só estava no aparelho sobe para a conta
   e o que só estava na conta desce para o aparelho. Vagas externas vistas ficam só no aparelho. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useConta } from './conta';
import { supabase } from './supabase';
import { ESPERA_ENTRE_TENTATIVAS_MIN, NOTA_PARA_PASSAR, TENTATIVAS_POR_DIA, vaga as acharVaga } from './exemplos';

const CHAVE = 'nivo-progresso-1';

/* naConta: corrigida no servidor (vale para as empresas); sem isso, foi feita sem conta e só vale neste aparelho */
export type Tentativa = { quando: number; nota: number; naConta?: true };
export type Candidatura = { vaga: string; quando: number; situacao?: import('./empresa').Situacao; feedback?: string | null };

type Estado = {
  nome: string;
  tentativas: Record<string, Tentativa[]>; // por competência
  cursosVistos: string[];
  candidaturas: Candidatura[]; // só vagas do Nivo
  vistas: string[]; // vagas externas cujo link original a pessoa abriu (abrir não é se candidatar)
};

const VAZIO: Estado = { nome: '', tentativas: {}, cursosVistos: [], candidaturas: [], vistas: [] };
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

/* Junta o aparelho com a conta: cada lado fica com tudo que o outro tem. Tentativa é a mesma quando o horário bate. */
type Remoto = { provas: { competencia: string; acertos: number; total: number; feita_em: string }[]; cursos: string[]; candidaturas: { vaga_id: string; criada_em: string; situacao: import('./empresa').Situacao; feedback: string | null }[]; nome: string | null };

async function lerConta(usuario: string): Promise<Remoto> {
  const [p, c, k, n] = await Promise.all([
    supabase.from('provas').select('competencia, acertos, total, feita_em').eq('usuario', usuario),
    supabase.from('cursos_feitos').select('curso_id').eq('usuario', usuario),
    supabase.from('candidaturas').select('vaga_id, criada_em, situacao, feedback').eq('usuario', usuario),
    supabase.from('perfis').select('nome').eq('id', usuario).maybeSingle(),
  ]);
  const erro = p.error ?? c.error ?? k.error ?? n.error;
  if (erro) throw erro;
  return { provas: p.data ?? [], cursos: (c.data ?? []).map(x => x.curso_id), candidaturas: k.data ?? [], nome: n.data?.nome ?? null };
}

async function sincronizar(local: Estado, usuario: string): Promise<Estado> {
  const r = await lerConta(usuario);
  /* provas feitas sem conta não sobem: a nota que vale para as empresas é só a corrigida no servidor (entregar_prova) */
  const subirCursos = local.cursosVistos.filter(id => !r.cursos.includes(id)).map(curso_id => ({ usuario, curso_id }));
  const subirCand = local.candidaturas
    .filter(c => !r.candidaturas.some(x => x.vaga_id === c.vaga))
    .map(c => ({ usuario, vaga_id: c.vaga, criada_em: new Date(c.quando).toISOString() }));
  await Promise.all([
    subirCursos.length ? supabase.from('cursos_feitos').upsert(subirCursos, { ignoreDuplicates: true }) : null,
    subirCand.length ? supabase.from('candidaturas').upsert(subirCand, { ignoreDuplicates: true }) : null,
    local.nome && !r.nome ? supabase.from('perfis').update({ nome: local.nome }).eq('id', usuario) : null,
  ]);

  const tentativas: Record<string, Tentativa[]> = {};
  for (const [c, ts] of Object.entries(local.tentativas)) tentativas[c] = [...ts];
  for (const x of r.provas) {
    const quando = new Date(x.feita_em).getTime();
    const lista = (tentativas[x.competencia] ??= []);
    const igual = lista.find(t => t.quando === quando);
    if (igual) igual.naConta = true;
    else lista.push({ quando, nota: x.acertos / x.total, naConta: true });
  }
  for (const c of Object.keys(tentativas)) tentativas[c].sort((a, b) => a.quando - b.quando);
  const candidaturas = local.candidaturas.map(c => {
    const x = r.candidaturas.find(y => y.vaga_id === c.vaga);
    return x ? { ...c, situacao: x.situacao, feedback: x.feedback } : c;
  });
  for (const x of r.candidaturas)
    if (!candidaturas.some(c => c.vaga === x.vaga_id))
      candidaturas.push({ vaga: x.vaga_id, quando: new Date(x.criada_em).getTime(), situacao: x.situacao, feedback: x.feedback });
  return {
    ...local,
    nome: r.nome || local.nome,
    tentativas,
    cursosVistos: [...new Set([...local.cursosVistos, ...r.cursos])],
    candidaturas,
  };
}


type Api = Estado & {
  pronto: boolean;
  /* 'nuvem': o progresso também está na conta; 'aparelho': sem login; 'erro': a última gravação na conta falhou */
  guardado: 'aparelho' | 'nuvem' | 'sincronizando' | 'erro';
  setNome: (n: string) => void;
  /* naConta: já gravada pelo servidor (prova valendo); sem conta, fica só no aparelho */
  registrarTentativa: (competencia: string, nota: number, naConta?: { quando: number }) => void;
  marcarCurso: (id: string) => void;
  candidatar: (vaga: string) => void;
  marcarVista: (vaga: string) => void;
  podeCandidatar: (vaga: string) => boolean;
  apagarTudo: () => void;
};

const Ctx = createContext<Api | null>(null);

export function ProgressoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(VAZIO);
  const [pronto, setPronto] = useState(false);
  const [guardado, setGuardado] = useState<Api['guardado']>('aparelho');
  const { usuario } = useConta();

  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then(t => {
        if (!t) return;
        const e: Estado = { ...VAZIO, ...JSON.parse(t) };
        /* a 1ª versão gravava "candidatura" ao abrir uma vaga externa: vira "vista" */
        const externa = (id: string) => acharVaga(id)?.origem === 'externa';
        const mover = e.candidaturas.filter(c => externa(c.vaga)).map(c => c.vaga);
        const novo = { ...e, candidaturas: e.candidaturas.filter(c => !externa(c.vaga)), vistas: [...new Set([...e.vistas, ...mover])] };
        setEstado(novo);
        if (mover.length) AsyncStorage.setItem(CHAVE, JSON.stringify(novo)).catch(() => {});
      })
      .catch(() => {})
      .finally(() => setPronto(true));
  }, []);

  /* ao entrar: junta aparelho e conta. Ao sair: limpa o aparelho, para a próxima pessoa não ver o progresso de outra. */
  const [ultimoUsuario, setUltimoUsuario] = useState<string | null>(null);
  useEffect(() => {
    if (!pronto) return;
    if (!usuario) {
      if (ultimoUsuario) {
        setEstado(VAZIO);
        AsyncStorage.removeItem(CHAVE).catch(() => {});
      }
      setUltimoUsuario(null);
      setGuardado('aparelho');
      return;
    }
    if (usuario === ultimoUsuario) return;
    setUltimoUsuario(usuario);
    setGuardado('sincronizando');
    let vivo = true;
    sincronizar(estadoRef.current, usuario)
      .then(novo => {
        if (!vivo) return;
        setEstado(novo);
        AsyncStorage.setItem(CHAVE, JSON.stringify(novo)).catch(() => {});
        setGuardado('nuvem');
      })
      .catch(() => vivo && setGuardado('erro'));
    return () => {
      vivo = false;
    };
  }, [usuario, pronto]); // eslint-disable-line react-hooks/exhaustive-deps

  const estadoRef = useRef(estado);
  estadoRef.current = estado;

  /* grava na conta sem travar a tela; se falhar, avisa no perfil e sobe na próxima entrada */
  const naConta = useCallback(
    (f: () => PromiseLike<{ error: unknown }>) => {
      if (!usuario) return;
      Promise.resolve(f()).then(r => setGuardado(r.error ? 'erro' : 'nuvem'), () => setGuardado('erro'));
    },
    [usuario],
  );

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
      guardado,
      setNome: nome => {
        mudar(e => ({ ...e, nome }));
        naConta(() => supabase.from('perfis').update({ nome }).eq('id', usuario!));
      },
      registrarTentativa: (c, nota, servidor) => {
        const t: Tentativa = servidor ? { quando: servidor.quando, nota, naConta: true } : { quando: Date.now(), nota };
        mudar(e => ({ ...e, tentativas: { ...e.tentativas, [c]: [...(e.tentativas[c] ?? []), t] } }));
      },
      marcarCurso: id => {
        mudar(e => (e.cursosVistos.includes(id) ? e : { ...e, cursosVistos: [...e.cursosVistos, id] }));
        naConta(() => supabase.from('cursos_feitos').upsert({ usuario: usuario!, curso_id: id }, { ignoreDuplicates: true }));
      },
      candidatar: id => {
        mudar(e => (e.candidaturas.some(c => c.vaga === id) ? e : { ...e, candidaturas: [...e.candidaturas, { vaga: id, quando: Date.now() }] }));
        naConta(() => supabase.from('candidaturas').upsert({ usuario: usuario!, vaga_id: id }, { ignoreDuplicates: true }));
      },
      marcarVista: id => mudar(e => (e.vistas.includes(id) ? e : { ...e, vistas: [...e.vistas, id] })),
      podeCandidatar,
      apagarTudo: () => mudar(() => VAZIO),
    };
  }, [estado, pronto, guardado, mudar, naConta, usuario]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useProgresso() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useProgresso fora do ProgressoProvider');
  return c;
}
