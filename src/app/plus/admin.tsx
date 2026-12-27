/* Painel do admin (frente 08): dar e tirar o Plus, ver quem é Plus, o uso e o custo da IA nos últimos 30 dias e o funil (tabela
   eventos). Só aparece para quem está em privado.admins; o banco recusa qualquer outra pessoa (admin_painel, admin_dar_plus).
   Mostra e-mails só para o admin, na tela; nada disso fica no aparelho. */
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Aviso, Botao, Campo, Escolha, Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { supabase } from '../../dados/supabase';
import { usePlano } from '../../plus/plano';

type Painel = {
  contas: number;
  plus: { email: string; origem: string; ate: string | null; fundador: boolean }[];
  plus_total: number;
  por_origem: Record<string, number>;
  custo_30d: number;
  custo_por_dia: { dia: string; usd: number }[];
  custo_por_modelo: Record<string, number>;
  quem_mais_usa: { email: string; usd: number; plus: boolean }[];
  uso_mes: { pessoas: number; conversas: number; planos: number; refazer: number };
  funil_7d: Record<string, number>;
  funil_30d: Record<string, number>;
};

const DURACOES = [
  { nome: '30 dias', dias: 30 },
  { nome: '1 ano', dias: 365 },
  { nome: 'Sem data para acabar', dias: null },
] as const;
const FUNIL: [string, string][] = [
  ['abriu', 'Abriram o Nivo'],
  ['criou_area', 'Criaram uma área'],
  ['plano_proposto', 'Receberam um plano do Nivo'],
  ['plano_comecado', 'Começaram um plano'],
  ['marcou_passo', 'Marcaram um passo'],
  ['conversou', 'Conversaram com o Nivo'],
];
const usd = (n: number) => `US$ ${n.toFixed(2).replace('.', ',')}`;
const dia = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

export default function Admin() {
  const plano = usePlano();
  const [p, setP] = useState<Painel | null>(null);
  const [erro, setErro] = useState('');
  const [email, setEmail] = useState('');
  const [duracao, setDuracao] = useState<number | null>(30);
  const [aviso, setAviso] = useState<{ texto: string; tipo: 'erro' | 'ok' } | null>(null);

  const ler = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_painel');
    if (error) return setErro('Só quem é admin vê o painel.');
    setErro('');
    setP(data as Painel);
  }, []);
  useEffect(() => {
    ler();
  }, [ler]);

  const dar = async (tirar = false) => {
    if (!email.includes('@')) return setAviso({ texto: 'Escreva o e-mail da conta.', tipo: 'erro' });
    const { data, error } = tirar
      ? await supabase.rpc('admin_tirar_plus', { p_email: email })
      : await supabase.rpc('admin_dar_plus', { p_email: email, p_dias: duracao });
    const r = data as { ok?: boolean; erro?: string } | null;
    if (error || !r?.ok) return setAviso({ texto: r?.erro ?? 'Não deu certo. Tente de novo.', tipo: 'erro' });
    setAviso({ texto: tirar ? 'Plus encerrado nesta conta.' : 'Plus dado.', tipo: 'ok' });
    setEmail('');
    ler();
  };

  if (!plano.admin && erro)
    return (
      <Tela voltar="/voce" estreito>
        <Titulo>Painel</Titulo>
        <Aviso>{erro}</Aviso>
      </Tela>
    );

  const porPlus = p && p.plus_total ? p.custo_30d / p.plus_total : null;
  return (
    <Tela voltar="/voce" estreito>
      <Titulo sobre="Só admin">Painel</Titulo>
      {p ? (
        <>
          <Frase>
            <Marca>{p.plus_total} Plus</Marca> em {p.contas} contas. A IA custou {usd(p.custo_30d)} em 30 dias.
          </Frase>
          {porPlus !== null ? <Text className="-mt-4 mb-4 text-[15px] text-apagado">Dá {usd(porPlus)} por assinante (o teto é R$ 3 por mês).</Text> : null}

          <Secao>Dar o Plus</Secao>
          <Campo rotulo="E-mail da conta" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="nome@exemplo.com" />
          <View accessibilityRole="radiogroup">
            {DURACOES.map(d => (
              <Escolha key={d.nome} ativa={duracao === d.dias} onPress={() => setDuracao(d.dias)}>
                {d.nome}
              </Escolha>
            ))}
          </View>
          <View className="mt-4">
            <Botao onPress={() => dar()}>Dar o Plus</Botao>
          </View>
          <Acao onPress={() => dar(true)}>Tirar o Plus desta conta</Acao>
          {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}

          <Secao>Uso deste mês</Secao>
          <Linha texto="Pessoas que usaram o Nivo" valor={String(p.uso_mes.pessoas)} />
          <Linha texto="Conversas" valor={String(p.uso_mes.conversas)} />
          <Linha texto="Planos novos" valor={String(p.uso_mes.planos)} />
          <Linha texto="Planos refeitos" valor={String(p.uso_mes.refazer)} />

          <Secao>Custo da IA por dia</Secao>
          {p.custo_por_dia.length ? (
            p.custo_por_dia.slice(-10).reverse().map(d => <Linha key={d.dia} texto={dia(d.dia)} valor={usd(d.usd)} />)
          ) : (
            <Text className="text-[17px] text-apagado">Nada ainda.</Text>
          )}
          {Object.entries(p.custo_por_modelo).map(([m, v]) => (
            <Linha key={m} texto={m.includes('haiku') ? 'Conversa (Haiku)' : m.includes('sonnet') ? 'Montar plano (Sonnet)' : m} valor={usd(v)} />
          ))}

          <Secao>Quem mais usa (30 dias)</Secao>
          {p.quem_mais_usa.map(q => (
            <Linha key={q.email} texto={q.email} valor={`${usd(q.usd)}${q.plus ? ' · Plus' : ''}`} />
          ))}

          <Secao>Funil (pessoas, 7 e 30 dias)</Secao>
          {FUNIL.map(([k, t]) => (
            <Linha key={k} texto={t} valor={`${p.funil_7d[k] ?? 0} · ${p.funil_30d[k] ?? 0}`} />
          ))}

          <Secao>Quem é Plus</Secao>
          {p.plus.map(x => (
            <Linha
              key={x.email}
              texto={x.email}
              valor={`${x.origem === 'loja' ? (!x.ate ? 'vitalício' : x.fundador ? 'fundador' : 'loja') : 'dado'}${x.ate ? ` · até ${dia(x.ate.slice(0, 10))}` : ''}`}
            />
          ))}
        </>
      ) : (
        <Text className="text-[17px] text-apagado">Lendo…</Text>
      )}
    </Tela>
  );
}

function Linha({ texto, valor }: { texto: string; valor: string }) {
  return (
    <View className="min-h-[44px] flex-row items-center gap-3 py-1">
      <Text className="flex-1 text-[17px] text-texto" numberOfLines={1}>
        {texto}
      </Text>
      <Text className="text-[17px] text-apagado">{valor}</Text>
    </View>
  );
}
