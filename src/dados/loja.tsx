/* Os dados da pessoa: áreas, planos, o que já fez e a conversa. Ficam no aparelho (funciona sem internet e sem conta) e,
   com login, sobem para o banco (tabelas areas, planos, feitos e registros, RLS: cada pessoa só vê o que é dela). A conversa fica só no aparelho.
   registros: quanto a pessoa anotou num dia de um hábito que se mede (500 ml de 2000); ao chegar no alvo, o dia vira feito. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { evento, enviarFunil } from '../lib/funil';
import { aPartir, espera, filaVazia, guardarFila, guardarMarca, lerFila, lerMarca, maiorHora, naoRepete, tamanho, type Fila, type Tabela } from './fila';
import { useConta } from './conta';
import { diaDaSemana, entre, hoje, novoId, somarDias } from './datas';
import { configurado, supabase } from './supabase';
import { limpar, medidaDe } from './medidas';
import { lancar, limparJuntar } from './juntar';
import { chegar, datasNoComeco, empurrarEtapas, etapasDe, fimDoPlano, semanasDe, valeNoDia } from './etapas';
import type { CorArea } from '../tema/useCores';
import type { Area, Conversa, Etapa, Habito, Juntar, Medida, Mensagem, Plano, PropostaIA, Status, Tarefa } from './tipos';
import { aoApagar, comConversas, conversaDe, nomeCurto, versaoNova } from '../assistente/conversas';
import { marcarTirados } from '../importar/guardarTirados';
import { gravarExtra } from '../blocos/habitos/guardar';
import { treinoDaIA } from '../blocos/habitos/treino';

const CHAVE = 'nivo-dados-v1';
/* conversa = todas as mensagens com o Nivo, em ordem; conversas = a lista das conversas (threads), cada mensagem diz a sua */
type Dados = { areas: Area[]; planos: Plano[]; feitos: Record<string, number>; registros: Record<string, number>; conversa: Mensagem[]; conversas: Conversa[] };
const VAZIO: Dados = { areas: [], planos: [], feitos: {}, registros: {}, conversa: [], conversas: [] };

/* os feitos e os registros de um plano: hábito = h:dia:plano:hábito, tarefa = t:plano:tarefa */
export const doPlano = (id: string) => (k: string) => {
  const x = k.split(':');
  return (x[0] === 'h' && x[2] === id) || (x[0] === 't' && x[1] === id);
};
/* o que o Desfazer precisa para trazer de volta um plano apagado, com o que foi marcado nele */
export type PlanoApagado = { plano: Plano; feitos: Record<string, number>; registros: Record<string, number> };
/* e uma conversa apagada, com os planos propostos nela */
/* um hábito ou uma tarefa tirada do plano pela página dela, com o lugar na lista e o que foi marcado, para o Desfazer */
export type ItemTirado = { plano: string; habito?: Habito; tarefa?: Tarefa; pos: number; feitos: Record<string, number>; registros: Record<string, number> };
export type ConversaApagada = { conversa: Conversa | undefined; mensagens: Mensagem[]; propostas: Plano[] };

/* Quem já usava antes das áreas (até 26/12/2026): os planos guardados vão para uma área "Meus planos", para nada sumir. */
function comAreas(d: Dados): Dados {
  const soltos = d.planos.filter(p => p.id !== AVULSOS && p.status !== 'proposta' && !p.area);
  if (!soltos.length || d.areas.length) return d;
  const area: Area = { id: novoId(), nome: 'Meus objetivos', cor: 'a1', criada: Date.now(), atualizado: Date.now() };
  return { ...d, areas: [area], planos: d.planos.map(p => (soltos.includes(p) ? { ...p, area: area.id, atualizado: Date.now() } : p)) };
}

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
  /* a primeira leitura da conta já terminou (no aparelho novo, o que é da pessoa ainda pode estar chegando) */
  lida: boolean;
  criarArea: (nome: string, cor: CorArea) => Area;
  mudarArea: (id: string, patch: Partial<Pick<Area, 'nome' | 'cor' | 'notas'>>) => void;
  /* apaga a área e tira os planos dela (eles ficam em "Sem área"); devolve o que precisa para o Desfazer */
  apagarArea: (id: string) => { area: Area; planos: string[] } | undefined;
  restaurarArea: (a: { area: Area; planos: string[] }) => void;
  proposta: (p: PropostaIA, area?: string, areaSugerida?: string) => Plano;
  /* começa o plano, na área escolhida */
  aceitar: (id: string, area?: string) => void;
  moverPlano: (id: string, area: string) => void;
  /* as outras áreas que o objetivo também ajuda (Plano.ajuda); devolve as de antes, para o Desfazer */
  ajudaDoPlano: (id: string, areas: string[]) => string[];
  mudarStatus: (id: string, s: Status) => void;
  /* o plano montado à mão (o grátis, sem o Nivo; Marcel 26/12/2026): nasce já valendo, na área escolhida */
  criarPlano: (p: PlanoManual) => Plano;
  /* muda o que a pessoa editou num plano que já existe (nome, objetivo, área, semanas, hábitos, tarefas) */
  editarPlano: (id: string, p: PlanoManual) => void;
  apagar: (id: string) => Plano | undefined;
  /* apagar pela página do plano: some o plano e o que foi marcado nele (feitos e registros); devolve tudo para o Desfazer */
  apagarPlano: (id: string) => PlanoApagado | undefined;
  restaurarPlano: (a: PlanoApagado) => void;
  /* "Mudar com o Nivo": a versão nova que saiu da conversa do plano entra no lugar dele (mesmo id e área). Os hábitos e as
     tarefas de mesmo nome ficam com o que já foi marcado; o plano recomeça hoje. Devolve o plano de antes, para o Desfazer. */
  trocarPlano: (id: string, propostaId: string) => Plano | undefined;
  restaurar: (p: Plano) => void;
  alternar: (chave: string) => void;
  /* marcar na linha: tarefa e hábito sem medida alternam; com medida, completa o alvo (ou zera, se já estava feito) */
  marcar: (i: ItemDoDia) => void;
  /* soma no dia de um hábito que se mede (+250 ml) ou põe o valor certo; devolve o valor de antes, para o Desfazer */
  somar: (chave: string, delta: number, m: Medida) => number;
  definirValor: (chave: string, valor: number, m: Medida) => void;
  mudarHabito: (planoId: string, habitoId: string, patch: Partial<Habito>) => void;
  /* tira hábitos de um plano junto com os feitos e os registros deles (desligar os dados de saúde, frente 09) */
  tirarHabitos: (planoId: string, ids: string[]) => void;
  /* apagar pela página do hábito ou da tarefa (Marcel, 28/12/2026: direto no item, não só no Editar do plano) */
  tirarDoPlano: (planoId: string, o: { habito?: string; tarefa?: string }) => ItemTirado | undefined;
  devolverAoPlano: (x: ItemTirado) => void;
  /* põe a mensagem na conversa dela (m.conversa); a primeira mensagem cria a conversa na lista, com o nome do começo da frase */
  falar: (m: Mensagem & { conversa: string }, nova?: Pick<Conversa, 'area' | 'plano'>) => void;
  /* a conversa passa a cuidar deste plano (o plano começou nela); a que já cuida de um fica com ele */
  ligarPlano: (conversa: string, plano: string) => void;
  /* apaga uma conversa: somem as mensagens e os planos propostos que não foram começados; o resto fica */
  apagarConversa: (id: string) => ConversaApagada;
  restaurarConversa: (c: ConversaApagada) => void;
  /* apaga todas as conversas (e as propostas não começadas) */
  limparConversa: () => void;
  /* marca na mensagem do Nivo que a coisa da prévia já foi criada (ou não, no Desfazer) */
  marcarCriado: (mensagem: string, i: number, criado: boolean) => void;
  doDia: (dia?: string) => ItemDoDia[];
  /* o que ficou para trás: não entra sozinho no dia seguinte (não amontoa); a pessoa traz para hoje ou pede para reorganizar */
  atrasadas: (dia?: string) => Extract<ItemDoDia, { tipo: 'tarefa' }>[];
  paraODia: (planoId: string, tarefaId: string, dia: string) => void;
  avulsa: (nome: string) => void;
  /* frente 05, "Você ficou N dias fora": empurra o começo (as tarefas e a chegada andam junto) e marca o dia em que a pessoa escolheu */
  refazer: (id: string, empurrar: number) => void;
  /* frente 05, plano em etapas: "Cheguei" numa etapa (as próximas andam para a seguinte começar amanhã); devolve o plano de antes, para o Desfazer */
  chegarEtapa: (id: string, etapa: string) => Plano | undefined;
  /* objetivo de dinheiro: "Guardei" (valor positivo, centavos) ou "Tirei" (negativo); devolve o plano de antes, para o Desfazer */
  juntarNoPlano: (id: string, valor: number) => Plano | undefined;
  /* põe numa etapa os hábitos e as tarefas que o Nivo montou para ela (a proposta some; o plano e o que já foi feito ficam) */
  juntarNaEtapa: (id: string, etapa: string, propostaId: string) => void;
  /* frente 07, "Trazer do Homya": junta áreas, planos, feitos e registros que vieram do Homya (src/importar/mapear.ts). O id é o do
     Homya: trazer de novo não duplica. O que a pessoa já tem ganha (hábito mexido aqui, feito e registro já anotados). */
  trazer: (t: { areas: Area[]; planos: Plano[]; feitos: Record<string, number>; registros: Record<string, number> }) => void;
};

/* o que a pessoa preenche ao montar ou editar um plano à mão */
/* listas e compromissos: só ao criar (nascem na frente 03 pelo criarDoPlano, como os do plano do Nivo) */
export type PlanoManual = Pick<Plano, 'nome' | 'objetivo' | 'semanas' | 'habitos' | 'tarefas'> & { area?: string; etapas?: Etapa[]; juntar?: Pick<Juntar, 'alvo' | 'ate'> | null; listas?: Plano['listas']; compromissos?: Plano['compromissos'] };
function limparManual(m: PlanoManual) {
  const semanas = Math.max(1, Math.min(52, Math.round(m.semanas || 4)));
  return {
    nome: m.nome.trim().slice(0, 80) || 'Meu objetivo',
    objetivo: m.objetivo.trim().slice(0, 200),
    semanas,
    area: m.area,
    habitos: m.habitos
      .filter(h => h.nome.trim())
      .map(h => ({ ...h, id: h.id || novoId(), nome: h.nome.trim().slice(0, 80), dias: [...new Set(h.dias.filter(x => x >= 0 && x <= 6))].sort() })),
    tarefas: m.tarefas
      .filter(t => t.nome.trim())
      .map(t => ({ ...t, id: t.id || novoId(), nome: t.nome.trim().slice(0, 80), dia: Math.max(0, Math.min(semanas * 7 - 1, Math.round(t.dia))) })),
  };
}
/* o objetivo de dinheiro feito à mão: undefined = não mexe; null = tirou o valor; o que já foi guardado fica */
function juntarManual(m: PlanoManual, antes?: Juntar): Partial<Plano> {
  if (m.juntar === undefined) return {};
  const j = m.juntar ? limparJuntar(m.juntar.alvo, m.juntar.ate, antes?.lancamentos) : undefined;
  return { juntar: j };
}
/* com etapas (feitas à mão ou mudadas em Editar): as semanas do plano saem das datas delas, e a tarefa pode ir até o fim da última */
function comEtapas(base: ReturnType<typeof limparManual>, inicio: string, etapas: Etapa[] | undefined, m: PlanoManual): Partial<Plano> {
  if (!etapas) return base;
  const es = etapasDe({
    inicio,
    etapas: etapas
      .filter(e => e.nome.trim())
      .slice(0, 8)
      .map(e => ({ ...e, id: e.id || novoId(), nome: e.nome.trim().slice(0, 60), cheguei: (e.cheguei ?? '').trim().slice(0, 140) })),
  });
  if (!es.length) return { ...base, etapas: [] };
  const semanas = Math.min(104, semanasDe(inicio, es));
  const ids = new Set(es.map(e => e.id));
  const daEtapa = <T extends { etapa?: string }>(x: T) => (x.etapa && !ids.has(x.etapa) ? { ...x, etapa: undefined } : x);
  return {
    ...base,
    semanas,
    etapas: es.map(e => ({ ...e, semanas: Math.max(1, Math.ceil((entre(e.inicio, e.fim) + 1) / 7)) })),
    habitos: base.habitos.map(daEtapa),
    tarefas: m.tarefas
      .filter(t => t.nome.trim())
      .map(t => daEtapa({ ...t, id: t.id || novoId(), nome: t.nome.trim().slice(0, 80), dia: Math.max(0, Math.min(semanas * 7 - 1, Math.round(t.dia))) })),
  };
}

const Ctx = createContext<Api | null>(null);

export function LojaProvider({ children }: { children: ReactNode }) {
  const { usuario, geracao } = useConta();
  const [d, setD] = useState<Dados>(VAZIO);
  const [pronto, setPronto] = useState(false);
  /* a primeira leitura da conta terminou (ou não precisa): no aparelho novo, o Hoje espera por ela antes de abrir o começo */
  const [lida, setLida] = useState(!configurado);
  /* a fila de gravações (src/dados/fila.ts): o que mudou e ainda não subiu; guardada no aparelho junto com os dados */
  const subir = useRef<Fila>(filaVazia());
  const enviando = useRef(false);
  const tentativa = useRef(0);
  const [cutucar, setCutucar] = useState(0);
  const [lerDeNovo, setLerDeNovo] = useState(0);

  useEffect(() => {
    let vivo = true;
    /* outra conta entrou neste aparelho (src/conta/dono.ts): começa do vazio e lê de novo */
    if (geracao) {
      setPronto(false);
      setD(VAZIO);
      setLida(false);
      subir.current = filaVazia();
      ultimaLeitura.current = 0;
    }
    Promise.all([AsyncStorage.getItem(CHAVE), lerFila()]).then(([t, fila]) => {
      if (!vivo) return;
      subir.current = fila;
      if (t) {
        const bruto: Dados = { ...VAZIO, ...JSON.parse(t) };
        const comArea = comAreas(bruto);
        /* quem tinha planos antes das áreas: a área nova e os planos que entraram nela sobem. Só quando a área acabou de ser criada:
           antes, toda abertura do app subia de novo todas as áreas e todos os planos (um pedido por linha, teste de 27/12/2026) */
        if (comArea !== bruto) {
          comArea.areas.forEach(a => fila.areas.add(a.id));
          comArea.planos.forEach(p => p.area && fila.planos.add(p.id));
        }
        const lido = comConversas(comArea);
        setD(lido);
      }
      setPronto(true);
    });
    return () => {
      vivo = false;
    };
  }, [geracao]);
  useEffect(() => {
    if (!pronto) return;
    AsyncStorage.setItem(CHAVE, JSON.stringify(d));
    guardarFila(subir.current);
  }, [d, pronto]);

  /* a internet voltou ou o app voltou para a frente: tenta subir a fila e relê o que mudou (só o que mudou: leitura por partes) */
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

  /* Junta o que está no banco com o que está no aparelho (o mais recente ganha). A primeira leitura da conta é completa e sobe o que só
     existe no aparelho; as seguintes pedem só o que mudou desde a última (fila.ts, aPartir). Relê ao voltar para o app, no máximo a cada 5 min. */
  const ultimaLeitura = useRef(0);
  useEffect(() => {
    if (!configurado || !usuario || !pronto) return;
    if (lerDeNovo && Date.now() - ultimaLeitura.current < 5 * 60_000) return;
    ultimaLeitura.current = Date.now();
    (async () => {
      const marca = await lerMarca(usuario);
      const completa = !marca.desde.planos;
      if (!completa) setLida(true);
      const desde = (t: Tabela) => aPartir(marca.desde[t]);
      const pedir = <Q extends { gt: (c: string, v: string) => Q }>(q: Q, t: Tabela, coluna: string) => (desde(t) ? q.gt(coluna, desde(t)!) : q);
      const [p, f, rg, ar] = await Promise.all([
        pedir(supabase.from('planos').select('id, documento, atualizado_em'), 'planos', 'atualizado_em'),
        pedir(supabase.from('feitos').select('chave, feito_em'), 'feitos', 'feito_em'),
        pedir(supabase.from('registros').select('chave, valor, atualizado_em'), 'registros', 'atualizado_em'),
        pedir(supabase.from('areas').select('id, nome, cor, notas, criada_em, atualizado_em'), 'areas', 'atualizado_em'),
      ]);
      setLida(true); // deu certo ou não (sem internet), o Hoje não espera mais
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
        if (completa) {
          const remotos = new Set(p.data.map(r => r.id));
          atual.planos.forEach(x => x.status !== 'proposta' && !remotos.has(x.id) && subir.current.planos.add(x.id));
          const remotosF = new Set(f.data.map(r => r.chave));
          Object.keys(atual.feitos).forEach(k => !remotosF.has(k) && subir.current.feitos.add(k));
        }
        /* registros: o banco ganha (a soma de dois aparelhos fica com o último que gravou), menos o que ainda está na fila deste aparelho */
        const registros = { ...atual.registros };
        if (!rg.error) {
          for (const r of rg.data) if (!subir.current.registros.has(r.chave)) registros[r.chave] = Number(r.valor);
          if (completa) {
            const remotosR = new Set(rg.data.map(r => r.chave));
            Object.keys(atual.registros).forEach(k => !remotosR.has(k) && subir.current.registros.add(k));
          }
        }
        /* áreas: o mais recente ganha */
        let areas = atual.areas;
        if (!ar.error) {
          const porArea = new Map(atual.areas.map(x => [x.id, x]));
          for (const r of ar.data) {
            const doc: Area = { id: r.id, nome: r.nome, cor: r.cor as CorArea, criada: Date.parse(r.criada_em), atualizado: Date.parse(r.atualizado_em), ...(Array.isArray(r.notas) && r.notas.length ? { notas: r.notas as Area['notas'] } : {}) };
            const local = porArea.get(r.id);
            if (!local || local.atualizado < doc.atualizado) porArea.set(r.id, doc);
          }
          if (completa) {
            const remotosA = new Set(ar.data.map(r => r.id));
            atual.areas.forEach(x => !remotosA.has(x.id) && subir.current.areas.add(x.id));
          }
          areas = [...porArea.values()].sort((a, b) => a.criada - b.criada);
        }
        return comAreas({ ...atual, areas, planos: [...porId.values()], feitos, registros });
      });
      guardarMarca({
        usuario,
        desde: {
          planos: maiorHora(p.data.map(r => r.atualizado_em), marca.desde.planos ?? new Date(0).toISOString()),
          feitos: maiorHora(f.data.map(r => r.feito_em), marca.desde.feitos),
          registros: rg.error ? marca.desde.registros : maiorHora(rg.data.map(r => r.atualizado_em), marca.desde.registros),
          areas: ar.error ? marca.desde.areas : maiorHora(ar.data.map(r => r.atualizado_em), marca.desde.areas),
        },
      });
      setCutucar(n => n + 1);
      enviarFunil(usuario);
    })();
  }, [usuario, pronto, lerDeNovo]);

  /* Sobe a fila (proposta não sobe: só o plano aceito). Um envio por vez; o que falha volta para a fila e tenta de novo com espera crescente.
     dRef: o envio lê os dados de agora, não os da hora em que começou. */
  const dRef = useRef(d);
  dRef.current = d;
  useEffect(() => {
    if (!configurado || !usuario || !pronto || enviando.current || !tamanho(subir.current)) return;
    const fila = subir.current;
    subir.current = filaVazia();
    enviando.current = true;
    (async () => {
      let falhou = false;
      const devolver = (t: Tabela, id: string, codigo?: string) => {
        if (naoRepete(codigo)) return;
        subir.current[t].add(id);
        falhou = true;
      };
      for (const id of fila.areas) {
        const a = dRef.current.areas.find(x => x.id === id);
        const r = a
          ? await supabase.from('areas').upsert({ id, owner_id: usuario, nome: a.nome, cor: a.cor, notas: a.notas ?? [], criada_em: new Date(a.criada).toISOString(), atualizado_em: new Date(a.atualizado).toISOString() }, { onConflict: 'owner_id,id' })
          : await supabase.from('areas').delete().eq('id', id);
        if (r.error) devolver('areas', id, r.error.code);
      }
      for (const id of fila.planos) {
        const pl = dRef.current.planos.find(x => x.id === id);
        if (pl?.status === 'proposta') continue;
        const r = pl
          ? await supabase.from('planos').upsert({ id, owner_id: usuario, nome: pl.nome, status: pl.status, documento: pl, atualizado_em: new Date(pl.atualizado).toISOString() }, { onConflict: 'owner_id,id' })
          : await supabase.from('planos').delete().eq('id', id);
        if (r.error) devolver('planos', id, r.error.code);
      }
      for (const k of fila.feitos) {
        const fd = dRef.current.feitos;
        const r =
          k in fd
            ? await supabase.from('feitos').upsert({ owner_id: usuario, chave: k, feito_em: new Date(fd[k]).toISOString() }, { onConflict: 'owner_id,chave' })
            : await supabase.from('feitos').delete().eq('chave', k);
        if (r.error) devolver('feitos', k, r.error.code);
      }
      for (const k of fila.registros) {
        const rd = dRef.current.registros;
        const r =
          k in rd
            ? await supabase.from('registros').upsert({ owner_id: usuario, chave: k, valor: rd[k], atualizado_em: new Date().toISOString() }, { onConflict: 'owner_id,chave' })
            : await supabase.from('registros').delete().eq('chave', k);
        if (r.error) devolver('registros', k, r.error.code);
      }
      enviando.current = false;
      guardarFila(subir.current);
      if (falhou) {
        tentativa.current += 1;
        setTimeout(() => setCutucar(n => n + 1), espera(tentativa.current));
      } else {
        tentativa.current = 0;
        enviarFunil(usuario);
        /* o que entrou na fila durante o envio sobe agora */
        if (tamanho(subir.current)) setCutucar(n => n + 1);
      }
    })();
  }, [d, usuario, pronto, cutucar]);

  const api = useMemo<Api>(() => {
    /* o hábito e a tarefa que saem do plano (por qualquer caminho) ficam lembrados, para um Trazer do Homya não trazer de volta */
    const mudarPlano = (id: string, f: (p: Plano) => Plano) => {
      subir.current.planos.add(id);
      const antes = d.planos.find(p => p.id === id);
      if (antes) {
        const depois = f(antes);
        const ids = (p: Plano) => [...p.habitos.map(h => h.id), ...p.tarefas.map(t => t.id)];
        const novo = ids(depois), velho = ids(antes);
        marcarTirados(velho.filter(x => !novo.includes(x)), novo.filter(x => !velho.includes(x)));
      }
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
    const mudarAreaDe = (id: string, f: (a: Area) => Area) => {
      subir.current.areas.add(id);
      setD(a => ({ ...a, areas: a.areas.map(x => (x.id === id ? { ...f(x), atualizado: Date.now() } : x)) }));
    };
    return {
      ...d,
      pronto,
      lida,
      criarArea: (nome, cor) => {
        const a: Area = { id: novoId(), nome: nome.trim().slice(0, 40) || 'Nova área', cor, criada: Date.now(), atualizado: Date.now() };
        subir.current.areas.add(a.id);
        evento('criou_area');
        setD(x => ({ ...x, areas: [...x.areas, a] }));
        return a;
      },
      mudarArea: (id, patch) => mudarAreaDe(id, a => ({ ...a, ...patch, nome: (patch.nome ?? a.nome).trim().slice(0, 40) || a.nome })),
      apagarArea: id => {
        const area = d.areas.find(x => x.id === id);
        if (!area) return undefined;
        const planos = d.planos.filter(p => p.area === id).map(p => p.id);
        marcarTirados([id]);
        subir.current.areas.add(id);
        planos.forEach(p => subir.current.planos.add(p));
        setD(a => ({
          ...a,
          areas: a.areas.filter(x => x.id !== id),
          planos: a.planos.map(p => (p.area === id ? { ...p, area: undefined, atualizado: Date.now() } : p)),
        }));
        return { area, planos };
      },
      restaurarArea: ({ area, planos }) => {
        marcarTirados([], [area.id]);
        subir.current.areas.add(area.id);
        planos.forEach(p => subir.current.planos.add(p));
        setD(a => ({
          ...a,
          areas: [...a.areas.filter(x => x.id !== area.id), { ...area, atualizado: Date.now() }].sort((x, y) => x.criada - y.criada),
          planos: a.planos.map(p => (planos.includes(p.id) ? { ...p, area: area.id, atualizado: Date.now() } : p)),
        }));
      },
      moverPlano: (id, area) => mudarPlano(id, p => ({ ...p, area })),
      ajudaDoPlano: (id, areas) => {
        const antes = d.planos.find(p => p.id === id)?.ajuda ?? [];
        mudarPlano(id, p => ({ ...p, ajuda: [...new Set(areas.filter(a => a !== p.area))].slice(0, 4) }));
        return antes;
      },
      refazer: (id, empurrar) =>
        mudarPlano(id, p => ({ ...empurrarEtapas(p, Math.max(0, empurrar)), inicio: somarDias(p.inicio, Math.max(0, empurrar)), revisto: hoje() })),
      chegarEtapa: (id, etapa) => {
        const antes = d.planos.find(x => x.id === id);
        if (!antes) return undefined;
        mudarPlano(id, p => chegar(p, etapa, hoje()));
        return antes;
      },
      juntarNaEtapa: (id, etapa, propostaId) => {
        const prop = d.planos.find(x => x.id === propostaId);
        if (!prop) return;
        subir.current.planos.add(propostaId);
        setD(a => ({
          ...a,
          planos: a.planos
            .filter(x => x.id !== propostaId)
            .map(p => {
              if (p.id !== id) return p;
              /* as tarefas da proposta contam a partir de hoje; no plano, a partir do começo dele */
              const desde = Math.max(0, entre(p.inicio, hoje()));
              return {
                ...p,
                habitos: [...p.habitos, ...prop.habitos.map(h => ({ ...h, id: novoId(), etapa }))],
                tarefas: [...p.tarefas, ...prop.tarefas.map(t => ({ ...t, id: novoId(), dia: desde + t.dia, etapa }))],
                atualizado: Date.now(),
              };
            }),
        }));
        subir.current.planos.add(id);
      },
      proposta: (ia, area, areaSugerida) => {
        /* as etapas ganham id já na proposta; o hábito e a tarefa que a IA diz serem da etapa N ficam ligados a ela */
        const extras = extrasDoPlano(ia);
        const daEtapa = (n: unknown) => {
          const e = Number.isInteger(n) ? extras.etapas?.[(n as number) - 1] : undefined;
          return e?.id ? { etapa: e.id } : {};
        };
        const ids = ia.habitos.map(() => novoId());
        const p: Plano = {
          id: novoId(),
          nome: ia.nome,
          objetivo: ia.objetivo,
          semanas: Math.max(1, Math.min(52, Math.round(ia.semanas || 4))),
          inicio: hoje(),
          status: 'proposta',
          habitos: ia.habitos.map(({ etapa: _e, jeito, desde, treino: _t, ...h }, i) => ({
            ...h,
            id: ids[i],
            dias: h.dias.filter(x => x >= 0 && x <= 6),
            medida: jeito || h.medida === null ? null : (limpar(h.medida) ?? medidaDe({ ...h, id: '', medida: undefined })),
            ...(jeito === 'parar' ? { tipo: 'quit' as const } : jeito === 'peso' ? { tipo: 'numero' as const } : jeito === 'treino' ? { tipo: 'gym' as const } : {}),
            ...(jeito === 'parar' && typeof desde === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(desde) && desde <= hoje() ? { desde } : {}),
            ...daEtapa(_e),
          })),
          tarefas: ia.tarefas.map(({ etapa: _e, ...t }) => ({ ...t, id: novoId(), dia: Math.max(0, Math.round(t.dia)), ...daEtapa(_e) })),
          rotina: ia.rotina,
          dicas: ia.dicas,
          ...extras,
          area,
          ...(areaSugerida && !area ? { areaSugerida } : {}),
          atualizado: Date.now(),
        };
        evento('plano_proposto');
        /* o treino que a IA montou: as fichas vão para os extras do hábito já na proposta (o cartão mostra; some com a proposta) */
        ia.habitos.forEach((h, i) => {
          const t = h.jeito === 'treino' ? treinoDaIA(h.treino, novoId) : null;
          if (t) gravarExtra(`${p.id}:${ids[i]}`, () => ({ tipo: 'gym', treino: JSON.stringify(t) }));
        });
        setD(a => ({ ...a, planos: [...a.planos, p] }));
        return p;
      },
      aceitar: (id, area) => (
        evento('plano_comecado'), mudarPlano(id, p => ({ ...datasNoComeco(p, hoje()), status: 'ativo', inicio: hoje(), area: area ?? p.area, areaSugerida: undefined }))
      ),
      mudarStatus: (id, s) => mudarPlano(id, p => ({ ...p, status: s })),
      criarPlano: m => {
        const p: Plano = { id: novoId(), status: 'ativo', inicio: hoje(), rotina: [], dicas: [], ...limparManual(m), ...comEtapas(limparManual(m), hoje(), m.etapas, m), ...juntarManual(m), ...(m.listas?.length ? { listas: m.listas } : {}), ...(m.compromissos?.length ? { compromissos: m.compromissos } : {}), atualizado: Date.now() };
        evento('plano_comecado');
        subir.current.planos.add(p.id);
        setD(a => ({ ...a, planos: [...a.planos, p] }));
        return p;
      },
      editarPlano: (id, m) => mudarPlano(id, p => ({ ...p, ...comEtapas(limparManual(m), p.inicio, m.etapas, m), ...juntarManual(m, p.juntar) })),
      juntarNoPlano: (id, valor) => {
        const antes = d.planos.find(x => x.id === id);
        if (!antes?.juntar) return undefined;
        mudarPlano(id, p => (p.juntar ? { ...p, juntar: lancar(p.juntar, hoje(), valor) } : p));
        return antes;
      },
      apagar: id => {
        const p = d.planos.find(x => x.id === id);
        marcarTirados([id]);
        subir.current.planos.add(id);
        setD(a => ({ ...a, planos: a.planos.filter(x => x.id !== id) }));
        return p;
      },
      restaurar: p => {
        marcarTirados([], [p.id]);
        subir.current.planos.add(p.id);
        setD(a => ({ ...a, planos: [...a.planos.filter(x => x.id !== p.id), { ...p, atualizado: Date.now() }] }));
      },
      apagarPlano: id => {
        const plano = d.planos.find(x => x.id === id);
        if (!plano) return undefined;
        const daqui = doPlano(id);
        const feitos = Object.fromEntries(Object.entries(d.feitos).filter(([k]) => daqui(k)));
        const registros = Object.fromEntries(Object.entries(d.registros).filter(([k]) => daqui(k)));
        marcarTirados([id]);
        subir.current.planos.add(id);
        Object.keys(feitos).forEach(k => subir.current.feitos.add(k));
        Object.keys(registros).forEach(k => subir.current.registros.add(k));
        setD(a => {
          const f = { ...a.feitos };
          const r = { ...a.registros };
          for (const k of Object.keys(f)) if (daqui(k)) delete f[k];
          for (const k of Object.keys(r)) if (daqui(k)) delete r[k];
          return { ...a, planos: a.planos.filter(x => x.id !== id), feitos: f, registros: r };
        });
        return { plano, feitos, registros };
      },
      restaurarPlano: ({ plano, feitos, registros }) => {
        marcarTirados([], [plano.id]);
        subir.current.planos.add(plano.id);
        Object.keys(feitos).forEach(k => subir.current.feitos.add(k));
        Object.keys(registros).forEach(k => subir.current.registros.add(k));
        setD(a => ({
          ...a,
          planos: [...a.planos.filter(x => x.id !== plano.id), { ...plano, atualizado: Date.now() }],
          feitos: { ...a.feitos, ...feitos },
          registros: { ...a.registros, ...registros },
        }));
      },
      trocarPlano: (id, propostaId) => {
        const velho = d.planos.find(x => x.id === id);
        const novo = d.planos.find(x => x.id === propostaId);
        if (!velho || !novo || novo.status !== 'proposta') return undefined;
        const p = versaoNova(velho, novo, hoje());
        subir.current.planos.add(id);
        setD(a => ({ ...a, planos: a.planos.filter(x => x.id !== propostaId).map(x => (x.id === id ? { ...p, atualizado: Date.now() } : x)) }));
        return velho;
      },
      alternar: chave => {
        if (!(chave in d.feitos)) evento('marcou_passo');
        subir.current.feitos.add(chave);
        setD(a => {
          const feitos = { ...a.feitos };
          if (chave in feitos) delete feitos[chave];
          else feitos[chave] = Date.now();
          return { ...a, feitos };
        });
      },
      marcar: i => {
        if (!i.feito) evento('marcou_passo');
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
        if (delta > 0) evento('marcou_passo');
        porValor(chave, antes + delta, m);
        return antes;
      },
      definirValor: (chave, v, m) => porValor(chave, v, m),
      mudarHabito: (planoId, habitoId, patch) => mudarPlano(planoId, p => ({ ...p, habitos: p.habitos.map(h => (h.id === habitoId ? { ...h, ...patch } : h)) })),
      tirarHabitos: (planoId, ids) => {
        if (!ids.length) return;
        const daqui = (k: string) => { const [, , p, h] = k.split(':'); return k.startsWith('h:') && p === planoId && ids.includes(h); };
        mudarPlano(planoId, p => ({ ...p, habitos: p.habitos.filter(h => !ids.includes(h.id)) }));
        setD(a => {
          const feitos = { ...a.feitos };
          const registros = { ...a.registros };
          for (const k of Object.keys(feitos)) if (daqui(k)) { delete feitos[k]; subir.current.feitos.add(k); }
          for (const k of Object.keys(registros)) if (daqui(k)) { delete registros[k]; subir.current.registros.add(k); }
          return { ...a, feitos, registros };
        });
      },
      tirarDoPlano: (planoId, o) => {
        const p = d.planos.find(x => x.id === planoId);
        const pos = !p ? -1 : o.habito ? p.habitos.findIndex(h => h.id === o.habito) : p.tarefas.findIndex(t => t.id === o.tarefa);
        if (!p || pos < 0) return undefined;
        const alvo = (o.habito ?? o.tarefa)!;
        /* hábito: h:dia:plano:hábito (um por dia); tarefa: t:plano:tarefa */
        const daqui = (k: string) => (o.habito ? k.startsWith('h:') && k.endsWith(`:${planoId}:${alvo}`) : k === chaveTarefa(planoId, alvo));
        const feitos = Object.fromEntries(Object.entries(d.feitos).filter(([k]) => daqui(k)));
        const registros = Object.fromEntries(Object.entries(d.registros).filter(([k]) => daqui(k)));
        mudarPlano(planoId, x => (o.habito ? { ...x, habitos: x.habitos.filter(h => h.id !== alvo) } : { ...x, tarefas: x.tarefas.filter(t => t.id !== alvo) }));
        Object.keys(feitos).forEach(k => subir.current.feitos.add(k));
        Object.keys(registros).forEach(k => subir.current.registros.add(k));
        setD(a => {
          const f = { ...a.feitos };
          const r = { ...a.registros };
          for (const k of Object.keys(feitos)) delete f[k];
          for (const k of Object.keys(registros)) delete r[k];
          return { ...a, feitos: f, registros: r };
        });
        return { plano: planoId, ...(o.habito ? { habito: p.habitos[pos] } : { tarefa: p.tarefas[pos] }), pos, feitos, registros };
      },
      devolverAoPlano: x => {
        const por = <T,>(l: T[], item: T | undefined) => (item ? [...l.slice(0, x.pos), item, ...l.slice(x.pos)] : l);
        mudarPlano(x.plano, p => ({ ...p, habitos: por(p.habitos, x.habito), tarefas: por(p.tarefas, x.tarefa) }));
        Object.keys(x.feitos).forEach(k => subir.current.feitos.add(k));
        Object.keys(x.registros).forEach(k => subir.current.registros.add(k));
        setD(a => ({ ...a, feitos: { ...a.feitos, ...x.feitos }, registros: { ...a.registros, ...x.registros } }));
      },
      falar: (m, nova) => {
        if (m.quem === 'eu') evento('conversou');
        setD(a => {
          const agora = Date.now();
          const tem = a.conversas.some(c => c.id === m.conversa);
          const conversas = tem
            ? a.conversas.map(c => (c.id === m.conversa ? { ...c, atualizada: agora } : c))
            : [...a.conversas, { id: m.conversa, nome: nomeCurto(m.texto), ...(m.area ? { area: m.area } : null), ...(nova?.area ? { area: nova.area } : null), ...(nova?.plano ? { plano: nova.plano } : null), criada: agora, atualizada: agora }];
          /* até 600 mensagens no aparelho: as mais antigas saem primeiro; a conversa que ficou sem nenhuma sai da lista */
          const conversa = [...a.conversa, m].slice(-600);
          const vivas = new Set(conversa.map(conversaDe));
          return { ...a, conversa, conversas: conversas.filter(c => vivas.has(c.id)) };
        });
      },
      ligarPlano: (conversa, plano) => setD(a => ({ ...a, conversas: a.conversas.map(c => (c.id === conversa && !c.plano ? { ...c, plano } : c)) })),
      marcarCriado: (mensagem, i, criado) =>
        setD(a => ({
          ...a,
          conversa: a.conversa.map(m => (m.id === mensagem && m.criar ? { ...m, criar: m.criar.map((c, j) => (j === i ? { ...c, criado } : c)) } : m)),
        })),
      apagarConversa: id => {
        const o = aoApagar(id, d.conversa, d.planos);
        const saem = new Set(o.propostas);
        const apagada: ConversaApagada = { conversa: d.conversas.find(c => c.id === id), mensagens: d.conversa.filter(m => conversaDe(m) === id), propostas: d.planos.filter(p => saem.has(p.id)) };
        setD(a => ({ ...a, conversa: a.conversa.filter(m => conversaDe(m) !== id), conversas: a.conversas.filter(c => c.id !== id), planos: a.planos.filter(p => !saem.has(p.id)) }));
        return apagada;
      },
      restaurarConversa: c =>
        setD(a => ({
          ...a,
          conversa: [...a.conversa, ...c.mensagens],
          conversas: c.conversa ? [...a.conversas.filter(x => x.id !== c.conversa!.id), c.conversa] : a.conversas,
          planos: [...a.planos, ...c.propostas.filter(p => !a.planos.some(x => x.id === p.id))],
        })),
      limparConversa: () => setD(a => ({ ...a, conversa: [], conversas: [], planos: a.planos.filter(p => p.status !== 'proposta') })),
      doDia: (dia = hoje()) => {
        const sem = diaDaSemana(dia);
        const itens: ItemDoDia[] = [];
        for (const p of d.planos) {
          if (p.status !== 'ativo') continue;
          if (dia < p.inicio || dia > fimDoPlano(p)) continue;
          for (const h of p.habitos) {
            if (!h.dias.includes(sem) || !valeNoDia(p, h.etapa, dia)) continue;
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
      trazer: t => {
        t.areas.forEach(x => subir.current.areas.add(x.id));
        t.planos.forEach(x => subir.current.planos.add(x.id));
        setD(a => {
          const areas = [...a.areas, ...t.areas.filter(x => !a.areas.some(y => y.id === x.id))];
          const planos = [...a.planos];
          for (const p of t.planos) {
            const i = planos.findIndex(x => x.id === p.id);
            if (i < 0) planos.push(p);
            else {
              const antes = planos[i];
              const novos = p.habitos.filter(h => !antes.habitos.some(x => x.id === h.id));
              planos[i] = { ...antes, habitos: [...antes.habitos, ...novos], ...(antes.juntar || !p.juntar ? {} : { juntar: p.juntar }), atualizado: Date.now() };
            }
          }
          const feitos = { ...a.feitos };
          for (const [k, v] of Object.entries(t.feitos)) if (!(k in feitos)) (feitos[k] = v), subir.current.feitos.add(k);
          const registros = { ...a.registros };
          for (const [k, v] of Object.entries(t.registros)) if (!(k in registros)) (registros[k] = v), subir.current.registros.add(k);
          return { ...a, areas, planos, feitos, registros };
        });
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
  }, [d, pronto, lida]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLoja() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLoja fora do LojaProvider');
  return c;
}

/* frente 05: etapas, fontes, "De você", listas e anotações da proposta, limpos (a IA pode mandar a mais ou fora do formato) */
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
function extrasDoPlano(ia: PropostaIA): Partial<Plano> {
  const etapas = (ia.etapas ?? [])
    .map(e => ({
      id: novoId(), nome: txt(e?.nome, 60), cheguei: txt(e?.cheguei, 140), semanas: Math.max(1, Math.round(Number(e?.semanas) || 1)),
      ...(Number(e?.juntado_reais) > 0 ? { juntado: Math.round(Number(e.juntado_reais) * 100) } : {}),
    }))
    .filter(e => e.nome)
    .slice(0, 5);
  const fontes = (ia.fontes ?? [])
    .map(f => ({ texto: txt(f?.texto, 160), fonte: txt(f?.fonte, 60), url: /^https:\/\//.test(String(f?.url)) ? String(f.url).slice(0, 300) : '' }))
    .filter(f => f.texto && f.url)
    .slice(0, 4);
  const usou = (ia.usou ?? []).map(u => txt(u, 120)).filter(Boolean).slice(0, 4);
  const listas = (ia.listas ?? [])
    .map(l => ({ nome: txt(l?.nome, 40), itens: (l?.itens ?? []).map(i => txt(i, 80)).filter(Boolean).slice(0, 8) }))
    .filter(l => l.nome && l.itens.length)
    .slice(0, 2);
  const anotacoes = (ia.anotacoes ?? []).map(a => txt(a, 200)).filter(Boolean).slice(0, 2);
  /* objetivo de dinheiro: a IA diz em reais; o mês só vale de agora em diante */
  const juntar = ia.juntar ? limparJuntar(Number(ia.juntar.alvo_reais) * 100, ia.juntar.ate && ia.juntar.ate >= hoje().slice(0, 7) ? ia.juntar.ate : null) : undefined;
  /* compromissos: só data de verdade, de amanhã até 2 anos (data passada não vira compromisso) */
  const ate = somarDias(hoje(), 730);
  const compromissos = (ia.compromissos ?? [])
    .map(c => ({ nome: txt(c?.nome, 80), dia: String(c?.dia ?? ''), hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(c?.hora)) ? String(c.hora) : null }))
    .filter(c => c.nome && /^\d{4}-\d{2}-\d{2}$/.test(c.dia) && !Number.isNaN(Date.parse(`${c.dia}T12:00:00Z`)) && c.dia > hoje() && c.dia <= ate)
    .slice(0, 3);
  return {
    ...(etapas.length ? { etapas } : {}),
    ...(fontes.length ? { fontes } : {}),
    ...(usou.length ? { usou } : {}),
    ...(listas.length ? { listas } : {}),
    ...(anotacoes.length ? { anotacoes } : {}),
    ...(compromissos.length ? { compromissos } : {}),
    ...(juntar ? { juntar } : {}),
  };
}
