import { Text, View } from 'react-native';
import { competencia, type Vaga } from '../dados/exemplos';
import { aprovado, useProgresso } from '../dados/progresso';
import { niveisDe } from '../dados/senioridade';
import { Cartao, Selo, faixa } from './ui';

export function CartaoVaga({ v }: { v: Vaga }) {
  const { tentativas, candidaturas, vistas } = useProgresso();
  const feitas = v.exige.filter(c => aprovado(tentativas[c])).length;
  const candidatou = v.origem === 'nivo' && candidaturas.some(c => c.vaga === v.id);
  const vista = v.origem === 'externa' && vistas.includes(v.id);
  return (
    <Cartao href={`/vaga/${v.id}`}>
      <View className="mb-2 flex-row flex-wrap gap-2">
        {v.origem === 'externa' ? <Selo cor="alerta">Vaga externa</Selo> : <Selo cor="nivel">Vaga do Nivo</Selo>}
        {v.exemplo ? <Selo>Exemplo</Selo> : null}
        {niveisDe(v)
          .filter(n => n !== 'Não informado' && n !== v.contrato)
          .map(n => (
            <Selo key={n}>{n}</Selo>
          ))}
        <Selo>{v.contrato}</Selo>
        <Selo>{v.modelo}</Selo>
        {candidatou ? <Selo cor="nivel">Candidatura enviada</Selo> : null}
        {vista ? <Selo>Visto</Selo> : null}
      </View>
      <Text className="text-lg font-semibold text-texto">{v.titulo}</Text>
      <Text className="text-base text-apagado">
        {v.empresa} · {v.bairro ? `${v.bairro}, ` : ''}{v.cidade}
      </Text>
      <Text className={`mt-2 text-base font-semibold ${v.salario ? 'text-texto' : 'text-apagado'}`}>
        {faixa(v.salario)}
      </Text>
      <Text className="mt-2 text-sm text-apagado">
        {v.origem === 'externa'
          ? `Para se preparar (sugestão do Nivo): ${v.exige.map(c => competencia(c)?.nome).join(', ')}`
          : `Provas: ${feitas} de ${v.exige.length} · ${v.exige.map(c => competencia(c)?.nome).join(', ')}`}
      </Text>
      {v.fonte ? <Text className="mt-1 text-xs text-apagado">Publicada em: {v.fonte}</Text> : null}
    </Cartao>
  );
}
