/* Criar e marcar por frase com o Nivo (frente 05). O Nivo não grava nessas listas: ele devolve o que marcar e o que criar, e o app
   aplica pelas lojas de sempre (a fila, o aparelho sem internet). Marcar entra na hora, com Desfazer. Criar vira uma prévia na
   conversa, e só é criado quando a pessoa toca em Criar (a IA propõe, a pessoa decide).
   O Nivo recebe o dia como o Hoje mostra: hábitos e tarefas dos planos e as tarefas e etapas da frente 03. Remédio e compromisso não vão. */
import { hoje } from '../dados/datas';
import type { CriarPorFrase, Plano } from '../dados/tipos';
import { useLoja, type ItemDoDia } from '../dados/loja';
import { hojeDa03, useLoja03 } from '../blocos/tarefas/loja03';
import { diaValido, type ItemHoje } from '../blocos/tarefas/comum';
import * as L from '../blocos/listas/regras';
import * as N from '../blocos/notas/regras';
import * as T from '../blocos/tarefas/regras';
import * as A from '../blocos/agenda/regras';
import * as R from '../blocos/remedios/regras';
import { REMEDIOS } from '../blocos/remedios/ligado';
import { repetirValido } from '../blocos/tarefas/repetir';
import { CORES_AREA } from '../tema/useCores';
import { limpar } from '../dados/medidas';
import { novoId } from '../dados/datas';
import { useRotina } from '../blocos/rotina/guardar';
import { PRONTAS, type Turno } from '../blocos/rotina/escala';
import { useExtras } from '../blocos/habitos/guardar';
import { buscarAlimento, deTaco, REFEICOES, type Comido } from '../blocos/habitos/dieta';
import { TACO } from '../blocos/habitos/taco';
import { useAceiteSaude } from '../conta/aceiteSaude';
import { porWidget, tirarWidget, useWidgets, type SemId } from '../blocos/widgets/guardar';
import { MAX_WIDGETS, NOMES as NOMES_WIDGET } from '../blocos/widgets/regras';

/* como o servidor devolve (supabase/functions/nivo-ia/acoes.ts) */
export type Marcou = { chave: string; tipo: string; titulo: string; somar: number | null; desfazer: boolean };
export type Criar = CriarPorFrase;
export type ParaOIvo = { chave: string; tipo: 'habito' | 'tarefa' | 'projeto'; titulo: string; feito: boolean; medida: { unidade: string; alvo: number; valor: number } | null };

const DE03 = 'f03|';
const nomeDe = (i: ItemDoDia) => (i.tipo === 'habito' ? i.habito.nome : i.tarefa.nome);

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/* "hoje", "amanhã", "quinta, 31 dez" e a hora "14h" */
export function quandoCurto(c: Criar, dia = hoje()) {
  const h = c.hora ? ` às ${Number(c.hora.slice(0, 2))}h${c.hora.endsWith(':00') ? '' : c.hora.slice(3)}` : '';
  if (!c.dia) return h.trim() || null;
  const d = new Date(`${c.dia}T12:00:00`);
  const n = Math.round((d.getTime() - new Date(`${dia}T12:00:00`).getTime()) / 864e5);
  const qual = n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `${SEMANA[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}`;
  return qual + h;
}
const TIPO_CURTO: Record<Criar['tipo'], string> = {
  tarefa: 'Tarefa', anotacao: 'Anotação', compra: 'Compra', compromisso: 'Compromisso', lista: 'Lista', projeto: 'Projeto', habito: 'Hábito', area: 'Área nova', mudar_area: 'Novo nome da área', apagar_area: 'Apagar área', mover_objetivo: 'Levar o objetivo para', ligar: 'Também ajuda',
  escala: 'Escala de trabalho', rotina: 'Rotina', comida: 'Dieta', meta_calorias: 'Dieta', remedio: 'Remédio', ciclo: 'Ciclo', widget: 'Widget no Hoje',
};
const DIA_ROTINA = { trabalho: 'util', folga: 'folga', descanso: 'descanso' } as const;
const NOME_DIA = { trabalho: 'dia de trabalho', folga: 'folga', descanso: 'saindo do plantão' } as const;
const lerJson = <X,>(v: unknown, padrao: X): X => { try { return v ? (JSON.parse(String(v)) as X) : padrao; } catch { return padrao; } };
const DIAS_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
/* a linha de cima da prévia: o tipo e o que ajuda a conferir (como mede, quantos itens, a área nova) */
export function tipoCurto(c: Criar) {
  const partes = [TIPO_CURTO[c.tipo] ?? 'Tarefa'];
  if (c.tipo === 'habito') {
    partes.push(c.jeito === 'parar' ? 'dias sem' : c.jeito === 'peso' ? 'peso' : c.medida ? `${c.medida.alvo} ${c.medida.unidade} por dia` : 'só marcar');
    if (c.dias && c.dias.length < 7) partes.push(c.dias.map(d => DIAS_CURTO[d]).join(', '));
  }
  if ((c.tipo === 'lista' || c.tipo === 'projeto') && c.itens?.length) partes.push(`${c.itens.length} ${c.tipo === 'lista' ? (c.itens.length === 1 ? 'item' : 'itens') : c.itens.length === 1 ? 'etapa' : 'etapas'}`);
  if (c.escala) partes.push(`${c.escala.entrada} às ${c.escala.saida}`);
  if (c.rotina) {
    partes.push(NOME_DIA[c.rotina.dia]);
    if (c.rotina.acordar) partes.push(`acordar ${c.rotina.acordar}`);
    if (c.rotina.dormir) partes.push(`dormir ${c.rotina.dormir}`);
    for (const b of c.rotina.blocos ?? []) partes.push(`${b.nome} ${b.hora}`);
  }
  if (c.comida) partes.push(`${c.comida.gramas} g`, REFEICOES.find(r => r.id === c.comida!.refeicao)?.nome ?? 'Extras');
  if (c.kcal) partes.push(`meta de ${c.kcal} kcal`);
  if (c.remedio) {
    if (c.remedio.dose) partes.push(c.remedio.dose);
    partes.push(c.remedio.horarios.join(', '));
    if (c.dias && c.dias.length < 7) partes.push(c.dias.map(d => DIAS_CURTO[d]).join(', '));
    partes.push(c.remedio.ate ? `até ${Number(c.remedio.ate.slice(8))}/${Number(c.remedio.ate.slice(5, 7))}` : 'uso contínuo');
  }
  if (c.ciclo) partes.push(c.ciclo === 'comecou' ? 'começou' : 'terminou');
  if (c.widget) partes.push(c.widget.de && c.widget.tipo !== 'contador' ? `${NOMES_WIDGET[c.widget.tipo]}: ${c.widget.de}` : NOMES_WIDGET[c.widget.tipo]);
  if (c.repete) partes.push('repete');
  if (c.lugar) partes.push(c.lugar);
  if (c.areaNova && c.tipo !== 'area') partes.push(`na área nova ${c.areaNova}`);
  return partes.join(' · ');
}

export function usePorFrase() {
  const { doDia, marcar, somar, definirValor, areas, criarArea, apagarArea, restaurarArea, mudarArea, moverPlano, ajudaDoPlano, criarPlano, apagar, planos, devolverAoPlano, tirarDoPlano } = useLoja();
  const widgets = useWidgets();
  const f03 = useLoja03();
  const rotina = useRotina();
  const extras = useExtras();
  const aceiteSaude = useAceiteSaude();
  const dia = hoje();
  const dosPlanos = doDia(dia);
  const da03 = hojeDa03(f03, dia).filter(i => i.marcavel && (i.origem === 'tarefa' || i.origem === 'projeto'));

  /* o dia que vai para o Nivo (no máximo 40 linhas; o servidor dá os apelidos d1, d2…) */
  const paraOIvo: ParaOIvo[] = [
    ...dosPlanos.map(i => ({
      chave: i.chave,
      tipo: i.tipo,
      titulo: nomeDe(i),
      feito: i.feito,
      medida: i.tipo === 'habito' && i.medida ? { unidade: i.medida.unidade, alvo: i.medida.alvo, valor: i.valor } : null,
    })),
    ...da03.map(i => ({ chave: DE03 + i.id, tipo: i.origem as 'tarefa' | 'projeto', titulo: i.titulo, feito: i.feito, medida: null })),
  ].slice(0, 40);

  /* aplica o que o Nivo marcou e devolve como desfazer tudo de uma vez */
  function aplicar(lista: Marcou[]): (() => void) | null {
    const volta: (() => void)[] = [];
    for (const m of lista) {
      if (m.chave.startsWith(DE03)) {
        const i = da03.find(x => DE03 + x.id === m.chave);
        if (!i || i.feito === !m.desfazer) continue;
        f03.marcarHoje(i, dia);
        const depois: ItemHoje = { ...i, feito: !i.feito };
        volta.push(() => f03.marcarHoje(depois, dia));
        continue;
      }
      const i = dosPlanos.find(x => x.chave === m.chave);
      if (!i) continue;
      if (i.tipo === 'habito' && i.medida) {
        const antes = i.valor;
        const med = i.medida;
        if (m.somar && m.somar > 0) somar(i.chave, m.somar, med);
        else definirValor(i.chave, m.desfazer ? 0 : med.alvo, med);
        volta.push(() => definirValor(i.chave, antes, med));
        continue;
      }
      if (i.feito === !m.desfazer) continue;
      marcar(i);
      volta.push(() => marcar({ ...i, feito: !i.feito }));
    }
    return volta.length ? () => volta.reverse().forEach(f => f()) : null;
  }

  /* a área da coisa: a que já existe, a de mesmo nome, ou uma nova (criada agora; o Desfazer apaga se ficou vazia) */
  const criadas: Record<string, string> = {};
  function areaDe(c: Criar): { area: string | null; desfazer: () => void } {
    if (c.area || !c.areaNova) return { area: c.area, desfazer: () => {} };
    const nome = c.areaNova.trim();
    const igual = areas.find(a => a.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'));
    if (igual) return { area: igual.id, desfazer: () => {} };
    if (criadas[nome]) return { area: criadas[nome], desfazer: () => {} };
    const nova = criarArea(nome, CORES_AREA[areas.length % 4].k);
    criadas[nome] = nova.id;
    return { area: nova.id, desfazer: () => (delete criadas[nome], apagarArea(nova.id)) };
  }

  /* cria uma coisa da prévia; devolve como desfazer, ou a frase do que impediu (a prévia fica e mostra a frase) */
  function criar(c: Criar, doPlano?: string): (() => void) | string {
    /* na conversa de um plano: a tarefa ou o hábito entra nele, na etapa de agora, sem refazer o plano (Roda da Vida, 30/12/2026) */
    const pl = c.noPlano && doPlano ? planos.find(x => x.id === doPlano) : undefined;
    if (pl && (c.tipo === 'tarefa' || c.tipo === 'habito')) {
      const etapa = pl.etapas?.find(e => !e.chegou)?.id;
      const id = novoId();
      const quando = c.dia ? Math.max(0, Math.round((Date.parse(c.dia) - Date.parse(pl.inicio)) / 864e5)) : Math.max(0, Math.round((Date.parse(dia) - Date.parse(pl.inicio)) / 864e5));
      if (c.tipo === 'tarefa') devolverAoPlano({ plano: pl.id, tarefa: { id, nome: c.nome, dia: quando, ...(etapa ? { etapa } : {}) }, pos: pl.tarefas.length, feitos: {}, registros: {} });
      else devolverAoPlano({ plano: pl.id, habito: { id, nome: c.nome, alvo: null, dias: c.dias?.length ? c.dias : [0, 1, 2, 3, 4, 5, 6], hora: c.hora, medida: limpar(c.medida), ...(etapa ? { etapa } : {}) }, pos: pl.habitos.length, feitos: {}, registros: {} });
      return () => void tirarDoPlano(pl.id, c.tipo === 'tarefa' ? { tarefa: id } : { habito: id });
    }
    if (c.tipo === 'escala' && c.escala) {
      const e = c.escala;
      const pronta = PRONTAS.find(p => p.id === e.pronta);
      if (!pronta) return 'Não conheço essa escala. Monte em Você › Rotina.';
      const turno: Turno = { id: 't', nome: e.pronta === '12x36' || e.pronta === '24x48' ? 'Plantão' : 'Trabalho', inicio: e.entrada, fim: e.saida };
      const antes = rotina.rotina;
      rotina.mudarEscala(dia, pronta.montar(e.primeiro, turno));
      return () => rotina.voltar(antes);
    }
    if (c.tipo === 'rotina' && c.rotina) {
      const r = c.rotina;
      const tipo = rotina.rotina.tipos.find(t => t.id === DIA_ROTINA[r.dia]);
      if (!tipo) return 'Esse tipo de dia não existe na sua rotina. Veja em Você › Rotina.';
      const antes = rotina.rotina;
      const trabalho = tipo.blocos.filter(b => b.id === 'trabalho');
      const blocos = r.blocos
        ? [...trabalho, ...r.blocos.map((b, i) => ({ id: `n${Date.now().toString(36)}${i}`, hora: b.hora, ...(b.fim ? { fim: b.fim } : {}), nome: b.nome }))]
        : tipo.blocos;
      rotina.mudarTipo({ ...tipo, acordar: r.acordar ?? tipo.acordar, dormir: r.dormir ?? tipo.dormir, blocos });
      return () => rotina.voltar(antes);
    }
    if (c.tipo === 'remedio' && c.remedio) {
      if (!REMEDIOS) return 'Lembretes de remédio não estão no Nivo por enquanto.';
      if (!aceiteSaude) return 'Remédio é dado de saúde: aceite os dados de saúde em Você › Conta antes.';
      const re = R.novo(c.nome, c.remedio.horarios, dia, { dose: c.remedio.dose, ate: c.remedio.ate, dias: c.dias?.length && c.dias.length < 7 ? c.dias : null });
      if (!re.horarios.length) return 'Faltaram os horários do remédio.';
      f03.gravar('remedios', re);
      return () => f03.apagar('remedios', re.id);
    }
    if (c.tipo === 'ciclo' && c.ciclo) {
      if (!aceiteSaude) return 'O ciclo é dado de saúde: aceite em Você › Ciclo antes.';
      const d = c.dia ?? dia;
      const antes = String(extras.de('ciclo').dados ?? '');
      const ci = lerJson<{ inicios: string[]; fins: Record<string, string> }>(antes, { inicios: [], fins: {} });
      if (c.ciclo === 'comecou') ci.inicios = [...ci.inicios.filter(i => i !== d), d];
      else {
        const ultimo = [...ci.inicios].filter(i => i <= d).sort().pop();
        if (!ultimo) return 'Ainda não há um começo anotado. Diga quando começou.';
        ci.fins = { ...ci.fins, [ultimo]: d };
      }
      extras.gravar('ciclo', { dados: JSON.stringify(ci) });
      return () => extras.gravar('ciclo', { dados: antes || JSON.stringify({ inicios: [], fins: {} }) });
    }
    if (c.tipo === 'comida' || c.tipo === 'meta_calorias') {
      if (!aceiteSaude) return 'A dieta é dado de saúde: aceite em Você › Dieta antes.';
      const x = extras.de('dieta');
      const antes = { comidos: String(x.comidos ?? '[]'), meta: Number(x.meta ?? 2000) };
      if (c.tipo === 'meta_calorias') {
        if (!c.kcal) return 'Faltou a meta de calorias.';
        extras.gravar('dieta', { meta: c.kcal });
        return () => extras.gravar('dieta', { meta: antes.meta });
      }
      if (!c.comida) return 'Faltaram os gramas.';
      const achado = buscarAlimento(deTaco(TACO), c.nome, 1)[0];
      if (!achado) return `Não achei “${c.nome}” na tabela de alimentos. Anote em Você › Dieta.`;
      const lista = lerJson<Comido[]>(antes.comidos, []);
      const refeicao = REFEICOES.some(r => r.id === c.comida!.refeicao) ? c.comida.refeicao : 'extra';
      extras.gravar('dieta', { comidos: JSON.stringify([...lista, { alimento: achado.id, gramas: c.comida.gramas, refeicao, dia }]) });
      return () => extras.gravar('dieta', { comidos: antes.comidos });
    }
    if (c.tipo === 'widget') {
      /* um número no alto do Hoje (src/blocos/widgets): o hábito e o objetivo pelo nome, nos planos que estão valendo */
      const w = c.widget;
      if (!w) return 'Faltou dizer qual número mostrar.';
      if (widgets.lista.length >= MAX_WIDGETS) return `O Hoje já tem ${MAX_WIDGETS} widgets. Tire um em Editar os widgets, no fim do Hoje.`;
      const igual = (a: string, b: string) => a.toLocaleLowerCase('pt-BR').trim() === b.toLocaleLowerCase('pt-BR').trim();
      const contem = (a: string, b: string) => a.toLocaleLowerCase('pt-BR').includes(b.toLocaleLowerCase('pt-BR').trim());
      const ativos = planos.filter(p => p.status === 'ativo');
      let novo: SemId | null = null;
      if (w.tipo === 'contador') {
        if (!c.dia || !diaValido(c.dia)) return 'Faltou a data do contador.';
        novo = { tipo: 'contador', nome: c.nome.slice(0, 40), dia: c.dia };
      } else if (w.tipo === 'semana') novo = { tipo: 'semana' };
      else if (w.tipo === 'habito') {
        const todos = ativos.flatMap(p => p.habitos.map(h => ({ p, h })));
        const achou = todos.find(x => igual(x.h.nome, w.de ?? '')) ?? todos.find(x => contem(x.h.nome, w.de ?? ''));
        if (!achou) return `Não achei o hábito “${w.de ?? ''}” nos seus planos.`;
        novo = { tipo: 'habito', plano: achou.p.id, habito: achou.h.id };
      } else {
        const com = ativos.filter(p => p.juntar);
        const achou = com.find(p => igual(p.nome, w.de ?? '')) ?? com.find(p => contem(p.nome, w.de ?? '')) ?? (com.length === 1 ? com[0] : undefined);
        if (!achou) return 'Não achei esse objetivo de dinheiro nos seus planos.';
        novo = { tipo: 'juntar', plano: achou.id };
      }
      const n = novo;
      if (n.tipo !== 'contador' && widgets.lista.some(x => x.tipo === n.tipo && (!('plano' in x) || ('plano' in n && x.plano === n.plano)) && (x.tipo !== 'habito' || (n.tipo === 'habito' && x.habito === n.habito))))
        return 'Esse widget já está no Hoje.';
      const posto = porWidget(novo);
      return () => void posto.then(id => (id ? tirarWidget(id) : undefined));
    }
    if (c.tipo === 'area') return areaDe({ ...c, areaNova: c.areaNova ?? c.nome }).desfazer;
    /* Roda da Vida (30/12/2026): cuidar das áreas pela conversa. Mudar o nome, apagar (a tela pergunta antes), e, na conversa de um
       objetivo, levar o objetivo para outra área ou ligar as áreas que ele também ajuda. Tudo com Desfazer. */
    if (c.tipo === 'mudar_area') {
      const a = areas.find(x => x.id === c.area);
      if (!a) return 'Não achei essa área.';
      const antes = a.nome;
      mudarArea(a.id, { nome: c.nome });
      return () => mudarArea(a.id, { nome: antes });
    }
    if (c.tipo === 'apagar_area') {
      if (!c.area) return 'Não achei essa área.';
      const tirado = apagarArea(c.area);
      if (!tirado) return 'Não achei essa área.';
      return () => restaurarArea(tirado);
    }
    if (c.tipo === 'mover_objetivo' || c.tipo === 'ligar') {
      const pl = doPlano ? planos.find(x => x.id === doPlano) : undefined;
      if (!pl) return 'Abra a conversa do objetivo para isso.';
      if (c.tipo === 'ligar') {
        const antes = ajudaDoPlano(pl.id, [...(pl.ajuda ?? []), ...(c.itens ?? []).filter(id => areas.some(a => a.id === id))]);
        return () => void ajudaDoPlano(pl.id, antes);
      }
      const { area, desfazer: semArea } = areaDe(c);
      if (!area) return 'Não achei essa área.';
      const antes = pl.area;
      moverPlano(pl.id, area);
      return () => (antes ? moverPlano(pl.id, antes) : undefined, semArea());
    }
    const { area, desfazer: semArea } = areaDe(c);
    const junto = (f: () => void) => () => (f(), semArea());
    if (c.tipo === 'tarefa') {
      const repetir = c.dia ? repetirValido(c.repete) : null;
      const t = T.nova(c.nome, { area, dia: c.dia, hora: c.dia ? c.hora : null, repetir });
      f03.gravar('tarefas', t);
      return junto(() => f03.apagar('tarefas', t.id));
    }
    if (c.tipo === 'anotacao') {
      const n = (c.itens ?? []).reduce((x, i) => N.comItem(x, i), N.nova({ titulo: c.nome, area, data: c.dia }));
      f03.gravar('notas', n);
      return junto(() => f03.apagar('notas', n.id));
    }
    if (c.tipo === 'compromisso' && c.dia) {
      const x = A.novo(c.nome, c.dia, { area, hora: c.hora, lugar: c.lugar ?? null, aviso: c.aviso ?? null });
      f03.gravar('compromissos', x);
      return junto(() => f03.apagar('compromissos', x.id));
    }
    if (c.tipo === 'lista') {
      const l = (c.itens ?? []).reduce((x, i) => L.comItem(x, i), L.nova(c.nome, 'outra', { area }));
      f03.gravar('listas', l);
      return junto(() => f03.apagar('listas', l.id));
    }
    if (c.tipo === 'projeto') {
      /* o projeto virou objetivo com etapas (Roda da Vida, 30/12/2026): cada item é uma etapa de 2 semanas */
      const etapas = (c.itens ?? []).map(nome => ({ nome, cheguei: '', semanas: 2 }));
      const p = criarPlano({ nome: c.nome, objetivo: '', semanas: Math.max(1, etapas.length * 2), habitos: [], tarefas: [], area: area ?? undefined, etapas });
      return junto(() => apagar(p.id));
    }
    if (c.tipo === 'habito') {
      /* hábito solto: um plano dele, de um ano, na área (o mesmo caminho do + de Hábitos, que abre um plano) */
      const tipo = c.jeito === 'parar' ? ('quit' as const) : c.jeito === 'peso' ? ('numero' as const) : undefined;
      const p = criarPlano({
        nome: c.nome,
        objetivo: '',
        semanas: 52,
        area: area ?? undefined,
        habitos: [{ id: '', nome: c.nome, alvo: null, dias: c.dias?.length ? c.dias : [0, 1, 2, 3, 4, 5, 6], hora: c.hora, medida: tipo ? null : limpar(c.medida), ...(tipo ? { tipo } : {}), ...(tipo === 'quit' && diaValido(c.desde) && c.desde <= hoje() ? { desde: c.desde } : {}) }],
        tarefas: [],
      });
      return junto(() => apagar(p.id));
    }
    const lista = f03.listas.find(l => l.tipo === 'compras' && !l.arquivada);
    if (lista) {
      const antes = f03.gravar('listas', L.comItem(lista, c.nome));
      return junto(() => antes && f03.gravar('listas', { ...antes, atualizado: Date.now() }));
    }
    const nova = L.comItem(L.nova('Compras', 'compras'), c.nome);
    f03.gravar('listas', nova);
    return junto(() => f03.apagar('listas', nova.id));
  }

  /* ao começar um plano (frente 05): as listas e as anotações que vieram com ele nascem na frente 03, na área do plano */
  function criarDoPlano(p: Plano, area: string) {
    for (const l of p.listas ?? []) f03.gravar('listas', l.itens.reduce((x, nome) => L.comItem(x, nome), L.nova(l.nome, 'outra', { area })));
    for (const a of p.anotacoes ?? []) f03.gravar('notas', N.nova({ titulo: a, area }));
    /* o dia da prova e afins: na agenda, com aviso na véspera */
    for (const c of p.compromissos ?? []) f03.gravar('compromissos', A.novo(c.nome, c.dia, { area, hora: c.hora, aviso: 1440 }));
  }

  return { paraOIvo, aplicar, criar, criarDoPlano };
}
