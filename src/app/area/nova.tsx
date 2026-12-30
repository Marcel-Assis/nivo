/* Nova área (ou Editar, com ?id=): o nome e uma das 4 cores (Céu, Pêssego, Menta, Lilás), escolhidas em linhas de texto, a escolhida
   em negrito com o marca-texto. O botão cheio só no fim. Na edição, "Apagar área" com Desfazer: os planos dela vão para "Sem área". */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Acao, Botao, Campo, Desfazer, Escolha, Ficha, Secao, Tela, Titulo } from '../../components/ui';
import { useLoja } from '../../dados/loja';
import type { Area } from '../../dados/tipos';
import { CORES_AREA, type CorArea } from '../../tema/useCores';
import { TravaAreas } from '../../plus/Trava';
import { cabeArea, usePlano } from '../../plus/plano';
import { prontasQueFaltam } from '../../dados/areasProntas';


export default function NovaArea() {
  const { id, nome: sugerido } = useLocalSearchParams<{ id?: string; nome?: string }>();
  const { areas, criarArea, mudarArea, apagarArea, restaurarArea } = useLoja();
  const atual = areas.find(a => a.id === id);
  const [nome, setNome] = useState(atual?.nome ?? sugerido ?? '');
  const [cor, setCor] = useState<CorArea>(atual?.cor ?? CORES_AREA[areas.length % 4].k);
  const [erro, setErro] = useState('');
  const [apagada, setApagada] = useState<{ area: Area; planos: string[] } | null>(null);
  const plus = usePlano();

  /* frente 08: no grátis, 8 áreas (Roda da Vida, 30/12/2026); chegou aqui por um link com todas já criadas, mostra o que o Plus libera */
  if (!atual && !cabeArea(plus, areas.length))
    return (
      <Tela voltar="/areas" estreito>
        <Titulo>Nova área</Titulo>
        <TravaAreas />
      </Tela>
    );

  const salvar = () => {
    if (!nome.trim()) return setErro('Dê um nome à área, como Estudo ou Saúde.');
    if (atual) {
      mudarArea(atual.id, { nome, cor });
      router.back();
    } else {
      const a = criarArea(nome, cor);
      router.replace(`/area/${a.id}`);
    }
  };

  return (
    <Tela voltar="/areas" estreito>
      <Titulo>{atual ? 'Editar área' : 'Nova área'}</Titulo>
      <Campo
        rotulo="Nome"
        value={nome}
        onChangeText={t => {
          setNome(t);
          setErro('');
        }}
        placeholder={`Ex.: ${prontasQueFaltam(areas)[0] ?? 'Estudo'}`}
        maxLength={40}
        autoFocus={!atual}
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erro}
      />
      {/* as áreas prontas (Marcel, 27/12/2026): um toque põe o nome */}
      {!atual && prontasQueFaltam(areas).length ? (
        <View className="-mt-2 mb-2 flex-row flex-wrap gap-x-3">
          {prontasQueFaltam(areas).map(p => (
            <Ficha key={p} ativa={nome === p} onPress={() => (setNome(p), setErro(''))}>
              {p}
            </Ficha>
          ))}
        </View>
      ) : null}
      <Secao>Cor</Secao>
      <View accessibilityRole="radiogroup">
        {CORES_AREA.map(c => (
          <Escolha key={c.k} ativa={cor === c.k} onPress={() => setCor(c.k)} ponto={c.k}>
            {c.nome}
          </Escolha>
        ))}
      </View>
      <View className="mt-6">
        <Botao onPress={salvar}>{atual ? 'Salvar' : 'Criar área'}</Botao>
      </View>
      {atual && !apagada ? (
        <View className="mt-4">
          <Acao
            perigo
            onPress={() => {
              const r = apagarArea(atual.id);
              if (r) setApagada(r);
            }}
          >
            Apagar área
          </Acao>
        </View>
      ) : null}
      {apagada ? (
        <Desfazer
          texto="Área apagada. Os objetivos foram para Sem área."
          onDesfazer={() => {
            restaurarArea(apagada);
            setApagada(null);
          }}
          onFim={() => router.replace('/areas')}
        />
      ) : null}
    </Tela>
  );
}
