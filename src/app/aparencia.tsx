/* Você › Aparência (frente 06; print v2-2 aprovado pelo Gus em 24/12/2026 23:19Z): o tema do Nivo.
   Caderno claro (padrão), Caderno escuro, Seguir o celular e Seda. Escolhido o Seda, aparecem a Cor do Seda (as 4 do Homya, círculos
   de 44 px com o nome embaixo, o escolhido com anel) e o Fundo numa chave Escuro | Claro | Celular. No Seda a tela fica em cartões de
   vidro; no Caderno, em texto (Cartao sem caixa). Guarda no aparelho e na conta (src/tema/aparencia.tsx). */
import { Check } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Cartao, Escolha, Secao, Tela, Titulo } from '../components/ui';
import { CORES, DESTAQUES, ESTILOS, FUNDOS, useAparencia } from '../tema/aparencia';
import { COR, CORES_SEDA, DESTAQUES_LINHO } from '../tema/cores';

export default function Aparencia() {
  const { escolha, definir, seda, escuro } = useAparencia();
  return (
    <Tela voltar="/voce" estreito>
      <Titulo>Aparência</Titulo>

      {/* Caderno: a escolha em linhas de texto (negrito, marca-texto e check); Seda: linhas no cartão com o check à direita */}
      {seda ? null : (
        <>
          <Secao>Tema</Secao>
          <View accessibilityRole="radiogroup" accessibilityLabel="Tema">
            {ESTILOS.map(e => (
              <Escolha key={e.k} ativa={escolha.estilo === e.k} onPress={() => definir({ estilo: e.k })}>
                {e.nome}
              </Escolha>
            ))}
          </View>
        </>
      )}
      {seda ? (
      <Cartao>
        <View accessibilityRole="radiogroup" accessibilityLabel="Tema">
          {ESTILOS.map((e, i) => {
            const on = escolha.estilo === e.k;
            return (
              <Pressable
                key={e.k}
                onPress={() => definir({ estilo: e.k })}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                className={`min-h-[52px] flex-row items-center justify-between gap-3 py-1.5 active:opacity-70 ${i < ESTILOS.length - 1 ? 'border-b border-linha' : ''}`}
              >
                <View className="flex-1">
                  <Text className={`text-texto ${seda ? 'text-[16px]' : 'text-[18px]'} ${on && !seda ? 'font-bold' : ''}`}>{e.nome}</Text>
                  {e.sub ? <Text className="text-[13px] text-apagado">{e.sub}</Text> : null}
                </View>
                <View className={`h-6 w-6 items-center justify-center rounded-full ${on ? 'bg-acao' : 'border-[1.5px] border-anel'}`}>
                  {on ? <Check size={15} color={COR['sobre-acao']} strokeWidth={2.6} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Cartao>
      ) : null}

      {escolha.estilo === 'linho' ? (
        <Cartao>
          <Text className="mb-2 text-[16px] font-semibold text-texto">Destaque</Text>
          <View className="flex-row gap-4" accessibilityRole="radiogroup" accessibilityLabel="Destaque do Linho">
            {DESTAQUES.map(d => {
              const on = (escolha.destaque ?? 'lima') === d;
              const { nome } = DESTAQUES_LINHO[d];
              return (
                <Pressable key={d} onPress={() => definir({ destaque: d })} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={nome} className="w-[68px] items-center gap-1.5 py-1 active:opacity-70">
                  <View className={`h-12 w-12 items-center justify-center rounded-full border-2 ${on ? 'border-texto' : 'border-transparent'}`}>
                    <View className="h-10 w-10 rounded-full" style={{ backgroundColor: DESTAQUES_LINHO[d][escuro ? 'escuro' : 'claro'] }} />
                  </View>
                  <Text className={`text-[13px] ${on ? 'font-semibold text-texto' : 'text-apagado'}`}>{nome}</Text>
                </Pressable>
              );
            })}
          </View>
        </Cartao>
      ) : null}

      {escolha.estilo === 'seda' || escolha.estilo === 'linho' ? (
        <>
          {escolha.estilo === 'seda' ? (
          <Cartao>
            <Text className="mb-2 text-[16px] font-semibold text-texto">Cor do Seda</Text>
            <View className="flex-row justify-between" accessibilityRole="radiogroup" accessibilityLabel="Cor do Seda">
              {CORES.map(c => {
                const on = escolha.cor === c;
                const { nome } = CORES_SEDA[c];
                return (
                  <Pressable
                    key={c}
                    onPress={() => definir({ cor: c })}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={nome}
                    className="w-[68px] items-center gap-1.5 py-1 active:opacity-70"
                  >
                    {/* o anel do escolhido: um vão na cor do fundo e um anel na cor do texto */}
                    <View className={`h-12 w-12 items-center justify-center rounded-full border-2 ${on ? 'border-texto' : 'border-transparent'}`}>
                      <View className="h-10 w-10 rounded-full" style={{ backgroundColor: CORES_SEDA[c][escuro ? 'escuro' : 'claro'] }} />
                    </View>
                    <Text className={`text-[13px] ${on ? 'font-semibold text-texto' : 'text-apagado'}`}>{nome}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Cartao>
          ) : null}

          <Cartao>
            <Text className="mb-2 text-[16px] font-semibold text-texto">Fundo</Text>
            <View className="flex-row rounded-full border border-linha p-[3px]" accessibilityRole="radiogroup" accessibilityLabel="Fundo">
              {FUNDOS.map(f => {
                const on = escolha.fundo === f.k;
                return (
                  <Pressable
                    key={f.k}
                    onPress={() => definir({ fundo: f.k })}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    className={`h-11 flex-1 items-center justify-center rounded-full active:opacity-80 ${on ? 'bg-acao' : ''}`}
                  >
                    <Text className={`text-[15px] ${on ? 'font-semibold text-sobre-acao' : 'text-apagado'}`}>{f.nome}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text className="mt-2 text-[13px] text-apagado">Celular: claro ou escuro, como o celular estiver.</Text>
          </Cartao>
        </>
      ) : null}

      <Text className="mt-3 text-[15px] text-apagado">Trocar o tema muda só as cores e o acabamento: as telas continuam as mesmas.</Text>
    </Tela>
  );
}
