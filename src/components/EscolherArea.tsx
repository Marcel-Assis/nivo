/* "Em qual área?": a escolha da área de um plano, em linhas de texto (Caderno). A escolhida em negrito com o marca-texto.
   Sem área nenhuma ainda, o campo cria a primeira ali mesmo. Usada ao começar um plano (conversa e página do plano) e ao mudar de área.
   Embaixo, as áreas prontas que a pessoa ainda não tem (Saúde, Profissional, Espiritual…; src/dados/areasProntas.ts): um toque cria e escolhe;
   tocar em outra pronta logo depois troca (a que acabou de nascer aqui, ainda vazia, sai). No grátis, só enquanto cabe área (frente 08). */
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useLoja } from '../dados/loja';
import { prontasQueFaltam } from '../dados/areasProntas';
import { cabeArea, usePlano } from '../plus/plano';
import { COR } from '../tema/cores';
import { CORES_AREA } from '../tema/useCores';
import { Acao, Escolha, Ficha, Secao } from './ui';

/* valor NOVA = a área nova que o Nivo sugeriu (sugerida), ainda não criada: quem chama cria ao começar o plano */
export const NOVA = '__nova__';

/* titulo null = sem o rótulo (a tela já pergunta "Em qual área?" no título) */
export function EscolherArea({ valor, onEscolher, sugerida, titulo = 'Em qual área?' }: { valor?: string; onEscolher: (area: string) => void; sugerida?: string; titulo?: string | null }) {
  const { areas, criarArea, apagarArea } = useLoja();
  const plano = usePlano();
  const [nova, setNova] = useState(false);
  const [nome, setNome] = useState('');
  const [criadaAqui, setCriadaAqui] = useState<string | null>(null);
  const troca = !!criadaAqui && valor === criadaAqui;
  const cabe = cabeArea(plano, areas.length - (troca ? 1 : 0));
  const prontas = sugerida ? [] : prontasQueFaltam(areas);
  const tocarPronta = (p: string) => {
    if (troca) apagarArea(criadaAqui!);
    const a = criarArea(p, CORES_AREA[(areas.length - (troca ? 1 : 0)) % 4].k);
    setCriadaAqui(a.id);
    onEscolher(a.id);
  };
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
      {cabe && prontas.length ? (
        <>
          {areas.length ? <Text className="mt-3 text-[15px] text-apagado">Ou comece uma nova:</Text> : null}
          <View className="flex-row flex-wrap gap-x-3">
            {prontas.map(p => (
              <Ficha key={p} onPress={() => tocarPronta(p)}>
                {p}
              </Ficha>
            ))}
          </View>
        </>
      ) : null}
      {!cabe ? null : nova ? (
        <View className="min-h-[52px] flex-row items-center gap-3">
          <TextInput
            value={nome}
            onChangeText={setNome}
            onSubmitEditing={criar}
            placeholder="Nome da área nova"
            placeholderTextColor={COR.apagado}
            returnKeyType="done"
            accessibilityLabel="Nome da área nova"
            className="flex-1 rounded-2xl bg-fraco px-4 py-3 text-texto"
            style={{ fontSize: 17 }}
            maxLength={40}
            autoFocus
          />
          <Acao onPress={criar}>Criar</Acao>
        </View>
      ) : (
        <Acao mais onPress={() => setNova(true)}>
          {prontas.length ? 'Outro nome' : 'Nova área'}
        </Acao>
      )}
    </View>
  );
}
