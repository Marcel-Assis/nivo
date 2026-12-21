import { useVagasDoBanco } from '../../dados/vagasDoBanco';
import { Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { CartaoVaga } from '../../components/CartaoVaga';
import { Botao, Cartao, Ficha, Grade, Secao, Tela, Titulo } from '../../components/ui';
import { COLETADO_EM, COMPETENCIAS, VAGAS_EXTERNAS, VAGAS_NIVO } from '../../dados/exemplos';
import { NIVEIS, niveisDe } from '../../dados/senioridade';
import { COR } from '../../tema/cores';

/* Duas partes, para ninguém confundir (Marcel, 20/12/2026): as vagas do Nivo, em que a empresa escolhe as competências e a
   candidatura libera com as provas, e as externas, trazidas pelo bot de outros sites, com candidatura direto na original.
   As externas são muitas: busca, filtros (nível, modelo, cidade, competência) e 20 por vez.
   O nível é lido do título (src/dados/senioridade.ts); o filtro aceita mais de um, como Estágio e Júnior juntos. */
const POR_VEZ = 20;
const MODELOS = ['Remoto', 'Híbrido', 'Presencial'] as const;
const sem = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const CIDADES = (() => {
  const n = new Map<string, number>();
  VAGAS_EXTERNAS.forEach(v => v.cidades?.forEach(c => n.set(c, (n.get(c) ?? 0) + 1)));
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c]) => c);
})();
/* o nível de cada externa, calculado uma vez; só aparecem os níveis que têm vaga, com a contagem */
const NIVEL_DE = new Map(VAGAS_EXTERNAS.map(v => [v.id, niveisDe(v)]));
const NIVEIS_USADOS = NIVEIS.map(n => [n, VAGAS_EXTERNAS.filter(v => NIVEL_DE.get(v.id)?.includes(n)).length] as const).filter(([, q]) => q > 0);
const COMPETENCIAS_USADAS = COMPETENCIAS.filter(c => VAGAS_EXTERNAS.some(v => v.exige.includes(c.id)));

export default function Vagas() {
  useVagasDoBanco();
  const [busca, setBusca] = useState('');
  const [niveis, setNiveis] = useState<string[]>([]);
  const [modelo, setModelo] = useState<string | null>(null);
  const [cidade, setCidade] = useState<string | null>(null);
  const [comp, setComp] = useState<string | null>(null);
  const [mostrar, setMostrar] = useState(POR_VEZ);

  const filtradas = useMemo(() => {
    const b = sem(busca.trim());
    return VAGAS_EXTERNAS.filter(
      v =>
        (!b || sem(`${v.titulo} ${v.empresa}`).includes(b)) &&
        (!niveis.length || NIVEL_DE.get(v.id)?.some(n => niveis.includes(n))) &&
        (!modelo || v.modelo === modelo) &&
        (!cidade || v.cidades?.includes(cidade)) &&
        (!comp || v.exige.includes(comp)),
    );
  }, [busca, niveis, modelo, cidade, comp]);

  const trocar = <T,>(set: (x: T | null) => void, atual: T | null, novo: T) => {
    set(atual === novo ? null : novo);
    setMostrar(POR_VEZ);
  };
  const algumFiltro = !!(busca || niveis.length || modelo || cidade || comp);

  return (
    <Tela>
      <Titulo sub="Aqui ninguém paga para aparecer primeiro.">Vagas</Titulo>

      <Secao>Vagas do Nivo</Secao>
      <Text className="-mt-1 mb-4 max-w-3xl text-base text-apagado">
        A empresa escolheu as competências e ligou cada uma aos cursos gratuitos. Passou nas provas, a candidatura libera, e toda
        candidatura recebe resposta.
      </Text>
      <Grade>
        {VAGAS_NIVO.map(v => (
          <CartaoVaga key={v.id} v={v} />
        ))}
      </Grade>

      <Cartao destaque>
        <Text className="text-lg font-semibold text-texto">Procurando estágio ou a primeira vaga?</Text>
        <Text className="mt-1 max-w-3xl text-base text-apagado">
          A maioria das vagas de entrada em tecnologia abre nos programas de estágio das empresas, uma vez por ano. Juntamos os principais,
          com o link oficial e a época de inscrição.
        </Text>
        <View className="mt-4 flex-row">
          <Botao href="/programas">Ver programas de estágio</Botao>
        </View>
      </Cartao>

      <Secao>Vagas de outros sites</Secao>
      <Text className="-mt-1 mb-4 max-w-3xl text-base text-apagado">
        {VAGAS_EXTERNAS.length
          ? `Trazidas de outros sites${COLETADO_EM ? `, em ${new Date(COLETADO_EM).toLocaleDateString('pt-BR')}` : ''}. Não foram publicadas no Nivo: a candidatura é feita no site original, as competências são só sugestão para você se preparar e nem toda empresa informa o salário.`
          : 'Ainda não há vagas de outros sites. Elas aparecem aqui quando o bot de vagas rodar.'}
      </Text>

      {VAGAS_EXTERNAS.length ? (
        <View className="mb-5 gap-3">
          <View className="min-h-toque max-w-xl flex-row items-center gap-2 rounded-2xl border border-borda bg-cartao px-4">
            <Search size={18} color={COR.apagado} />
            <TextInput
              value={busca}
              onChangeText={t => {
                setBusca(t);
                setMostrar(POR_VEZ);
              }}
              placeholder="Buscar por cargo ou empresa"
              placeholderTextColor={COR.apagado}
              className="flex-1 py-3 text-texto"
              style={{ fontSize: 17 }}
              accessibilityLabel="Buscar vagas de outros sites"
            />
          </View>
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="w-28 text-sm font-semibold text-apagado">Nível</Text>
            {NIVEIS_USADOS.map(([n, q]) => (
              <Ficha
                key={n}
                ativa={niveis.includes(n)}
                onPress={() => {
                  setNiveis(a => (a.includes(n) ? a.filter(x => x !== n) : [...a, n]));
                  setMostrar(POR_VEZ);
                }}
              >
                {`${n} (${q})`}
              </Ficha>
            ))}
          </View>
          {[
            ['Modelo', MODELOS.map(m => [m, m] as const), modelo, setModelo],
            ['Cidade', CIDADES.map(c => [c, c] as const), cidade, setCidade],
            ['Competência', COMPETENCIAS_USADAS.map(c => [c.id, c.nome] as const), comp, setComp],
          ].map(([rotulo, opcoes, atual, set]) => (
            <View key={rotulo as string} className="flex-row flex-wrap items-center gap-2">
              <Text className="w-28 text-sm font-semibold text-apagado">{rotulo as string}</Text>
              {(opcoes as readonly (readonly [string, string])[]).map(([id, nome]) => (
                <Ficha key={id} ativa={atual === id} onPress={() => trocar(set as (x: string | null) => void, atual as string | null, id)}>
                  {nome}
                </Ficha>
              ))}
            </View>
          ))}
          <View className="flex-row items-center gap-3">
            <Text className="text-sm text-apagado">
              {filtradas.length === 1 ? '1 vaga' : `${filtradas.length} vagas`}
              {algumFiltro ? ' com estes filtros' : ''}
            </Text>
            {algumFiltro ? (
              <Ficha
                onPress={() => {
                  setBusca('');
                  setNiveis([]);
                  setModelo(null);
                  setCidade(null);
                  setComp(null);
                  setMostrar(POR_VEZ);
                }}
              >
                Limpar filtros
              </Ficha>
            ) : null}
          </View>
        </View>
      ) : null}

      <Grade>
        {filtradas.slice(0, mostrar).map(v => (
          <CartaoVaga key={v.id} v={v} />
        ))}
      </Grade>
      {filtradas.length > mostrar ? (
        <View className="mt-2 flex-row justify-center">
          <Botao tipo="secundario" onPress={() => setMostrar(m => m + POR_VEZ)}>
            {`Mostrar mais (${filtradas.length - mostrar} restantes)`}
          </Botao>
        </View>
      ) : null}
    </Tela>
  );
}
