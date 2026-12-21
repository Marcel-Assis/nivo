/* Uma trilha: as etapas em ordem, cada uma com o motivo, os cursos gratuitos e a prova da competência. */
import { useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { CursoLinha } from '../../components/CursoLinha';
import { Botao, Cartao, Secao, Selo, Tela, Titulo, useLargo } from '../../components/ui';
import { VAGAS, competencia, cursosDe } from '../../dados/exemplos';
import { aprovado, melhorNota, useProgresso } from '../../dados/progresso';
import { EXTRAS_DA_TRILHA, trilha } from '../../dados/trilhas';
import { COR } from '../../tema/cores';

export default function TrilhaTela() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = trilha(id);
  const { tentativas } = useProgresso();
  const largo = useLargo();

  if (!t) return <Tela voltar="/trilhas"><Text className="text-texto">Trilha não encontrada.</Text></Tela>;

  const ids = t.etapas.map(e => e.competencia);
  const feitas = ids.filter(c => aprovado(tentativas[c])).length;
  const proxima = ids.find(c => !aprovado(tentativas[c]));
  /* vagas que pedem só competências desta trilha: ao terminar, dá para se candidatar a elas */
  const vagas = VAGAS.filter(v => v.area === t.area && v.exige.length > 0 && v.exige.every(c => ids.includes(c))).length;

  return (
    <Tela voltar="/trilhas">
      <Titulo sub={t.resumo}>{t.nome}</Titulo>

      <Cartao destaque>
        <Text className="text-base text-apagado">Seu progresso</Text>
        <Text className="mt-1 text-2xl font-bold text-texto">
          {feitas} de {ids.length} etapas provadas
        </Text>
        <View className="my-4 h-2 overflow-hidden rounded-full bg-cartao">
          <View className="h-full rounded-full bg-nivel-forte" style={{ width: `${(feitas / ids.length) * 100}%` }} />
        </View>
        <Text className="text-base text-apagado">Prepara para: {t.cargos.join(', ')}.</Text>
        {vagas > 0 ? (
          <Text className="mt-1 text-base text-apagado">
            {vagas} {vagas === 1 ? 'vaga aberta no site pede' : 'vagas abertas no site pedem'} só competências desta trilha (contando as externas).
          </Text>
        ) : null}
        <View className="mt-4 flex-row flex-wrap gap-3">
          {proxima ? (
            <Botao href={`/prova/${proxima}`}>{`Prova da etapa ${ids.indexOf(proxima) + 1}: ${competencia(proxima)?.nome ?? ''}`}</Botao>
          ) : null}
          <Botao href="/vagas" tipo={proxima ? 'secundario' : 'principal'}>
            Ver vagas
          </Botao>
        </View>
      </Cartao>

      <Secao>Etapas, nesta ordem</Secao>
      {t.etapas.map((e, i) => {
        const c = competencia(e.competencia);
        if (!c) return null;
        const ts = tentativas[c.id];
        const ok = aprovado(ts);
        const nota = melhorNota(ts);
        return (
          <View key={c.id} className="flex-row gap-4">
            <View className="items-center">
              <View className={`h-10 w-10 items-center justify-center rounded-full ${ok ? 'bg-nivel' : 'border border-borda bg-cartao'}`}>
                {ok ? <Check size={20} color={COR.texto} /> : <Text className="text-base font-bold text-texto">{i + 1}</Text>}
              </View>
              {i < t.etapas.length - 1 ? <View className="w-0.5 flex-1 bg-borda" /> : null}
            </View>
            <View className="flex-1">
              <Cartao>
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="flex-1 text-lg font-semibold text-texto">{c.nome}</Text>
                  {ok ? <Selo cor="nivel">Aprovado</Selo> : nota !== null ? <Selo cor="alerta">{`${Math.round(nota * 100)}%`}</Selo> : null}
                </View>
                <Text className="mt-1 text-base text-apagado">{c.resumo}</Text>
                <Text className="mb-3 mt-2 text-base text-texto">
                  <Text className="font-semibold">Por que aqui: </Text>
                  {e.porque}
                </Text>
                {cursosDe(c.id).map(curso => (
                  <CursoLinha key={curso.id} curso={curso} />
                ))}
                <View className={`mt-3 ${largo ? 'self-start' : ''}`}>
                  <Botao href={`/prova/${c.id}`} tipo={ok ? 'secundario' : 'principal'}>
                    {ok ? 'Refazer a prova' : 'Fazer a prova'}
                  </Botao>
                </View>
              </Cartao>
            </View>
          </View>
        );
      })}

      <Secao>Para fechar: a candidatura</Secao>
      <Cartao>
        <Text className="mb-3 text-base text-apagado">Currículo, entrevista e o inglês básico que muita vaga de tecnologia pede. Não têm prova.</Text>
        {EXTRAS_DA_TRILHA.map(curso => (
          <CursoLinha key={curso.id} curso={curso} />
        ))}
        <View className={`mt-4 ${largo ? 'self-start' : ''}`}>
          <Botao href="/programas" tipo="secundario">
            Ver programas de estágio
          </Botao>
        </View>
      </Cartao>
    </Tela>
  );
}
