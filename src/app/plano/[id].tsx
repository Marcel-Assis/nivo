/* A página de um plano: hábitos, tarefas (com data), rotina e dicas. Pausar, retomar, terminar e apagar ficam no fim;
   apagar tem Desfazer em vez de pedir confirmação. */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Botao, Cartao, Desfazer, Escada, Marcar, Secao, Tela } from '../../components/ui';
import { curto, diasPorExtenso, entre, hoje, somarDias } from '../../dados/datas';
import { chaveTarefa, useLoja } from '../../dados/loja';
import { medidaDe, valor } from '../../dados/medidas';
import type { Plano } from '../../dados/tipos';
import { COR } from '../../tema/cores';
import { corDoPlano } from '../../tema/useCores';

export default function PaginaPlano() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { planos, feitos, aceitar, mudarStatus, apagar, restaurar, alternar } = useLoja();
  const [apagado, setApagado] = useState<Plano | null>(null);
  const p = planos.find(x => x.id === id);

  if (!p)
    return (
      <Tela voltar="/planos" estreito>
        {apagado ? (
          <Desfazer texto="Plano apagado" onDesfazer={() => (restaurar(apagado), setApagado(null))} onFim={() => router.replace('/planos')} />
        ) : (
          <Text className="text-base text-apagado">Este plano não existe mais.</Text>
        )}
      </Tela>
    );

  const fim = somarDias(p.inicio, p.semanas * 7 - 1);
  const semana = Math.min(p.semanas, Math.floor(entre(p.inicio, hoje()) / 7) + 1);

  return (
    <Tela voltar="/planos" estreito>
      <View className={`mb-2 rounded-3xl p-5 ${corDoPlano(planos, p.id).bg}`}>
        <Text className="text-sm font-semibold text-sobre-lima">
          {p.status === 'proposta'
            ? `${p.semanas} semanas, começando hoje`
            : p.status === 'ativo'
              ? `Semana ${semana} de ${p.semanas}`
              : p.status === 'pausado'
                ? 'Pausado'
                : 'Terminado'}
        </Text>
        <Text className="mt-1 font-titulo text-[30px] font-bold leading-[34px] text-sobre-lima">{p.nome}</Text>
        {p.objetivo ? <Text className="mt-1 text-base text-sobre-lima">{p.objetivo}</Text> : null}
        <View className="mt-4 flex-row items-end gap-4">
          <Text className="flex-1 text-[15px] font-semibold text-sobre-lima">
            {curto(p.inicio)} a {curto(fim)}
          </Text>
          <View style={{ width: 96 }}>
            <Escada total={Math.min(p.semanas, 8)} feitos={p.status === 'proposta' ? 0 : Math.round(((semana - 1) / p.semanas) * Math.min(p.semanas, 8))} altura={48} sobreCor />
          </View>
        </View>
        {p.status === 'proposta' ? (
          <View className="mt-4 self-start">
            <Botao onPress={() => aceitar(p.id)}>Começar este plano</Botao>
          </View>
        ) : null}
      </View>

      <Secao>Hábitos</Secao>
      <View className="overflow-hidden rounded-3xl border border-linha bg-cartao">
        {p.habitos.map((h, n) => {
          const m = medidaDe(h);
          const corpo = (
            <>
              <View className="flex-1">
                <Text className="text-base text-texto">{h.nome}</Text>
                <Text className="text-sm text-apagado">{[m ? `${valor(m.alvo, m.unidade)} por dia` : h.alvo, diasPorExtenso(h.dias), h.hora].filter(Boolean).join(' · ')}</Text>
              </View>
              {p.status !== 'proposta' ? <ChevronRight size={18} color={COR.apagado} /> : null}
            </>
          );
          const cls = `min-h-toque flex-row items-center px-4 py-3 ${n ? 'border-t border-linha' : ''}`;
          return p.status === 'proposta' ? (
            <View key={h.id} className={cls}>
              {corpo}
            </View>
          ) : (
            <Pressable
              key={h.id}
              onPress={() => router.push({ pathname: '/habito/[plano]/[id]', params: { plano: p.id, id: h.id } })}
              accessibilityRole="link"
              accessibilityLabel={`Abrir ${h.nome}`}
              className={`${cls} hover:bg-linha`}
            >
              {corpo}
            </Pressable>
          );
        })}
      </View>

      {p.tarefas.length ? (
        <>
          <Secao>Tarefas</Secao>
          <View className="overflow-hidden rounded-3xl border border-linha bg-cartao">
            {[...p.tarefas]
              .sort((a, b) => a.dia - b.dia)
              .map((t, n) => {
                const k = chaveTarefa(p.id, t.id);
                const feito = k in feitos;
                return (
                  <View key={t.id} className={`min-h-toque flex-row items-center gap-1 py-1.5 pl-2 pr-4 ${n ? 'border-t border-linha' : ''}`}>
                    {p.status === 'proposta' ? <View className="w-11" /> : <Marcar feito={feito} onPress={() => alternar(k)} rotulo={`Marcar ${t.nome} como feita`} />}
                    <View className="flex-1 py-1">
                      <Text className={`text-base ${feito ? 'text-apagado line-through' : 'text-texto'}`}>{t.nome}</Text>
                      <Text className="text-sm text-apagado">{curto(somarDias(p.inicio, t.dia))}</Text>
                    </View>
                  </View>
                );
              })}
          </View>
        </>
      ) : null}

      {p.rotina.length ? (
        <>
          <Secao>Rotina do dia</Secao>
          <View className="overflow-hidden rounded-3xl border border-linha bg-cartao">
            {p.rotina.map((b, n) => (
              <View key={`${b.hora}${b.nome}`} className={`min-h-toque flex-row items-center gap-4 px-4 py-3 ${n ? 'border-t border-linha' : ''}`}>
                <Text className="w-14 text-base font-semibold text-texto">{b.hora}</Text>
                <Text className="flex-1 text-base text-texto">{b.nome}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {p.dicas.length ? (
        <>
          <Secao>Dicas</Secao>
          {p.dicas.map(d => (
            <Text key={d} className="mb-2 text-base text-texto">
              {d}
            </Text>
          ))}
        </>
      ) : null}

      <View className="mt-10 flex-row flex-wrap gap-3">
        {p.status === 'ativo' ? (
          <>
            <Botao tipo="secundario" onPress={() => mudarStatus(p.id, 'pausado')}>
              Pausar
            </Botao>
            <Botao tipo="secundario" onPress={() => mudarStatus(p.id, 'concluido')}>
              Terminar
            </Botao>
          </>
        ) : null}
        {p.status === 'pausado' || p.status === 'concluido' ? (
          <Botao tipo="secundario" onPress={() => mudarStatus(p.id, 'ativo')}>
            {p.status === 'pausado' ? 'Retomar' : 'Reabrir'}
          </Botao>
        ) : null}
        <Botao tipo="secundario" onPress={() => setApagado(apagar(p.id) ?? null)}>
          Apagar
        </Botao>
      </View>
    </Tela>
  );
}
