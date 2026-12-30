/* Áreas: as partes da vida que a pessoa organiza (Estudo, Saúde, Leitura…). Cada linha é o nome da área em Bricolage e, embaixo,
   um resumo em cinza com o ponto da cor dela; o › abre a área por dentro (os blocos). No fim, "+ Nova área".
   As áreas organizam, o Hoje executa (Gus, 24/12/2026). Os planos sem área (de antes ou de uma área apagada) ficam em "Sem área". */
import { Link } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Acao, CampoIA, Frase, LinhaBloco, Ponto, Secao, Tela, Titulo } from '../../components/ui';
import { useLoja, visivel } from '../../dados/loja';
import type { Area, Plano } from '../../dados/tipos';
import { TravaAreas } from '../../plus/Trava';
import { cabeArea, usePlano } from '../../plus/plano';
import { COR } from '../../tema/cores';
import { Roda } from '../../components/Roda';

/* o resumo da linha: quantos planos andando e quantos hábitos */
function resumo(a: Area, planos: Plano[]) {
  const da = planos.filter(p => visivel(p) && p.area === a.id && p.status !== 'proposta');
  const ativos = da.filter(p => p.status === 'ativo');
  const habitos = ativos.reduce((s, p) => s + p.habitos.length, 0);
  if (!da.length) return 'Nada ainda';
  return [ativos.length ? `${ativos.length} ${ativos.length === 1 ? 'objetivo' : 'objetivos'}` : 'Sem objetivo andando', habitos ? `${habitos} ${habitos === 1 ? 'hábito' : 'hábitos'}` : null]
    .filter(Boolean)
    .join(' · ');
}

export default function Areas() {
  const { areas, planos } = useLoja();
  const plus = usePlano();
  const todos = planos.filter(p => visivel(p) && p.status !== 'proposta').length;
  const semArea = planos.filter(p => visivel(p) && p.status !== 'proposta' && !areas.some(a => a.id === p.area));
  return (
    <Tela estreito>
      <CampoIA texto="Quero organizar meus estudos…" />
      <Titulo>Áreas</Titulo>

      {areas.length === 0 ? (
        <>
          <Frase>As partes da sua vida, cada uma no seu lugar.</Frase>
          <Text className="-mt-3 mb-5 text-[17px] leading-6 text-apagado">Crie uma área, como Estudo ou Saúde. Os objetivos e hábitos dela vão para o Hoje.</Text>
        </>
      ) : (
        <Roda />
      )}

      {areas.map(a => (
        <Link key={a.id} href={`/area/${a.id}`} asChild>
          <Pressable accessibilityRole="link" className="min-h-[76px] flex-row items-center gap-3 py-3 active:opacity-70">
            <View className="flex-1">
              <Text className="font-titulo text-[24px] font-bold tracking-tight text-texto" numberOfLines={1}>
                {a.nome}
              </Text>
              <View className="mt-0.5 flex-row items-center gap-1.5">
                <Ponto cor={a.cor} />
                <Text className="text-[15px] text-apagado">{resumo(a, planos)}</Text>
              </View>
            </View>
            <ChevronRight size={20} color={COR.apagado} strokeWidth={2} />
          </Pressable>
        </Link>
      ))}

      {/* todos os planos num lugar só: ver, editar à mão ou com o Nivo, apagar */}
      {todos ? (
        <View className="mt-2">
          <LinhaBloco nome="Todos os objetivos" estado={String(todos)} href="/planos" />
        </View>
      ) : null}

      <View className="mt-3">
        {cabeArea(plus, areas.length) ? (
          <Acao href="/area/nova" mais destaque={areas.length === 0}>
            Nova área
          </Acao>
        ) : (
          <TravaAreas />
        )}
      </View>

      {semArea.length ? (
        <>
          <Secao>Sem área</Secao>
          {semArea.map(p => (
            <LinhaBloco key={p.id} nome={p.nome} estado="escolher área" href={`/plano/${p.id}`} />
          ))}
        </>
      ) : null}
    </Tela>
  );
}
