/* "Em qual área?": a escolha da área de um plano, em linhas de texto (Caderno). A escolhida em negrito com o marca-texto.
   Sem área nenhuma ainda, o campo cria a primeira ali mesmo. Usada ao começar um plano (conversa e página do plano) e ao mudar de área. */
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useLoja } from '../dados/loja';
import { COR } from '../tema/cores';
import { CORES_AREA } from '../tema/useCores';
import { Acao, Escolha, Secao } from './ui';

/* valor NOVA = a área nova que o Nivo sugeriu (sugerida), ainda não criada: quem chama cria ao começar o plano */
export const NOVA = '__nova__';

/* titulo null = sem o rótulo (a tela já pergunta "Em qual área?" no título) */
export function EscolherArea({ valor, onEscolher, sugerida, titulo = 'Em qual área?' }: { valor?: string; onEscolher: (area: string) => void; sugerida?: string; titulo?: string | null }) {
  const { areas, criarArea } = useLoja();
  const [nova, setNova] = useState(areas.length === 0 && !sugerida);
  const [nome, setNome] = useState('');
  const criar = () => {
    if (!nome.trim()) return;
    const a = criarArea(nome, CORES_AREA[areas.length % 4].k);
    onEscolher(a.id);
    setNome('');
    setNova(false);
  };
  return (
    <View accessibilityRole="radiogroup">
      {titulo ? <Secao>{titulo}</Secao> : null}
      {sugerida ? (
        <Escolha ativa={valor === NOVA} onPress={() => onEscolher(NOVA)}>
          {`${sugerida} (nova)`}
        </Escolha>
      ) : null}
      {areas.map(a => (
        <Escolha key={a.id} ativa={valor === a.id} onPress={() => onEscolher(a.id)}>
          {a.nome}
        </Escolha>
      ))}
      {nova ? (
        <View className="min-h-[52px] flex-row items-center gap-3">
          <TextInput
            value={nome}
            onChangeText={setNome}
            onSubmitEditing={criar}
            placeholder={areas.length ? 'Nome da área nova' : 'Dê um nome, como Saúde ou Estudo'}
            placeholderTextColor={COR.apagado}
            returnKeyType="done"
            accessibilityLabel="Nome da área nova"
            className="flex-1 rounded-2xl bg-fraco px-4 py-3 text-texto"
            style={{ fontSize: 17 }}
            maxLength={40}
          />
          <Acao onPress={criar}>Criar</Acao>
        </View>
      ) : (
        <Acao mais onPress={() => setNova(true)}>
          Nova área
        </Acao>
      )}
      {areas.length === 0 && !sugerida && titulo ? <Text className="mt-1 text-[15px] text-apagado">As áreas guardam seus planos: Saúde, Estudo, Leitura…</Text> : null}
    </View>
  );
}
