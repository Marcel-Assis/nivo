/* Painel do admin (frente 08). Visual próprio, de painel, fora do tema Caderno (Marcel, 27/12/2026: "não precisa estar no mesmo tema
   do Nivo"): fundo cinza-claro, cartões brancos, números grandes e gráficos de uma cor só. Lê tudo numa chamada (admin_painel,
   migrações 20261227165152_f08_painel_completo e 20261227165322_f08_painel_funil) e só de novo no Atualizar, para gastar pouco do banco.
   Só aparece para quem está em privado.admins; o banco recusa qualquer outra pessoa. Mostra só contagens, dias e tipos; e-mail só na
   lista do Plus e de quem mais usa, e o texto só das respostas da IA que alguém avisou (nunca o que a pessoa escreveu).
   Nada disso fica no aparelho. */
import { router } from 'expo-router';
import { Children, cloneElement, isValidElement, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../dados/supabase';

type Dia = { dia: string; novos: number; ativos: number; mensagens: number; usd: number };
type Volta = { base: number; voltou: number };
export type Painel = {
  hoje: string;
  contas: number;
  novos_7d: number;
  novos_30d: number;
  ativos: { dia: number; semana: number; mes: number };
  por_dia: Dia[];
  funil_novos: Record<string, number>;
  funil_7d: Record<string, number>;
  funil_30d: Record<string, number>;
  onboarding: string[];
  volta: { d1: Volta; d7: Volta; d30: Volta };
  plataformas: Record<string, number>;
  versoes: { versao: string; pessoas: number }[];
  criado: {
    areas: number;
    pessoas_com_area: number;
    planos: Record<string, number>;
    pessoas_com_plano: number;
    itens: Record<string, number>;
    memorias: number;
    feitos_30d: number;
    registros_30d: number;
  };
  ia: { so_plus: boolean; liberadas: number; amostra_pessoas: number; amostra_acabou: number; pessoas_30d: number; mensagens_30d: number };
  homya: { ligados: number; trouxeram: number };
  plus: { email: string; origem: string; ate: string | null; fundador: boolean }[];
  plus_total: number;
  por_origem: Record<string, number>;
  custo_30d: number;
  custo_por_modelo: Record<string, number>;
  quem_mais_usa: { email: string; usd: number; plus: boolean }[];
  uso_mes: { pessoas: number; conversas: number; planos: number; refazer: number };
  limites: Record<string, number | null>;
  faltas_30d: number;
  faltas: { categoria: string; resumo: string; vezes: number; pessoas: number; ultima: string }[];
  faltas_por_categoria: Record<string, number>;
  avisos_por_motivo: Record<string, number>;
  avisos: { motivo: string; quando: string; resposta: string }[];
};

/* as cores do painel (de propósito fora de src/tema/cores.js: o painel não segue o tema do app). Azul único para os dados. */
const P = {
  fundo: '#F3F4F6',
  cartao: '#FFFFFF',
  borda: '#E2E4E8',
  texto: '#16181D',
  cinza: '#5F6670',
  claro: '#8A919B',
  azul: '#257DE0',
  azulClaro: '#DCEAFB',
  trilho: '#EEF0F3',
  ok: '#0F7B2E',
  ruim: '#C0362C',
  aviso: '#9A5B00',
};

/* as etapas do funil do app (src/lib/funil.ts) e as do onboarding (thread do onboarding), na ordem */
const FUNIL: [string, string][] = [
  ['abriu', 'Abriram o Nivo'],
  ['criou_area', 'Criaram uma área'],
  ['plano_proposto', 'Receberam um objetivo do Nivo'],
  ['plano_comecado', 'Começaram um objetivo'],
  ['marcou_passo', 'Marcaram um passo'],
  ['conversou', 'Conversaram com o Nivo'],
];
const ONBOARDING: [string, string][] = [
  ['onboarding_viu', 'Viram a primeira tela'],
  ['onboarding_objetivo', 'Escolheram o objetivo'],
  ['onboarding_rotina', 'Contaram a rotina'],
  ['onboarding_plano', 'Viram o objetivo'],
  ['onboarding_comecou', 'Começaram o objetivo'],
  ['onboarding_passo', 'Marcaram o primeiro passo'],
];
const CATEGORIAS: Record<string, string> = {
  habito: 'Hábito',
  tarefa: 'Tarefa',
  agenda: 'Agenda',
  lista: 'Lista',
  projeto: 'Projeto',
  anotacao: 'Anotação',
  plano: 'Objetivo',
  dinheiro: 'Dinheiro',
  saude: 'Saúde',
  casa: 'Casa',
  aviso: 'Aviso',
  conectar: 'Conectar a outro app',
  outro: 'Outro',
};
const MOTIVOS: Record<string, string> = { errada: 'Errada', ofensiva: 'Ofensiva', perigosa: 'Perigosa', outro: 'Outro' };
const ITENS: Record<string, string> = {
  tarefa: 'Tarefas',
  nota: 'Anotações',
  anotacao: 'Anotações',
  lista: 'Listas',
  projeto: 'Projetos',
  compromisso: 'Compromissos',
  remedio: 'Remédios',
};
const ABAS = ['Visão geral', 'Funil', 'IA', 'Plus e contas'] as const;
type Aba = (typeof ABAS)[number];
const DURACOES = [
  { nome: '30 dias', dias: 30 },
  { nome: '1 ano', dias: 365 },
  { nome: 'Sem fim', dias: null },
] as const;

const usd = (n: number) => `US$ ${n.toFixed(2).replace('.', ',')}`;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–');
const dia = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
const soma = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

export default function Admin() {
  const { width } = useWindowDimensions();
  const largo = width >= 900;
  const [p, setP] = useState<Painel | null>(null);
  const [erro, setErro] = useState('');
  const [aba, setAba] = useState<Aba>('Visão geral');
  const [lendo, setLendo] = useState(false);
  const [lidoEm, setLidoEm] = useState<Date | null>(null);

  const ler = useCallback(async () => {
    setLendo(true);
    const { data, error } = await supabase.rpc('admin_painel');
    setLendo(false);
    if (error) return setErro(error.code === '42501' ? 'Só quem é admin vê o painel.' : 'Não deu para ler o painel. Confira a internet e toque em Atualizar.');
    setErro('');
    setP(data as Painel);
    setLidoEm(new Date());
  }, []);
  useEffect(() => {
    ler();
  }, [ler]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: P.fundo }} edges={['top']}>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 1200, alignSelf: 'center', padding: largo ? 32 : 16, paddingBottom: 64 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/voce'))}
            accessibilityRole="link"
            accessibilityLabel="Voltar"
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 15, color: P.azul, fontWeight: '600' }}>‹ Voltar</Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Text style={{ fontSize: 13, color: P.claro }}>{lidoEm ? `Lido às ${lidoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}</Text>
          <Pressable
            onPress={ler}
            disabled={lendo}
            accessibilityRole="button"
            style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: P.borda, backgroundColor: P.cartao }}
          >
            <Text style={{ fontSize: 15, color: P.texto, fontWeight: '600' }}>{lendo ? 'Lendo…' : 'Atualizar'}</Text>
          </Pressable>
        </View>
        <Text style={{ fontSize: 28, fontWeight: '700', color: P.texto, letterSpacing: -0.5 }}>Painel do Nivo</Text>
        <Text style={{ fontSize: 15, color: P.cinza, marginTop: 2, marginBottom: 16 }}>
          Só contagens: ninguém aparece pelo que escreveu. Dias no horário de Brasília.
        </Text>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, backgroundColor: '#E6E8EC', borderRadius: 10, padding: 4, alignSelf: 'flex-start', marginBottom: 20 }}>
          {ABAS.map(a => (
            <Pressable
              key={a}
              onPress={() => setAba(a)}
              accessibilityRole="tab"
              accessibilityState={{ selected: aba === a }}
              style={{ minHeight: 36, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 7, backgroundColor: aba === a ? P.cartao : 'transparent' }}
            >
              <Text style={{ fontSize: 15, fontWeight: aba === a ? '700' : '500', color: aba === a ? P.texto : P.cinza }}>{a}</Text>
            </Pressable>
          ))}
        </View>

        {erro ? <Caixa tipo="erro">{erro}</Caixa> : null}
        {!p ? (
          !erro ? <Text style={{ fontSize: 15, color: P.cinza }}>Lendo…</Text> : null
        ) : aba === 'Visão geral' ? (
          <Geral p={p} largo={largo} />
        ) : aba === 'Funil' ? (
          <Funil p={p} largo={largo} />
        ) : aba === 'IA' ? (
          <IA p={p} largo={largo} />
        ) : (
          <Contas p={p} largo={largo} reler={ler} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ---------- abas ---------- */

function Geral({ p, largo }: { p: Painel; largo: boolean }) {
  const planos = soma(p.criado.planos);
  const itens = Object.entries(p.criado.itens).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <Numeros
        largo={largo}
        itens={[
          ['Contas', p.contas, `${p.novos_7d} novas em 7 dias`],
          ['Ativas hoje', p.ativos.dia, `${pct(p.ativos.dia, p.ativos.mes)} das do mês`],
          ['Ativas em 7 dias', p.ativos.semana, `${p.ativos.mes} em 30 dias`],
          ['Plus', p.plus_total, `${pct(p.plus_total, p.contas)} das contas`],
          ['IA em 30 dias', usd(p.custo_30d), `${p.ia.mensagens_30d} mensagens`],
        ]}
      />
      <Grade largo={largo}>
        <Cartao titulo="Pessoas ativas por dia" nota="Quem abriu ou usou o Nivo no dia (30 dias).">
          <Barras dados={p.por_dia.map(d => ({ rot: d.dia, v: d.ativos }))} />
        </Cartao>
        <Cartao titulo="Contas novas por dia" nota="Cadastros no dia (30 dias).">
          <Barras dados={p.por_dia.map(d => ({ rot: d.dia, v: d.novos }))} />
        </Cartao>
      </Grade>
      <Grade largo={largo}>
        <Cartao titulo="Onde usam" nota="Pessoas ativas em 7 dias, por aparelho.">
          <Lista
            vazio="Ninguém usou nos últimos 7 dias."
            linhas={Object.entries(p.plataformas)
              .sort((a, b) => b[1] - a[1])
              .map(([k, n]) => ({ nome: { web: 'Navegador', ios: 'iPhone', android: 'Android' }[k] ?? 'Outro', n, de: soma(p.plataformas) }))}
          />
        </Cartao>
        <Cartao titulo="Versões em uso" nota="Pessoas ativas em 7 dias, por versão do app.">
          <Lista vazio="Ninguém usou nos últimos 7 dias." linhas={p.versoes.map(v => ({ nome: v.versao, n: v.pessoas, de: p.ativos.semana }))} />
        </Cartao>
      </Grade>
      <Cartao titulo="O que já foi criado" nota="Totais no banco, de todas as contas. Só a contagem.">
        <Tabela
          colunas={['', 'Total', 'Pessoas']}
          linhas={[
            ['Áreas', p.criado.areas, p.criado.pessoas_com_area],
            ['Objetivos', planos, p.criado.pessoas_com_plano],
            ...Object.entries(p.criado.planos).map(([s, n]) => [`   ${({ ativo: 'em andamento', pausado: 'pausados', concluido: 'concluídos', proposto: 'propostos' } as Record<string, string>)[s] ?? s}`, n, ''] as (string | number)[]),
            ...itens.map(([t, n]) => [ITENS[t] ?? t, n, ''] as (string | number)[]),
            ['Memórias do Nivo', p.criado.memorias, ''],
            ['Passos marcados (30 dias)', p.criado.feitos_30d, ''],
            ['Medidas anotadas (30 dias)', p.criado.registros_30d, ''],
            ['Ligaram o Homya', p.homya.ligados, ''],
            ['Trouxeram do Homya', p.homya.trouxeram, ''],
          ]}
        />
      </Cartao>
    </>
  );
}

function Funil({ p, largo }: { p: Painel; largo: boolean }) {
  const temOnb = ONBOARDING.some(([k]) => p.funil_novos[k]);
  const pulou = p.funil_novos.onboarding_pulou ?? 0;
  return (
    <>
      <Cartao titulo="Funil das contas novas" nota={`Das ${p.novos_30d} contas criadas em 30 dias, quantas já fizeram cada passo alguma vez.`}>
        <Degraus base={p.novos_30d} rotuloBase="Criaram a conta" etapas={FUNIL.filter(([k]) => k !== 'conversou').map(([k, t]) => [t, p.funil_novos[k] ?? 0])} />
        <Text style={{ fontSize: 13, color: P.cinza, marginTop: 2 }}>
          {`Fora da sequência: ${p.funil_novos.conversou ?? 0} (${pct(p.funil_novos.conversou ?? 0, p.novos_30d)}) conversaram com o Nivo.`}
        </Text>
      </Cartao>
      <Cartao
        titulo="Onboarding"
        nota={temOnb ? `Das contas novas em 30 dias. ${pulou} pularam antes do fim.` : 'Ainda sem dados: as etapas aparecem aqui sozinhas quando o onboarding entrar no app.'}
      >
        <Degraus base={p.novos_30d} rotuloBase="Criaram a conta" etapas={ONBOARDING.map(([k, t]) => [t, p.funil_novos[k] ?? 0])} apagado={!temOnb} />
      </Cartao>
      <Cartao titulo="Voltaram depois" nota="Das contas dos últimos 90 dias que já tiveram tempo: usaram de novo no dia seguinte, na 2ª semana e no 2º mês.">
        <Numeros
          largo={largo}
          dentro
          itens={[
            ['No dia seguinte', pct(p.volta.d1.voltou, p.volta.d1.base), `${p.volta.d1.voltou} de ${p.volta.d1.base}`],
            ['Na 2ª semana', pct(p.volta.d7.voltou, p.volta.d7.base), `${p.volta.d7.voltou} de ${p.volta.d7.base}`],
            ['No 2º mês', pct(p.volta.d30.voltou, p.volta.d30.base), `${p.volta.d30.voltou} de ${p.volta.d30.base}`],
          ]}
        />
      </Cartao>
      <Cartao titulo="Todos que usaram" nota="Pessoas que fizeram cada coisa no período, contas novas e antigas.">
        <Tabela colunas={['', '7 dias', '30 dias']} linhas={FUNIL.map(([k, t]) => [t, p.funil_7d[k] ?? 0, p.funil_30d[k] ?? 0])} />
      </Cartao>
    </>
  );
}

function IA({ p, largo }: { p: Painel; largo: boolean }) {
  const porPlus = p.plus_total ? p.custo_30d / p.plus_total : null;
  const avisos = soma(p.avisos_por_motivo);
  return (
    <>
      <Numeros
        largo={largo}
        itens={[
          ['Custo em 30 dias', usd(p.custo_30d), porPlus !== null ? `${usd(porPlus)} por assinante` : 'sem assinantes ainda'],
          ['Mensagens em 30 dias', p.ia.mensagens_30d, `${p.ia.pessoas_30d} pessoas`],
          ['Não conseguiu fazer', p.faltas_30d, '30 dias'],
          ['Respostas avisadas', avisos, '30 dias'],
        ]}
      />
      <Grade largo={largo}>
        <Cartao titulo="Mensagens à IA por dia" nota="30 dias.">
          <Barras dados={p.por_dia.map(d => ({ rot: d.dia, v: d.mensagens }))} />
        </Cartao>
        <Cartao titulo="Custo da IA por dia" nota="Em dólar, 30 dias.">
          <Barras dados={p.por_dia.map(d => ({ rot: d.dia, v: d.usd }))} fmt={usd} />
        </Cartao>
      </Grade>
      <Cartao
        titulo="O que o Nivo não conseguiu fazer"
        nota="Os pedidos que não couberam no app, em 30 dias. A IA anota só o tipo e um resumo genérico da função que faltou, nunca a mensagem. O que muita gente pede vale virar funcionalidade."
      >
        {p.faltas.length ? (
          <Tabela
            colunas={['Faltou', 'Tipo', 'Pessoas', 'Vezes', 'Última']}
            largura={[3, 1.4, 0.8, 0.8, 1]}
            linhas={p.faltas.map(f => [f.resumo, CATEGORIAS[f.categoria] ?? f.categoria, f.pessoas, f.vezes, dia(f.ultima)])}
          />
        ) : (
          <Vazio>Nada anotado em 30 dias.</Vazio>
        )}
      </Cartao>
      <Grade largo={largo}>
        <Cartao titulo="Faltas por tipo" nota="Pessoas, 30 dias.">
          <Lista
            vazio="Nada anotado em 30 dias."
            linhas={Object.entries(p.faltas_por_categoria)
              .sort((a, b) => b[1] - a[1])
              .map(([k, n]) => ({ nome: CATEGORIAS[k] ?? k, n, de: Math.max(...Object.values(p.faltas_por_categoria)) }))}
          />
        </Cartao>
        <Cartao titulo="Uso deste mês" nota="Contadores do Plus.">
          <Tabela
            colunas={['', 'Total']}
            linhas={[
              ['Pessoas que usaram', p.uso_mes.pessoas],
              ['Conversas', p.uso_mes.conversas],
              ['Objetivos novos', p.uso_mes.planos],
              ['Objetivos refeitos', p.uso_mes.refazer],
              ['Começaram a amostra grátis', p.ia.amostra_pessoas],
              ['Usaram a amostra toda', p.ia.amostra_acabou],
            ]}
          />
          {Object.entries(p.custo_por_modelo).map(([m, v]) => (
            <Par key={m} nome={m.includes('haiku') ? 'Conversa (Haiku)' : m.includes('sonnet') ? 'Montar plano (Sonnet)' : m} valor={usd(v)} />
          ))}
        </Cartao>
      </Grade>
      <Cartao
        titulo="Respostas avisadas"
        nota="Pelo “Avisar sobre esta resposta”. Mostra só a resposta da IA e o motivo, sem quem avisou. As 20 mais novas."
      >
        {avisos ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {Object.entries(p.avisos_por_motivo).map(([m, n]) => (
              <Etiqueta key={m}>{`${MOTIVOS[m] ?? m}: ${n}`}</Etiqueta>
            ))}
          </View>
        ) : null}
        {p.avisos.length ? (
          p.avisos.map((a, i) => (
            <View key={i} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: P.borda }}>
              <Text style={{ fontSize: 13, color: a.motivo === 'perigosa' ? P.ruim : P.cinza, fontWeight: '600' }}>
                {`${MOTIVOS[a.motivo] ?? a.motivo} · ${dia(a.quando)}`}
              </Text>
              <Text style={{ fontSize: 15, color: P.texto, marginTop: 2 }} numberOfLines={4}>
                {a.resposta}
              </Text>
            </View>
          ))
        ) : (
          <Vazio>Nenhuma resposta avisada.</Vazio>
        )}
      </Cartao>
      <Caixa>
        {p.ia.so_plus
          ? `A IA está só no Plus (com a amostra no grátis). ${p.ia.liberadas} ${p.ia.liberadas === 1 ? 'conta liberada' : 'contas liberadas'} para teste.`
          : 'A trava do Plus está desligada: qualquer conta usa a IA.'}
      </Caixa>
    </>
  );
}

function Contas({ p, largo, reler }: { p: Painel; largo: boolean; reler: () => void }) {
  const [email, setEmail] = useState('');
  const [duracao, setDuracao] = useState<number | null>(30);
  const [aviso, setAviso] = useState<{ texto: string; tipo: 'erro' | 'ok' } | null>(null);
  const dar = async (tirar = false) => {
    if (!email.includes('@')) return setAviso({ texto: 'Escreva o e-mail da conta.', tipo: 'erro' });
    const { data, error } = tirar
      ? await supabase.rpc('admin_tirar_plus', { p_email: email })
      : await supabase.rpc('admin_dar_plus', { p_email: email, p_dias: duracao });
    const r = data as { ok?: boolean; erro?: string } | null;
    if (error || !r?.ok) return setAviso({ texto: r?.erro ?? 'Não deu certo. Tente de novo.', tipo: 'erro' });
    setAviso({ texto: tirar ? 'Plus encerrado nesta conta.' : 'Plus dado.', tipo: 'ok' });
    setEmail('');
    reler();
  };
  const origem = (x: Painel['plus'][number]) => (x.origem === 'loja' ? (!x.ate ? 'Vitalício' : x.fundador ? 'Fundador' : 'Loja') : x.origem === 'teste' ? 'Teste' : 'Dado');
  return (
    <>
      <Numeros
        largo={largo}
        itens={[
          ['Plus', p.plus_total, Object.entries(p.por_origem).map(([k, n]) => `${n} ${k}`).join(' · ') || 'nenhum'],
          ['Contas', p.contas, `${p.novos_30d} novas em 30 dias`],
          ['Vagas do vitalício', p.limites.vitalicios ?? '–', 'no total'],
        ]}
      />
      <Grade largo={largo}>
        <Cartao titulo="Dar ou tirar o Plus">
          <Text style={{ fontSize: 13, color: P.cinza, fontWeight: '600', marginBottom: 6 }}>E-mail da conta</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Ex.: nome@exemplo.com"
            placeholderTextColor={P.claro}
            style={{ minHeight: 44, borderWidth: 1, borderColor: P.borda, borderRadius: 8, paddingHorizontal: 12, fontSize: 17, color: P.texto, backgroundColor: P.cartao }}
          />
          <View style={{ flexDirection: 'row', gap: 4, marginTop: 12, backgroundColor: '#E6E8EC', borderRadius: 10, padding: 4, alignSelf: 'flex-start' }} accessibilityRole="radiogroup">
            {DURACOES.map(d => (
              <Pressable
                key={d.nome}
                onPress={() => setDuracao(d.dias)}
                accessibilityRole="radio"
                accessibilityState={{ checked: duracao === d.dias }}
                style={{ minHeight: 36, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 7, backgroundColor: duracao === d.dias ? P.cartao : 'transparent' }}
              >
                <Text style={{ fontSize: 15, color: P.texto, fontWeight: duracao === d.dias ? '700' : '500' }}>{d.nome}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
            <Pressable onPress={() => dar()} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 8, backgroundColor: P.azul }}>
              <Text style={{ fontSize: 15, color: '#FFFFFF', fontWeight: '700' }}>Dar o Plus</Text>
            </Pressable>
            <Pressable onPress={() => dar(true)} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, color: P.ruim, fontWeight: '600' }}>Tirar o Plus</Text>
            </Pressable>
          </View>
          {aviso ? <Caixa tipo={aviso.tipo}>{aviso.texto}</Caixa> : null}
        </Cartao>
        <Cartao titulo="Limites" nota="Os números que o servidor usa (privado.plus_limites).">
          <Tabela
            colunas={['', 'Valor']}
            linhas={Object.entries(p.limites).map(([k, v]) => [k.replace(/_/g, ' '), v === null ? 'sem limite' : v])}
          />
        </Cartao>
      </Grade>
      <Cartao titulo="Quem é Plus">
        {p.plus.length ? (
          <Tabela
            colunas={['Conta', 'Como', 'Até']}
            largura={[3, 1, 1]}
            linhas={p.plus.map(x => [x.email, origem(x), x.ate ? dia(x.ate) : 'sem fim'])}
          />
        ) : (
          <Vazio>Ninguém é Plus ainda.</Vazio>
        )}
      </Cartao>
      <Cartao titulo="Quem mais gasta com a IA" nota="30 dias.">
        {p.quem_mais_usa.length ? (
          <Tabela colunas={['Conta', 'Custo', 'Plus']} largura={[3, 1, 0.6]} linhas={p.quem_mais_usa.map(q => [q.email, usd(q.usd), q.plus ? 'sim' : ''])} />
        ) : (
          <Vazio>Ninguém usou a IA em 30 dias.</Vazio>
        )}
      </Cartao>
    </>
  );
}

/* ---------- peças do painel ---------- */

/* dois cartões lado a lado no computador (da mesma altura), um embaixo do outro no celular */
function Grade({ children, largo }: { children: ReactNode; largo: boolean }) {
  if (!largo) return <>{children}</>;
  return (
    <View style={{ flexDirection: 'row', gap: 16, alignItems: 'stretch', marginBottom: 16 }}>
      {Children.map(children, c => (isValidElement<{ encher?: boolean }>(c) ? <View style={{ flex: 1 }}>{cloneElement(c, { encher: true })}</View> : c))}
    </View>
  );
}

function Cartao({ titulo, nota, children, encher }: { titulo: string; nota?: string; children: ReactNode; encher?: boolean }) {
  return (
    <View
      style={{ flexGrow: encher ? 1 : 0, backgroundColor: P.cartao, borderRadius: 12, borderWidth: 1, borderColor: P.borda, padding: 16, marginBottom: encher ? 0 : 16 }}
    >
      <Text style={{ fontSize: 17, fontWeight: '700', color: P.texto }}>{titulo}</Text>
      {nota ? <Text style={{ fontSize: 13, color: P.cinza, marginTop: 2, marginBottom: 12, lineHeight: 18 }}>{nota}</Text> : <View style={{ height: 12 }} />}
      {children}
    </View>
  );
}

function Numeros({ itens, largo, dentro }: { itens: [string, string | number, string][]; largo: boolean; dentro?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: dentro ? 0 : 16 }}>
      {itens.map(([nome, valor, sub]) => (
        <View
          key={nome}
          style={{
            flexGrow: 1,
            flexBasis: largo ? 160 : '45%',
            backgroundColor: dentro ? P.fundo : P.cartao,
            borderRadius: 12,
            borderWidth: dentro ? 0 : 1,
            borderColor: P.borda,
            padding: 14,
          }}
        >
          <Text style={{ fontSize: 13, color: P.cinza, fontWeight: '600' }}>{nome}</Text>
          <Text style={{ fontSize: 28, color: P.texto, fontWeight: '700', marginTop: 2, fontVariant: ['tabular-nums'] }}>{valor}</Text>
          <Text style={{ fontSize: 13, color: P.claro, marginTop: 2 }} numberOfLines={1}>
            {sub}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* barras de uma série por dia: toque ou passe o mouse numa barra para ver o dia e o valor */
function Barras({ dados, fmt = n => String(n) }: { dados: { rot: string; v: number }[]; fmt?: (n: number) => string }) {
  const [foco, setFoco] = useState<number | null>(null);
  const max = Math.max(...dados.map(d => d.v), 0);
  const total = dados.reduce((a, d) => a + d.v, 0);
  const alto = 120;
  const f = foco !== null ? dados[foco] : null;
  return (
    <View>
      <Text style={{ fontSize: 15, color: P.texto, fontWeight: '600', marginBottom: 8, fontVariant: ['tabular-nums'] }}>
        {f ? `${dia(f.rot)}: ${fmt(f.v)}` : `Total: ${fmt(total)} · máximo num dia: ${fmt(max)}`}
      </Text>
      <View style={{ height: alto, flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1, borderBottomColor: P.borda }}>
        {dados.map((d, i) => (
          <Pressable
            key={d.rot}
            onHoverIn={() => setFoco(i)}
            onHoverOut={() => setFoco(null)}
            onPress={() => setFoco(foco === i ? null : i)}
            accessibilityLabel={`${dia(d.rot)}: ${fmt(d.v)}`}
            style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}
          >
            <View
              style={{
                height: max ? Math.max((d.v / max) * (alto - 4), d.v ? 3 : 0) : 0,
                backgroundColor: foco === i ? '#1B64BE' : P.azul,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
              }}
            />
          </Pressable>
        ))}
      </View>
      {dados.length ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
          <Text style={{ fontSize: 12, color: P.claro }}>{dia(dados[0].rot)}</Text>
          <Text style={{ fontSize: 12, color: P.claro }}>{dia(dados[dados.length - 1].rot)}</Text>
        </View>
      ) : null}
    </View>
  );
}

/* funil: uma barra por etapa, do tamanho da base; ao lado, quantos, a parte da base e a passagem da etapa anterior */
function Degraus({ base, rotuloBase, etapas, apagado }: { base: number; rotuloBase: string; etapas: [string, number][]; apagado?: boolean }) {
  const todas: [string, number][] = [[rotuloBase, base], ...etapas];
  return (
    <View style={{ opacity: apagado ? 0.45 : 1 }}>
      {todas.map(([nome, n], i) => {
        const antes = i ? todas[i - 1][1] : null;
        return (
          <View key={nome} style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
              <Text style={{ flex: 1, fontSize: 15, color: P.texto }} numberOfLines={1}>
                {nome}
              </Text>
              <Text style={{ fontSize: 15, color: P.texto, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{n}</Text>
              <Text style={{ width: 48, textAlign: 'right', fontSize: 13, color: P.cinza, fontVariant: ['tabular-nums'] }}>{pct(n, base)}</Text>
              <Text style={{ width: 120, textAlign: 'right', fontSize: 13, color: P.claro, fontVariant: ['tabular-nums'] }} numberOfLines={1}>
                {antes ? `${pct(n, antes)} da anterior` : ''}
              </Text>
            </View>
            <View style={{ height: 10, backgroundColor: P.trilho, borderRadius: 5, overflow: 'hidden' }}>
              <View style={{ width: `${base ? Math.min((n / base) * 100, 100) : 0}%`, height: '100%', backgroundColor: P.azul, borderRadius: 5 }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Lista({ linhas, vazio }: { linhas: { nome: string; n: number; de: number }[]; vazio: string }) {
  if (!linhas.length) return <Vazio>{vazio}</Vazio>;
  return (
    <View>
      {linhas.map(l => (
        <View key={l.nome} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            <Text style={{ flex: 1, fontSize: 15, color: P.texto }} numberOfLines={1}>
              {l.nome}
            </Text>
            <Text style={{ fontSize: 15, color: P.texto, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{l.n}</Text>
          </View>
          <View style={{ height: 8, backgroundColor: P.trilho, borderRadius: 4, overflow: 'hidden' }}>
            <View style={{ width: `${l.de ? Math.min((l.n / l.de) * 100, 100) : 0}%`, height: '100%', backgroundColor: P.azul, borderRadius: 4 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Tabela({ colunas, linhas, largura }: { colunas: string[]; linhas: (string | number)[][]; largura?: number[] }) {
  const w = (i: number) => largura?.[i] ?? (i ? 1 : 3);
  return (
    <View>
      <View style={{ flexDirection: 'row', paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: P.borda }}>
        {colunas.map((c, i) => (
          <Text key={i} style={{ flex: w(i), fontSize: 12, color: P.claro, fontWeight: '700', textTransform: 'uppercase', textAlign: i ? 'right' : 'left' }}>
            {c}
          </Text>
        ))}
      </View>
      {linhas.map((l, j) => (
        <View key={j} style={{ flexDirection: 'row', minHeight: 36, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F1F3' }}>
          {l.map((c, i) => (
            <Text
              key={i}
              numberOfLines={1}
              style={{
                flex: w(i),
                fontSize: 15,
                color: i ? P.texto : P.texto,
                fontWeight: i ? '600' : '400',
                textAlign: i ? 'right' : 'left',
                fontVariant: ['tabular-nums'],
              }}
            >
              {c}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function Par({ nome, valor }: { nome: string; valor: string }) {
  return (
    <View style={{ flexDirection: 'row', minHeight: 36, alignItems: 'center' }}>
      <Text style={{ flex: 1, fontSize: 15, color: P.texto }}>{nome}</Text>
      <Text style={{ fontSize: 15, color: P.texto, fontWeight: '600' }}>{valor}</Text>
    </View>
  );
}

function Etiqueta({ children }: { children: string }) {
  return (
    <View style={{ backgroundColor: P.fundo, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ fontSize: 13, color: P.texto, fontWeight: '600' }}>{children}</Text>
    </View>
  );
}

function Vazio({ children }: { children: string }) {
  return <Text style={{ fontSize: 15, color: P.cinza, paddingVertical: 8 }}>{children}</Text>;
}

function Caixa({ children, tipo }: { children: string; tipo?: 'erro' | 'ok' }) {
  const cor = tipo === 'erro' ? P.ruim : tipo === 'ok' ? P.ok : P.cinza;
  return (
    <View style={{ borderRadius: 8, borderWidth: 1, borderColor: P.borda, backgroundColor: P.cartao, padding: 12, marginTop: 12, marginBottom: 16 }}>
      <Text style={{ fontSize: 15, color: cor }}>{children}</Text>
    </View>
  );
}
