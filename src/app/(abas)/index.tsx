import { Text, View } from 'react-native';
import { CartaoVaga } from '../../components/CartaoVaga';
import { Instalar } from '../../components/Instalar';
import { Botao, Cartao, Secao, Tela } from '../../components/ui';
import { AREA, COMPETENCIAS, VAGAS } from '../../dados/exemplos';
import { aprovado, useProgresso } from '../../dados/progresso';

export default function Inicio() {
  const { nome, tentativas, candidaturas } = useProgresso();
  const provadas = COMPETENCIAS.filter(c => aprovado(tentativas[c.id])).length;

  return (
    <Tela>
      <Instalar />
      <View className="mb-6 mt-2">
        <Text className="text-sm font-semibold uppercase tracking-widest text-nivel">Nivo · {AREA}</Text>
        <Text className="mt-2 text-4xl font-bold leading-tight text-texto">
          {nome ? `Oi, ${nome}.` : 'Estude grátis. Prove o que sabe. Candidate-se.'}
        </Text>
        <Text className="mt-3 text-base leading-6 text-apagado">
          Cada vaga mostra endereço e salário e traz cursos gratuitos. Passou nas provas, a candidatura libera, e toda candidatura recebe
          resposta.
        </Text>
      </View>

      <Cartao destaque>
        <Text className="text-base text-apagado">Seu nível</Text>
        <Text className="mt-1 text-3xl font-bold text-texto">
          {provadas} de {COMPETENCIAS.length} competências
        </Text>
        <Text className="mt-1 text-base text-apagado">
          {candidaturas.length === 0 ? 'Nenhuma candidatura ainda.' : `${candidaturas.length} candidatura(s) enviada(s).`}
        </Text>
        <View className="mt-4 flex-row flex-wrap gap-3">
          <Botao href="/vagas">Ver vagas</Botao>
          <Botao href="/aprender" tipo="secundario">
            Só quero aprender
          </Botao>
        </View>
      </Cartao>

      <Secao>Como funciona</Secao>
      {[
        ['1', 'Escolha a vaga', 'Endereço, salário, contrato e o que ela exige, tudo à vista.'],
        ['2', 'Estude de graça', 'Cursos gratuitos para cada competência que a vaga pede.'],
        ['3', 'Faça as provas', 'Já sabe? Pode fazer a prova direto. Tentativas limitadas, com espera entre elas.'],
        ['4', 'Candidate-se', 'Liberado ao passar. A competência fica no seu perfil e vale para outras vagas.'],
      ].map(([n, t, d]) => (
        <View key={n} className="mb-4 flex-row gap-4">
          <Text className="h-9 w-9 overflow-hidden rounded-full bg-cartao text-center text-base font-bold leading-9 text-nivel">{n}</Text>
          <View className="flex-1">
            <Text className="text-base font-semibold text-texto">{t}</Text>
            <Text className="text-base text-apagado">{d}</Text>
          </View>
        </View>
      ))}

      <Secao>Vagas para você</Secao>
      {VAGAS.slice(0, 2).map(v => (
        <CartaoVaga key={v.id} v={v} />
      ))}
    </Tela>
  );
}
