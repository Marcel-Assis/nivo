/* A vaga: no desktop, à esquerda o que ela exige (cursos e provas por competência) e à direita o resumo com salário,
   endereço e o Candidatar-me; no celular, um embaixo do outro. */
import { useConta } from '../../dados/conta';
import { nomeSituacao } from '../../dados/empresa';
import { useVagasDoBanco } from '../../dados/vagasDoBanco';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Building2, ExternalLink, FileText, MapPin } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { CursoLinha } from '../../components/CursoLinha';
import { Botao, Cartao, Secao, Selo, Tela, faixa, useLargo } from '../../components/ui';
import { competencia, cursosDe, vaga } from '../../dados/exemplos';
import { aprovado, melhorNota, useProgresso } from '../../dados/progresso';
import { COR } from '../../tema/cores';

export default function VagaTela() {
  useVagasDoBanco();
  const { id } = useLocalSearchParams<{ id: string }>();
  const largo = useLargo();
  const v = vaga(id);
  const { tentativas, candidaturas, vistas, podeCandidatar, candidatar, marcarVista } = useProgresso();
  const { usuario } = useConta();
  if (!v)
    return (
      <Tela voltar="/vagas">
        <Text className="text-texto">Vaga não encontrada.</Text>
      </Tela>
    );

  const externa = v.origem === 'externa';
  const candidatou = candidaturas.some(c => c.vaga === v.id);
  const faltam = v.exige.filter(c => !aprovado(tentativas[c]));
  /* vaga publicada por empresa (do banco): a candidatura precisa da conta, para a empresa ver o perfil e responder */
  const precisaConta = !externa && !v.exemplo && !usuario;
  const resposta = candidaturas.find(c => c.vaga === v.id);

  const resumo = (
    <Cartao>
      <Text className="text-sm text-apagado">Salário</Text>
      <Text className={`mt-1 font-bold ${v.salario ? 'text-2xl text-texto' : 'text-lg text-apagado'}`}>
        {faixa(v.salario)}
      </Text>
      <View className="my-4 h-px bg-borda" />
      {[
        [MapPin, v.endereco ? `${v.endereco} · ${v.bairro ? `${v.bairro}, ` : ''}${v.cidade}` : `${v.cidade} (endereço não informado pela fonte)`],
        [Building2, `${v.modelo}`],
        [FileText, `${v.contrato}`],
      ].map(([I, t], k) => {
        const Icone = I as typeof MapPin;
        return (
          <View key={k} className="mb-2 flex-row items-start gap-2">
            <Icone size={18} color={COR.apagado} />
            <Text className="flex-1 text-base text-texto">{t as string}</Text>
          </View>
        );
      })}
      <View className="mt-4">
        {externa ? (
          <>
            <Botao onPress={() => { marcarVista(v.id); WebBrowser.openBrowserAsync(v.url!); }}>Ir para a vaga original</Botao>
            <Text className="mt-2 text-center text-sm text-apagado">
              {vistas.includes(v.id) ? 'Você já viu esta vaga. ' : ''}A candidatura é feita no site onde a vaga foi publicada.
            </Text>
          </>
        ) : candidatou ? (
          <View className="rounded-xl bg-nivel-suave p-4">
            <Text className="text-base font-semibold text-texto">Candidatura enviada</Text>
            {resposta?.situacao && resposta.situacao !== 'enviada' ? (
              <>
                <Text className="mt-1 text-base font-semibold text-nivel-forte">{nomeSituacao(resposta.situacao)}</Text>
                {resposta.feedback ? <Text className="mt-1 text-sm text-texto">{resposta.feedback}</Text> : null}
              </>
            ) : (
              <Text className="mt-1 text-sm text-apagado">
                {v.url
                  ? 'Suas provas ficaram registradas.'
                  : 'Você recebe resposta aqui, com o que pode melhorar se não for desta vez.'}
              </Text>
            )}
          </View>
        ) : (
          <>
            {precisaConta ? (
              <Botao href="/entrar">Entre para se candidatar</Botao>
            ) : (
              <Botao desligado={!podeCandidatar(v.id)} onPress={() => candidatar(v.id)}>
                Candidatar-me
              </Botao>
            )}
            <Text className="mt-2 text-center text-sm text-apagado">
              {faltam.length
                ? `Falta passar em: ${faltam.map(c => competencia(c)?.nome).join(', ')}`
                : 'Você passou em todas as provas da vaga.'}
            </Text>
          </>
        )}
      </View>
      {v.url && !externa ? (
        <Pressable onPress={() => WebBrowser.openBrowserAsync(v.url!)} className="mt-4 min-h-toque flex-row items-center justify-center gap-2" accessibilityRole="link">
          <ExternalLink size={16} color={COR.apagado} />
          <Text className="text-sm text-apagado underline">Ver a vaga original{v.fonte ? ` · ${v.fonte}` : ''}</Text>
        </Pressable>
      ) : null}
    </Cartao>
  );

  return (
    <Tela voltar="/vagas">
      <View className="mb-3 flex-row flex-wrap gap-2">
        {externa ? <Selo cor="alerta">Vaga externa</Selo> : <Selo cor="nivel">Vaga do Nivo</Selo>}
        {v.exemplo ? <Selo>Exemplo</Selo> : null}
        <Selo>{v.contrato}</Selo>
        <Selo>{v.modelo}</Selo>
      </View>
      <Text className={`font-bold text-texto ${largo ? 'text-4xl' : 'text-3xl'}`}>{v.titulo}</Text>
      <Text className="mt-1 text-lg text-apagado">
        {v.empresa} · {v.cidade}
      </Text>

      <View className={largo ? 'mt-8 flex-row items-start gap-10' : 'mt-4'}>
        <View className={largo ? 'flex-1' : ''}>
          {externa ? (
            <View className="mb-5 rounded-2xl border border-alerta bg-cartao p-5">
              <Text className="text-base font-semibold text-texto">Esta vaga não foi publicada no Nivo</Text>
              <Text className="mt-1 text-base leading-6 text-apagado">
                Ela veio de {v.fonte ?? 'outro site'}. A empresa não escolheu competências aqui, então as provas não liberam nem mudam
                a candidatura, que é feita direto na vaga original. As competências abaixo são uma sugestão do Nivo, pelo texto da
                vaga, para você chegar mais preparado.
              </Text>
            </View>
          ) : null}
          <Text className="text-lg leading-7 text-texto">{v.descricao}</Text>
          {!largo ? <View className="mt-4">{resumo}</View> : null}

          <Secao>{externa ? 'Para se preparar (sugestão do Nivo)' : 'O que a vaga exige (escolhido pela empresa)'}</Secao>
          {v.exige.map(cid => {
            const c = competencia(cid)!;
            const ts = tentativas[cid];
            const nota = melhorNota(ts);
            const ok = aprovado(ts);
            return (
              <Cartao key={cid} destaque={ok}>
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="flex-1 text-lg font-semibold text-texto">{c.nome}</Text>
                  {ok ? (
                    <Selo cor="nivel">Aprovado</Selo>
                  ) : nota !== null ? (
                    <Selo cor="alerta">{`Melhor nota ${Math.round(nota * 100)}%`}</Selo>
                  ) : (
                    <Selo>A fazer</Selo>
                  )}
                </View>
                <Text className="mt-1 text-base text-apagado">{c.resumo}</Text>
                {!ok ? (
                  <>
                    <Text className="mb-1 mt-4 text-sm font-semibold text-apagado">Cursos gratuitos</Text>
                    {cursosDe(cid).map(curso => (
                      <CursoLinha key={curso.id} curso={curso} />
                    ))}
                    <View className="mt-3 flex-row">
                      <Botao href={`/prova/${cid}`} tipo={externa ? 'secundario' : 'principal'}>
                        {externa ? 'Treinar com a prova' : 'Fazer a prova'}
                      </Botao>
                    </View>
                  </>
                ) : null}
              </Cartao>
            );
          })}
        </View>
        {largo ? <View className="w-[360px]">{resumo}</View> : null}
      </View>
    </Tela>
  );
}
