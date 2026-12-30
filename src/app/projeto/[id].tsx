/* Projeto (frente 03): um objetivo com etapas em ordem, como um plano simples dentro da área. A frase grande diz a etapa de agora;
   cada etapa se marca na linha e, ao tocar, abre o prazo e o que conta como "cheguei". Novo tem o botão cheio no fim. */
import { CampoDia } from '../../components/CampoDia';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useLoja03 } from '../../blocos/tarefas/loja03';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import * as P from '../../blocos/projetos/regras';
import { mostrarDia } from '../../blocos/tarefas/campos';
import { NaoExiste, Pronta, useItem } from '../../blocos/tarefas/telaItem';
import { Acao, Botao, Campo, Desfazer, Frase, Item, Marca, Pequena, Secao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { COR } from '../../tema/cores';

/* Projetos juntaram com os objetivos (30/12/2026): o link antigo de um projeto abre o objetivo em que ele virou; "nova" abre o
   objetivo novo à mão, que tem etapas */
export default function ProjetoPronto() {
  const f03 = useLoja03();
  const { id, area } = useLocalSearchParams<{ id: string; area?: string }>();
  const pr = f03.projetos.find(p => p.id === id);
  if (id === 'nova') return <Redirect href={{ pathname: '/plano/editar', params: area ? { area } : {} }} />;
  if (pr?.virou) return <Redirect href={`/plano/${pr.virou}`} />;
  return <Pronta>{(id, area) => <ProjetoTela key={id} id={id} area={area} />}</Pronta>;
}

function ProjetoTela({ id, area }: { id: string; area: string | null }) {
  const dia = hoje();
  const it = useItem('projetos', id, () => P.novo('', [], { area }));
  const p = it.x;
  const [etapa, setEtapa] = useState('');
  const [aberta, setAberta] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [apagado, setApagado] = useState<P.Projeto | null>(null);

  if (apagado)
    return (
      <Tela voltar={it.voltar} estreito>
        <Titulo>Projeto apagado</Titulo>
        <Desfazer texto={`"${apagado.nome}" apagado`} onDesfazer={() => (it.restaurar(apagado), setApagado(null))} onFim={() => router.back()} />
      </Tela>
    );
  if (it.some) return <NaoExiste texto="Este projeto não existe mais" />;

  const agora = P.atual(p);
  const criar = () => {
    if (!p.nome.trim()) return setErro('Dê um nome ao projeto, como "Mudar de emprego".');
    it.criar({ ...p, nome: p.nome.trim() });
    router.back();
  };

  return (
    <Tela voltar={it.voltar} estreito>
      <Titulo sobre={it.area?.nome ?? 'Projeto'} ponto={it.area?.cor}>
        {it.salvo ? p.nome || 'Projeto' : 'Novo projeto'}
      </Titulo>
      {it.salvo && p.etapas.length ? (
        <Frase>
          {agora ? (
            <>
              {P.textoProgresso(p)}: <Marca>{agora.nome}</Marca>.
            </>
          ) : (
            <Marca>Pronto. Todas as etapas feitas.</Marca>
          )}
        </Frase>
      ) : null}
      <Campo rotulo="Nome" value={p.nome} onChangeText={x => (it.mudar({ ...p, nome: x }), setErro(''))} placeholder="Ex.: Mudar de emprego" maxLength={120} autoFocus={!it.salvo} erro={erro} />

      <Secao>Etapas</Secao>
      {p.etapas.map((e, i) => (
        <View key={e.id}>
          <Item
            titulo={e.nome}
            detalhe={[e.prazo ? `até ${mostrarDia(e.prazo).slice(0, 5)}` : null, e.cheguei].filter(Boolean).join(' · ') || undefined}
            feito={!!e.feita}
            onMarcar={() => it.mudar(P.marcarEtapa(p, e.id, dia))}
            onAbrir={() => setAberta(aberta === e.id ? null : e.id)}
          />
          {aberta === e.id ? (
            <View className="mb-3">
              <CampoDia rotulo="Prazo (opcional)" dia={e.prazo ?? null} semDia="Sem prazo" onDia={d => it.mudar(P.mudarEtapa(p, e.id, { prazo: d }))} />
              <Campo rotulo="O que conta como cheguei (opcional)" defaultValue={e.cheguei ?? ''} onChangeText={x => it.mudar(P.mudarEtapa(p, e.id, { cheguei: x.trim() || null }))} placeholder="3 entrevistas marcadas" maxLength={120} />
              <View className="flex-row items-center gap-2">
                <Pressable onPress={() => it.mudar(P.moverEtapa(p, e.id, -1))} disabled={i === 0} accessibilityRole="button" accessibilityLabel={`Subir ${e.nome}`} className="min-h-toque min-w-toque items-center justify-center active:opacity-70">
                  <ArrowUp size={20} color={i === 0 ? COR.fraco : COR.texto} />
                </Pressable>
                <Pressable onPress={() => it.mudar(P.moverEtapa(p, e.id, 1))} disabled={i === p.etapas.length - 1} accessibilityRole="button" accessibilityLabel={`Descer ${e.nome}`} className="min-h-toque min-w-toque items-center justify-center active:opacity-70">
                  <ArrowDown size={20} color={i === p.etapas.length - 1 ? COR.fraco : COR.texto} />
                </Pressable>
                <Pequena onPress={() => (setAberta(null), it.mudar(P.semEtapa(p, e.id)))} rotulo={`Tirar a etapa ${e.nome}`}>
                  Tirar a etapa
                </Pequena>
              </View>
            </View>
          ) : null}
        </View>
      ))}
      <View className="min-h-[56px] flex-row items-center gap-3">
        <Plus size={20} color={COR.apagado} strokeWidth={2} />
        <TextInput
          value={etapa}
          onChangeText={setEtapa}
          onSubmitEditing={() => (it.mudar(P.comEtapa(p, etapa)), setEtapa(''))}
          blurOnSubmit={false}
          placeholder={p.etapas.length ? 'Adicionar uma etapa' : 'A primeira etapa, como "Atualizar o currículo"'}
          placeholderTextColor={COR.apagado}
          returnKeyType="done"
          accessibilityLabel="Adicionar uma etapa"
          className="flex-1 py-3 text-texto"
          style={{ fontSize: 17 }}
        />
      </View>

      <View className="mt-6 gap-2">
        {it.salvo ? (
          <>
            <Acao ir onPress={() => router.push({ pathname: '/conversa', params: { sugestao: `Me ajude a dividir o projeto "${p.nome}" em etapas pequenas`, ...(p.area ? { area: p.area } : null) } })}>
              Dividir em etapas com o Nivo
            </Acao>
            <Acao onPress={() => (it.mudar({ ...p, arquivado: !p.arquivado }), router.back())}>{p.arquivado ? 'Tirar do arquivo' : 'Arquivar'}</Acao>
            <Acao perigo onPress={() => setApagado(it.apagar() ?? null)}>Apagar</Acao>
          </>
        ) : (
          <Botao onPress={criar}>Criar projeto</Botao>
        )}
      </View>
    </Tela>
  );
}
