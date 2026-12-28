/* Escolher um dia (Marcel, 27/12/2026: "dá para escolher a data num calendário ou digitar? Só no − e +, uma data longe seria um problema"):
   a linha mostra o rótulo e o dia ("sáb, 27 dez"); um toque abre, ali mesmo, o campo para digitar ("15/03/2027", "15/3") e o calendário do mês,
   com ‹ e › para os outros meses. Tocar num dia escolhe e fecha. Uma peça só, usada no plano à mão, em tarefa, compromisso, projeto e anotação.
   Caderno: só texto; o dia escolhido com o marca-texto, hoje em negrito, fora do limite em cinza (sem toque). */
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { lerDia, mostrarDia } from '../blocos/tarefas/campos';
import { curto, diaDaSemana, hoje, SEMANA_CURTA } from '../dados/datas';
import { COR } from '../tema/cores';
import { Acao, Marca } from './ui';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dois = (n: number) => String(n).padStart(2, '0');

/* "sáb, 27 dez", com o ano quando não é o deste ano */
export function diaNaLinha(d: string) {
  return `${SEMANA_CURTA[diaDaSemana(d)]}, ${curto(d)}${d.slice(0, 4) === hoje().slice(0, 4) ? '' : ` de ${d.slice(0, 4)}`}`;
}

export function CampoDia({
  rotulo,
  dia,
  onDia,
  minimo,
  maximo,
  semDia,
  aberto: abertoDeInicio = false,
}: {
  rotulo: string;
  dia: string | null;
  onDia: (d: string | null) => void;
  minimo?: string;
  maximo?: string;
  /* com semDia, o dia pode ficar vazio: o texto da linha vazia ("Sem fim") e o "Tirar o dia" */
  semDia?: string;
  aberto?: boolean;
}) {
  const [aberto, setAberto] = useState(abertoDeInicio);
  const base = dia ?? minimo ?? hoje();
  const [mes, setMes] = useState(base.slice(0, 7)); // AAAA-MM
  const [texto, setTexto] = useState('');
  const fora = (d: string) => (!!minimo && d < minimo) || (!!maximo && d > maximo);
  const lido = texto.trim() ? (maximo && maximo <= hoje() ? lerDia(texto, maximo, true) : lerDia(texto, minimo && minimo > hoje() ? minimo : hoje())) : null;
  const erro = texto.trim() && !lido ? 'Escreva o dia e o mês, como 15/03.' : lido && fora(lido) ? (minimo && lido < minimo ? `Escolha a partir de ${curto(minimo)}.` : `Escolha até ${curto(maximo!)}.`) : '';
  const escolher = (d: string) => {
    if (fora(d)) return;
    onDia(d);
    setTexto('');
    setAberto(false);
  };
  const andar = (n: number) => {
    const [a, m] = mes.split('-').map(Number);
    const x = new Date(a, m - 1 + n, 1);
    setMes(`${x.getFullYear()}-${dois(x.getMonth() + 1)}`);
  };

  /* a grade do mês: domingo a sábado, com vazios antes do dia 1 */
  const [a, m] = mes.split('-').map(Number);
  const primeiro = new Date(a, m - 1, 1).getDay();
  const ultimo = new Date(a, m, 0).getDate();
  const casas: (string | null)[] = [...Array(primeiro).fill(null), ...Array.from({ length: ultimo }, (_, i) => `${mes}-${dois(i + 1)}`)];
  while (casas.length % 7) casas.push(null);
  const semanas = Array.from({ length: casas.length / 7 }, (_, i) => casas.slice(i * 7, i * 7 + 7));
  const h = hoje();

  return (
    <View>
      <Pressable
        onPress={() => (setAberto(!aberto), dia && setMes(dia.slice(0, 7)))}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberto }}
        accessibilityLabel={`${rotulo}: ${dia ? diaNaLinha(dia) : (semDia ?? 'sem dia')}. Toque para escolher`}
        className="min-h-[52px] flex-row items-center justify-between gap-3 active:opacity-70"
      >
        <Text className="text-[17px] text-apagado">{rotulo}</Text>
        <View className="flex-row items-center gap-2">
          <Text className="text-[17px] text-texto">{dia ? diaNaLinha(dia) : (semDia ?? 'Escolher')}</Text>
          {aberto ? <ChevronUp size={18} color={COR.apagado} strokeWidth={2} /> : <ChevronDown size={18} color={COR.apagado} strokeWidth={2} />}
        </View>
      </Pressable>
      {aberto ? (
        <View className="pb-3">
          <TextInput
            value={texto}
            onChangeText={setTexto}
            onSubmitEditing={() => lido && !fora(lido) && escolher(lido)}
            onBlur={() => lido && !fora(lido) && escolher(lido)}
            placeholder={`Digite, ex.: ${mostrarDia(base).slice(0, 5)}`}
            placeholderTextColor={COR.apagado}
            keyboardType="numbers-and-punctuation"
            returnKeyType="done"
            accessibilityLabel={`Digitar o dia de ${rotulo.toLowerCase()}`}
            className="min-h-[52px] rounded-2xl bg-fraco px-4 py-3 text-texto"
            style={{ fontSize: 17 }}
            maxLength={10}
          />
          {erro ? <Text className="mt-1.5 text-[15px] text-perigo">{erro}</Text> : null}

          <View className="mt-3 h-11 flex-row items-center justify-between">
            <Pressable onPress={() => andar(-1)} accessibilityRole="button" accessibilityLabel="Mês anterior" className="-ml-2.5 min-h-toque min-w-toque items-center justify-center">
              <ChevronLeft size={22} color={COR.texto} strokeWidth={2} />
            </Pressable>
            <Text className="text-[17px] font-semibold text-texto">{`${MESES[m - 1]} de ${a}`}</Text>
            <Pressable onPress={() => andar(1)} accessibilityRole="button" accessibilityLabel="Próximo mês" className="-mr-2.5 min-h-toque min-w-toque items-center justify-center">
              <ChevronRight size={22} color={COR.texto} strokeWidth={2} />
            </Pressable>
          </View>
          <View className="flex-row">
            {SEMANA_CURTA.map(s => (
              <Text key={s} className="flex-1 text-center text-[13px] text-apagado">
                {s[0].toUpperCase()}
              </Text>
            ))}
          </View>
          {semanas.map((s, i) => (
            <View key={i} className="flex-row">
              {s.map((d, j) =>
                d ? (
                  <Pressable
                    key={d}
                    onPress={() => escolher(d)}
                    disabled={fora(d)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: d === dia, disabled: fora(d) }}
                    accessibilityLabel={diaNaLinha(d)}
                    className="min-h-toque flex-1 items-center justify-center active:opacity-70"
                  >
                    <Text className={`text-[17px] ${fora(d) ? 'text-apagado opacity-60' : 'text-texto'} ${d === dia || d === h ? 'font-bold' : ''}`}>
                      {d === dia ? <Marca>{` ${Number(d.slice(8))} `}</Marca> : Number(d.slice(8))}
                    </Text>
                  </Pressable>
                ) : (
                  <View key={`v${j}`} className="flex-1" />
                ),
              )}
            </View>
          ))}
          {semDia && dia ? (
            <Acao onPress={() => (onDia(null), setAberto(false))}>Tirar o dia</Acao>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
