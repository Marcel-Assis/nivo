import { useVagasDoBanco } from '../../dados/vagasDoBanco';
import { Text, View } from 'react-native';
import { CartaoVaga } from '../../components/CartaoVaga';
import { Instalar } from '../../components/Instalar';
import { Botao, Cartao, Grade, Secao, Selo, Tela, useLargo } from '../../components/ui';
import { AREAS, COMPETENCIAS, VAGAS } from '../../dados/exemplos';
import { aprovado, useProgresso } from '../../dados/progresso';

const PASSOS = [
  ['1', 'Escolha a vaga', 'Endereço, salário, contrato e o que ela exige, tudo à vista.'],
  ['2', 'Estude de graça', 'Cursos gratuitos para cada competência que a vaga pede.'],
  ['3', 'Faça as provas', 'Já sabe? Faça a prova direto. Tentativas limitadas, com espera entre elas.'],
  ['4', 'Candidate-se', 'Liberado ao passar. A competência fica no perfil e vale para outras vagas.'],
];

export default function Inicio() {
  useVagasDoBanco();
  const largo = useLargo();
  const { nome, tentativas, candidaturas } = useProgresso();
  const provadas = COMPETENCIAS.filter(c => aprovado(tentativas[c.id])).length;

  const nivel = (
    <Cartao destaque>
      <Text className="text-base text-apagado">Seu nível</Text>
      <Text className="mt-1 text-3xl font-bold text-texto">
        {provadas} de {COMPETENCIAS.length} competências
      </Text>
      <View className="my-4 h-2 overflow-hidden rounded-full bg-cartao">
        <View className="h-full rounded-full bg-nivel-forte" style={{ width: `${(provadas / COMPETENCIAS.length) * 100}%` }} />
      </View>
      <Text className="text-base text-apagado">
        {candidaturas.length === 0 ? 'Nenhuma candidatura ainda.' : `${candidaturas.length} candidatura(s) enviada(s).`}
      </Text>
      <View className="mt-5 flex-row flex-wrap gap-3">
        <Botao href="/vagas">Ver vagas</Botao>
        <Botao href="/trilhas" tipo="secundario">
          Ver as trilhas
        </Botao>
        <Botao href="/aprender" tipo="secundario">
          Só quero aprender
        </Botao>
      </View>
    </Cartao>
  );

  return (
    <Tela>
      <Instalar />
      <View className={largo ? 'flex-row items-start gap-12' : ''}>
        <View className={largo ? 'flex-1 pt-2' : 'mb-6'}>
          <Text className="text-sm font-semibold uppercase tracking-widest text-nivel-forte">Vagas com cursos gratuitos</Text>
          <Text className={`mt-3 font-bold text-texto ${largo ? 'text-5xl leading-tight' : 'text-4xl leading-tight'}`}>
            {nome ? `Oi, ${nome}. Bora subir de nível?` : 'Estude grátis. Prove o que sabe. Candidate-se.'}
          </Text>
          <Text className="mt-4 max-w-xl text-lg leading-7 text-apagado">
            Cada vaga mostra endereço e salário e traz cursos gratuitos. Passou nas provas, a candidatura libera, e toda candidatura recebe
            resposta.
          </Text>
          <View className="mt-5 flex-row flex-wrap items-center gap-2">
            <Text className="text-sm text-apagado">Áreas:</Text>
            {AREAS.map(a => (
              <Selo key={a.id} cor={a.ativa ? 'nivel' : 'neutro'}>
                {a.ativa ? a.nome : `${a.nome} · em breve`}
              </Selo>
            ))}
          </View>
        </View>
        <View className={largo ? 'w-[400px]' : ''}>{nivel}</View>
      </View>

      <Secao>Como funciona</Secao>
      <View className={largo ? 'flex-row gap-4' : ''}>
        {PASSOS.map(([n, t, d]) => (
          <View key={n} className={`mb-4 rounded-2xl border border-borda bg-cartao p-5 ${largo ? 'flex-1' : 'flex-row gap-4'}`}>
            <Text className="h-9 w-9 overflow-hidden rounded-full bg-nivel text-center text-base font-bold leading-9 text-texto">{n}</Text>
            <View className={largo ? 'mt-3' : 'flex-1'}>
              <Text className="text-base font-semibold text-texto">{t}</Text>
              <Text className="mt-1 text-base text-apagado">{d}</Text>
            </View>
          </View>
        ))}
      </View>

      <Secao>Vagas para você</Secao>
      <Grade>
        {VAGAS.slice(0, 4).map(v => (
          <CartaoVaga key={v.id} v={v} />
        ))}
      </Grade>
    </Tela>
  );
}
