/* Busca de candidatos (empresa -> candidato), só para empresa verificada e só de quem marcou "Aceito ser encontrado".
   Marcel 20/12/2026. O contato é por mensagem dentro do Nivo (BotaoChamar); o e-mail do candidato nunca aparece aqui. */
import { useEffect, useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { avaliar, CartaoCandidato } from '../../components/CartaoCandidato';
import { useEmpresa } from '../../components/AreaEmpresa';
import { BotaoChamar } from '../../components/BotaoChamar';
import { Ficha, Secao, Tela, Titulo } from '../../components/ui';
import { buscarCandidatos, type Candidato } from '../../dados/empresa';
import { COMPETENCIAS } from '../../dados/exemplos';
import { COR } from '../../tema/cores';

const semAcento = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Buscar() {
  const { empresa } = useEmpresa();
  const [todos, setTodos] = useState<Candidato[] | null>(null);
  const [comps, setComps] = useState<string[]>([]);
  const [cidade, setCidade] = useState('');
  useEffect(() => {
    if (empresa?.verificada) buscarCandidatos().then(setTodos, () => setTodos([]));
  }, [empresa]);

  const lista = useMemo(
    () =>
      (todos ?? [])
        .filter(c => comps.every(x => c.provas.some(p => p.competencia === x && p.aprovado)))
        .filter(c => !cidade.trim() || semAcento(c.cidade ?? '').includes(semAcento(cidade.trim())))
        .sort((a, b) => avaliar(b, comps).pontos - avaliar(a, comps).pontos),
    [todos, comps, cidade],
  );

  if (!empresa?.verificada)
    return (
      <Tela voltar="/empresa" estreito>
        <Titulo>Buscar candidatos</Titulo>
        <Text className="text-base text-apagado">A busca libera depois que a equipe do Nivo verificar a sua empresa.</Text>
      </Tela>
    );

  return (
    <Tela voltar="/empresa">
      <Titulo sub="Só aparecem pessoas que aceitaram ser encontradas. O contato é por mensagem no Nivo, sem ver o e-mail nem o telefone delas.">Buscar candidatos</Titulo>
      <Text className="mb-2 text-base text-apagado">Aprovado em</Text>
      <View className="mb-4 flex-row flex-wrap gap-2">
        {COMPETENCIAS.map(c => (
          <Ficha key={c.id} ativa={comps.includes(c.id)} onPress={() => setComps(x => (x.includes(c.id) ? x.filter(y => y !== c.id) : [...x, c.id]))}>
            {c.nome}
          </Ficha>
        ))}
      </View>
      <TextInput
        value={cidade}
        onChangeText={setCidade}
        placeholder="Cidade"
        placeholderTextColor={COR.apagado}
        accessibilityLabel="Filtrar por cidade"
        className="mb-2 min-h-toque max-w-md rounded-2xl border border-borda bg-cartao px-4 py-3 text-texto"
        style={{ fontSize: 17 }}
      />
      <Secao>{todos === null ? 'Carregando…' : `${lista.length} ${lista.length === 1 ? 'pessoa' : 'pessoas'}`}</Secao>
      {lista.map((c, i) => (
        <CartaoCandidato key={c.usuario} c={c} exige={comps} posicao={i + 1}>
          <BotaoChamar candidato={c.usuario} />
        </CartaoCandidato>
      ))}
    </Tela>
  );
}
