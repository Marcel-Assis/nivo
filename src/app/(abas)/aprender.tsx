import { Text, View } from 'react-native';
import { Botao, Cartao, Grade, Selo, Tela, Titulo } from '../../components/ui';
import { COMPETENCIAS, cursosDe } from '../../dados/exemplos';
import { aprovado, melhorNota, useProgresso } from '../../dados/progresso';
import { CursoLinha } from '../../components/CursoLinha';

export default function Aprender() {
  const { tentativas } = useProgresso();
  return (
    <Tela>
      <Titulo sub="Estude sem vaga em vista. Cada competência tem cursos gratuitos e uma prova.">Aprender</Titulo>
      <Grade>
      {COMPETENCIAS.map(c => {
        const ts = tentativas[c.id];
        const nota = melhorNota(ts);
        return (
          <Cartao key={c.id}>
            <View className="flex-row items-center justify-between gap-2">
              <Text className="flex-1 text-lg font-semibold text-texto">{c.nome}</Text>
              {aprovado(ts) ? <Selo cor="nivel">Aprovado</Selo> : nota !== null ? <Selo cor="alerta">{Math.round(nota * 100)}%</Selo> : null}
            </View>
            <Text className="mb-3 mt-1 text-base text-apagado">{c.resumo}</Text>
            {cursosDe(c.id).map(curso => (
              <CursoLinha key={curso.id} curso={curso} />
            ))}
            <View className="mt-3">
              <Botao href={`/prova/${c.id}`} tipo={aprovado(ts) ? 'secundario' : 'principal'}>
                {aprovado(ts) ? 'Refazer a prova' : 'Fazer a prova'}
              </Botao>
            </View>
          </Cartao>
        );
      })}
      </Grade>
    </Tela>
  );
}
