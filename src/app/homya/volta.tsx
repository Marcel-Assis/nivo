/* Frente 07 · a volta do "Entrar com o Homya" (https://nivo.marcel-hrzn.workers.dev/homya/volta e nivo://homya/volta).
   Confere o pedido, manda o código para a função do Nivo e mostra o resultado em uma frase:
   - Trazer: grava o que veio nas áreas, nos planos e nos itens da 03 (pela fila, como tudo no Nivo) e diz o que chegou;
   - Juntar: liga o Hoje junto e leva para Você › Homya. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { Acao, Frase, Marca, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { hoje } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { useLoja03 } from '../../blocos/tarefas/loja03';
import { useHomya } from '../../hojeJunto/HojeJunto';
import { useExtras } from '../../blocos/habitos/guardar';
import { terminarEntrada, textoDoErro, type Fluxo } from '../../importar/entrar';
import { mapear, resumo, type Pacote } from '../../importar/mapear';
import { semTirados } from '../../importar/tirados';
import { lerTirados } from '../../importar/guardarTirados';
import { COR } from '../../tema/cores';

type Fim = { fluxo: Fluxo | null; erro?: string; veio?: string[]; dinheiro?: number; treino?: boolean };

export default function Volta() {
  const params = useLocalSearchParams<Record<string, string>>();
  const { carregando, usuario } = useConta();
  const loja = useLoja();
  const f03 = useLoja03();
  const homya = useHomya();
  const extras = useExtras();
  const [fim, setFim] = useState<Fim | null>(null);
  const foi = useRef(false);

  useEffect(() => {
    if (foi.current || carregando || !loja.pronto || !f03.pronto || !homya.pronto || !extras.pronto) return;
    if (!usuario) return setFim({ fluxo: null, erro: 'sem_conta' });
    foi.current = true;
    (async () => {
      const r = await terminarEntrada(params);
      if (!r.ok) return setFim({ fluxo: r.fluxo, erro: r.erro });
      if (r.fluxo === 'juntar') {
        homya.ligou(r.dados);
        return setFim({ fluxo: 'juntar' });
      }
      /* o que a pessoa apagou aqui depois de trazer não volta (src/importar/tirados.ts) */
      const t = semTirados(mapear((r.dados.itens ?? {}) as Pacote, loja.areas, hoje()), await lerTirados(), loja.planos.map(p => p.id));
      loja.trazer(t);
      // itens da 03: o mais recente ganha (o que a pessoa mexeu aqui depois de trazer fica); listas juntam os itens novos
      for (const x of t.tarefas) { const a = f03.tarefas.find(y => y.id === x.id); if (!a || a.atualizado < x.atualizado) f03.gravar('tarefas', x); }
      for (const x of t.notas) { const a = f03.notas.find(y => y.id === x.id); if (!a || a.atualizado < x.atualizado) f03.gravar('notas', x); }
      for (const x of t.compromissos) { const a = f03.compromissos.find(y => y.id === x.id); if (!a || a.atualizado < x.atualizado) f03.gravar('compromissos', x); }
      for (const x of t.listas) {
        const a = f03.listas.find(y => y.id === x.id);
        if (!a) f03.gravar('listas', x);
        else if (x.itens.some(i => !a.itens.some(j => j.id === i.id))) f03.gravar('listas', { ...a, itens: [...a.itens, ...x.itens.filter(i => !a.itens.some(j => j.id === i.id))], atualizado: Date.now() });
      }
      /* o que cada página de tipo guarda (o livro, o sono, os dias sem, os pesos, o ciclo): o que a pessoa já mexeu aqui fica */
      for (const [k, campos] of Object.entries(t.extras)) {
        const antes = extras.de(k);
        if (k === 'ciclo') {
          const lerC = (v: unknown) => { try { return JSON.parse(String(v ?? '')) as { inicios?: string[]; fins?: Record<string, string> }; } catch { return {}; } };
          const a = lerC(antes.dados), n = lerC(campos.dados);
          const inicios = [...new Set([...(a.inicios ?? []), ...(n.inicios ?? [])])].sort();
          extras.gravar('ciclo', { dados: JSON.stringify({ inicios, fins: { ...(n.fins ?? {}), ...(a.fins ?? {}) } }) });
          continue;
        }
        const novos = Object.fromEntries(Object.entries(campos).filter(([c]) => !(c in antes)));
        if (Object.keys(novos).length) extras.gravar(k, novos);
      }
      if (typeof r.dados.levado_em === 'string') homya.trouxe(r.dados.levado_em);
      const s = resumo(t, (r.dados.contagem ?? {}) as Record<string, number>);
      setFim({ fluxo: 'levar', veio: s.veio, dinheiro: s.dinheiro, treino: Object.values(t.extras).some(x => x.tipo === 'gym' && !!x.series) });
    })();
  }, [carregando, usuario, loja, f03, homya, extras, params]);

  if (!fim)
    return (
      <Tela estreito>
        <Titulo>Homya</Titulo>
        <Frase>Falando com o Homya…</Frase>
        <ActivityIndicator color={COR.apagado} />
      </Tela>
    );

  if (fim.erro)
    return (
      <Tela estreito voltar="/voce">
        <Titulo>Homya</Titulo>
        <Frase>Não deu certo.</Frase>
        <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">{textoDoErro(fim.erro)}</Text>
        {fim.erro === 'sem_conta' ? <Acao href="/entrar">Entrar na sua conta</Acao> : <Acao href="/homya">Tentar de novo</Acao>}
      </Tela>
    );

  if (fim.fluxo === 'juntar')
    return (
      <Tela estreito voltar="/voce">
        <Titulo>Homya</Titulo>
        <Frase>
          O Hoje está <Marca>junto com o Homya</Marca>.
        </Frase>
        <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">
          As suas tarefas da casa de hoje e as contas que você paga aparecem no seu Hoje. No Homya, só você vê os seus passos de hoje.
        </Text>
        <Acao href="/">Ver o Hoje</Acao>
        <Acao href="/homya">Escolher onde ver tudo</Acao>
      </Tela>
    );

  return (
    <Tela estreito voltar="/voce">
      <Titulo>Homya</Titulo>
      <Frase>{fim.veio?.length ? <>Trouxemos <Marca>{fim.veio.join(', ')}</Marca>.</> : 'Não havia nada só seu no Homya.'}</Frase>
      <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">
        {fim.veio?.length ? 'Os hábitos ficaram nas áreas Saúde, Estudo ou Hábitos, com o que você já tinha marcado; os objetivos de juntar, na área Dinheiro, como objetivos; tarefas, anotações e listas, nos lugares delas. ' : ''}
        {fim.treino ? 'O treino veio com as fichas e as cargas de cada exercício, na página dele. ' : ''}
        {fim.dinheiro ? 'Suas contas e gastos ficaram guardados aqui, sem aparecer: as contas continuam no Homya. ' : ''}
        Nada foi apagado do Homya. Trazer de novo não repete nada.
      </Text>
      <Acao href="/">Ver o Hoje</Acao>
      <Acao href="/areas">Ver as áreas</Acao>
    </Tela>
  );
}
