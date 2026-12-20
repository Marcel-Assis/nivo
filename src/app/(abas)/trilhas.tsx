/* Trilhas: os roadmaps de cada área até a primeira vaga (src/dados/trilhas.ts). */
import { Text, View } from 'react-native';
import { Cartao, Grade, Selo, Tela, Titulo } from '../../components/ui';
import { competencia } from '../../dados/exemplos';
import { aprovado, useProgresso } from '../../dados/progresso';
import { TRILHAS } from '../../dados/trilhas';

export default function Trilhas() {
  const { tentativas } = useProgresso();
  return (
    <Tela>
      <Titulo sub="O caminho de cada área até a primeira vaga, na ordem de estudo e com cursos gratuitos. Passou na prova de uma etapa, a competência vai para o seu perfil e vale em todas as trilhas e vagas.">
        Trilhas
      </Titulo>
      <Grade>
        {TRILHAS.map(t => {
          const feitas = t.etapas.filter(e => aprovado(tentativas[e.competencia])).length;
          const total = t.etapas.length;
          return (
            <Cartao key={t.id} href={`/trilha/${t.id}`} destaque={feitas === total}>
              <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 text-lg font-semibold text-texto">{t.nome}</Text>
                {feitas === total ? <Selo cor="nivel">Concluída</Selo> : feitas > 0 ? <Selo>{`${feitas} de ${total}`}</Selo> : null}
              </View>
              <Text className="mt-1 text-base text-apagado">{t.resumo}</Text>
              <Text className="mt-3 text-sm text-apagado">
                {t.etapas.map((e, i) => `${i + 1}. ${competencia(e.competencia)?.nome ?? e.competencia}`).join('  ·  ')}
              </Text>
              <View className="mt-4 h-2 overflow-hidden rounded-full bg-fundo">
                <View className="h-full rounded-full bg-nivel-forte" style={{ width: `${(feitas / total) * 100}%` }} />
              </View>
              <Text className="mt-3 text-sm text-apagado">Prepara para: {t.cargos.join(', ')}</Text>
            </Cartao>
          );
        })}
      </Grade>
    </Tela>
  );
}
