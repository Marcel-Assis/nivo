/* Evolução: como os planos estão indo, sem sequência que zera (Marcel, 22/12/2026: nada de culpa nem de dias perfeitos).
   Mostra só o que dá para medir com o que a pessoa marcou: dias com algo feito nesta semana e, por plano, quanto do previsto
   nos últimos 7 dias foi feito. Resultado de verdade (peso, nota, km) entra quando o plano tiver indicador próprio. */
import { Text, View } from 'react-native';
import { Botao, CampoIA, Cartao, Secao, Tela, Titulo } from '../../components/ui';
import { diaDaSemana, diaDe, entre, hoje, somarDias, SEMANA_CURTA } from '../../dados/datas';
import { chaveHabito, chaveTarefa, useLoja, visivel } from '../../dados/loja';
import type { Plano } from '../../dados/tipos';

/* previstos e feitos de um plano entre dois dias (inclusive), contando só os dias em que o plano valia */
function placar(p: Plano, de: string, ate: string, feitos: Record<string, number>) {
  let previstos = 0;
  let feitosN = 0;
  for (let dia = de; dia <= ate; dia = somarDias(dia, 1)) {
    const n = entre(p.inicio, dia);
    if (n < 0 || n >= p.semanas * 7) continue;
    for (const h of p.habitos) {
      if (!h.dias.includes(diaDaSemana(dia))) continue;
      previstos++;
      if (chaveHabito(dia, p.id, h.id) in feitos) feitosN++;
    }
    for (const t of p.tarefas) {
      if (somarDias(p.inicio, t.dia) !== dia) continue;
      previstos++;
      if (chaveTarefa(p.id, t.id) in feitos) feitosN++;
    }
  }
  return { previstos, feitos: feitosN };
}

export default function Evolucao() {
  const { planos, feitos } = useLoja();
  const dia = hoje();
  const ativos = planos.filter(p => p.status === 'ativo' && visivel(p));
  /* a semana começa no domingo, como no calendário do celular */
  const inicioSemana = somarDias(dia, -diaDaSemana(dia));
  const semana = Array.from({ length: 7 }, (_, i) => somarDias(inicioSemana, i));
  const diasComFeito = new Set(Object.values(feitos).map(t => diaDe(new Date(t))));
  const ativosSemana = semana.filter(d => diasComFeito.has(d)).length;

  return (
    <Tela estreito>
      <Titulo>Evolução</Titulo>
      <CampoIA texto="Como foi a minha semana?" />

      {ativos.length === 0 && diasComFeito.size === 0 ? (
        <Cartao>
          <Text className="text-xl font-bold text-texto">Aqui aparece o seu progresso</Text>
          <Text className="mb-5 mt-1 text-base text-apagado">Comece um plano e marque o que fizer no Hoje. A Evolução mostra o que está indo bem e o que vale ajustar.</Text>
          <Botao href="/conversa">Pedir um plano</Botao>
        </Cartao>
      ) : (
        <>
          <Cartao destaque>
            <Text className="text-base text-apagado">Dias com algo feito nesta semana</Text>
            <Text className="mt-1 text-3xl font-bold text-texto">
              {ativosSemana} de 7
            </Text>
            <View className="mt-4 flex-row justify-between">
              {semana.map(d => {
                const feito = diasComFeito.has(d);
                const futuro = d > dia;
                return (
                  <View key={d} className="items-center gap-1.5">
                    <View className={`h-8 w-8 items-center justify-center rounded-full ${feito ? 'bg-nivel' : futuro ? 'border border-borda' : 'bg-borda'}`}>
                      <Text className={`text-sm font-semibold ${feito ? 'text-sobre-nivel' : 'text-apagado'}`}>{Number(d.slice(8))}</Text>
                    </View>
                    <Text className={`text-xs ${d === dia ? 'font-semibold text-texto' : 'text-apagado'}`}>{SEMANA_CURTA[diaDaSemana(d)]}</Text>
                  </View>
                );
              })}
            </View>
            <Text className="mt-4 text-sm text-apagado">Um dia sem nada não zera nada. O que conta é voltar.</Text>
          </Cartao>

          {ativos.length ? (
            <>
              <Secao>Planos nos últimos 7 dias</Secao>
              <View className="overflow-hidden rounded-2xl border border-borda bg-cartao">
                {ativos.map((p, n) => {
                  const { previstos, feitos: f } = placar(p, somarDias(dia, -6), dia, feitos);
                  const semana = Math.min(p.semanas, Math.floor(entre(p.inicio, dia) / 7) + 1);
                  return (
                    <View key={p.id} className={`px-4 py-3 ${n ? 'border-t border-borda' : ''}`}>
                      <View className="flex-row items-baseline justify-between gap-3">
                        <Text className="flex-1 text-base font-semibold text-texto" numberOfLines={1}>
                          {p.nome}
                        </Text>
                        <Text className="text-base text-texto">{previstos ? `${f} de ${previstos}` : '—'}</Text>
                      </View>
                      <Text className="text-sm text-apagado">
                        Semana {semana} de {p.semanas}
                        {previstos ? '' : ' · nada previsto nesses dias'}
                      </Text>
                      {previstos ? (
                        <View className="mt-2 h-1.5 overflow-hidden rounded-full bg-borda">
                          <View className="h-full rounded-full bg-nivel" style={{ width: `${(f / previstos) * 100}%` }} />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
              <Text className="mt-2 text-sm text-apagado">Fazer o previsto não é o mesmo que chegar lá: quando o plano tiver uma medida (km, peso, nota), ela aparece aqui.</Text>
            </>
          ) : null}
        </>
      )}
    </Tela>
  );
}
