/* Frente 02 · a parte de cada tipo na página do hábito, logo abaixo do número de hoje. O tipo vem da unidade da medida
   (ml = água, km = corrida, h = sono, páginas = leitura, min = estudo). Caderno: texto, campos e uma ação com seta; nada de cartão.
   As contas estão em src/blocos/habitos/tipos.ts. */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Campo, Secao } from '../../components/ui';
import type { Medida } from '../../dados/tipos';
import { valor as fmt } from '../../dados/medidas';
import { aguaPeloPeso, coposQueFaltam, focosPara, horasDeSono, lerNumero, lerTempo, paginasPorDia, pomodoro, ritmoTexto } from './tipos';
import { useExtras } from './guardar';

type Props = { habito: string; dia: string; m: Medida; valor: number; definir: (v: number) => void; mudarAlvo: (alvo: number) => void };
const HORA = /^([01]?\d|2[0-3]):[0-5]\d$/;
const Nota = ({ children }: { children: string }) => <Text className="-mt-2 mb-2 text-[15px] text-apagado">{children}</Text>;

export function PorTipo(p: Props) {
  const { pronto } = useExtras();
  if (!pronto) return null; // os campos começam com o que já foi guardado
  if (p.m.unidade === 'ml') return <Agua {...p} />;
  if (p.m.unidade === 'km') return <Corrida {...p} />;
  if (p.m.unidade === 'h') return <Sono {...p} />;
  if (p.m.unidade === 'páginas') return <Leitura {...p} />;
  if (p.m.unidade === 'min') return <Estudo {...p} />;
  return null;
}

function Agua({ habito, m, valor, mudarAlvo }: Props) {
  const { de, gravar } = useExtras();
  const [kg, setKg] = useState(String(de(habito).kg ?? ''));
  const sug = aguaPeloPeso(lerNumero(kg));
  const faltam = coposQueFaltam(valor, m.alvo, m.passo);
  return (
    <>
      <Text className="mt-3 text-[15px] text-apagado">{faltam ? `Faltam ${faltam} ${faltam === 1 ? 'copo' : 'copos'} de ${fmt(m.passo, m.unidade)}.` : 'Alvo de hoje feito.'}</Text>
      <View className="mt-5" />
      <Campo rotulo="Seu peso, para o alvo (kg)" inputMode="decimal" value={kg} onChangeText={setKg} onBlur={() => gravar(habito, { kg })} placeholder="70" />
      {sug ? (
        <>
          <Nota>{`Para ${kg} kg, uns ${fmt(sug, 'ml')} por dia (35 ml por kg).`}</Nota>
          {sug !== m.alvo ? <Acao onPress={() => (gravar(habito, { kg }), mudarAlvo(sug))}>{`Usar ${fmt(sug, 'ml')}`}</Acao> : null}
        </>
      ) : null}
    </>
  );
}

function Corrida({ habito, dia, valor }: Props) {
  const { de, gravar } = useExtras();
  const k = `${habito}:${dia}`;
  const [tempo, setTempo] = useState(String(de(k).tempo ?? ''));
  const min = lerTempo(tempo);
  return (
    <>
      <View className="mt-5" />
      <Campo rotulo="Quanto tempo levou hoje" value={tempo} onChangeText={setTempo} onBlur={() => gravar(k, { tempo })} placeholder="32:30" inputMode="numeric" />
      <Nota>{min > 0 && valor > 0 ? `Ritmo: ${ritmoTexto(min, valor)}` : 'O tempo é opcional. Com ele, o Nivo mostra o seu ritmo.'}</Nota>
    </>
  );
}

function Sono({ habito, dia, definir }: Props) {
  const { de, gravar } = useExtras();
  const k = `${habito}:${dia}`;
  const [dormiu, setDormiu] = useState(String(de(k).dormiu ?? de(habito).dormiu ?? '23:00'));
  const [acordou, setAcordou] = useState(String(de(k).acordou ?? de(habito).acordou ?? '07:00'));
  const ok = HORA.test(dormiu) && HORA.test(acordou);
  const horas = ok ? horasDeSono(dormiu, acordou) : 0;
  return (
    <>
      <Secao>Esta noite</Secao>
      <View className="flex-row gap-3">
        <View className="flex-1"><Campo rotulo="Dormiu" value={dormiu} onChangeText={setDormiu} inputMode="numeric" placeholder="23:00" /></View>
        <View className="flex-1"><Campo rotulo="Acordou" value={acordou} onChangeText={setAcordou} inputMode="numeric" placeholder="07:00" erro={ok ? undefined : 'Escreva assim: 07:00.'} /></View>
      </View>
      {ok ? <Acao onPress={() => (gravar(k, { dormiu, acordou }), gravar(habito, { dormiu, acordou }), definir(horas))}>{`Anotar ${fmt(horas, 'h')} de sono`}</Acao> : null}
    </>
  );
}

function Leitura({ habito, m, mudarAlvo }: Props) {
  const { de, gravar } = useExtras();
  const x = de(habito);
  const [total, setTotal] = useState(String(x.total ?? ''));
  const [lidas, setLidas] = useState(String(x.lidas ?? ''));
  const [dias, setDias] = useState(String(x.dias ?? '30'));
  const t = lerNumero(total), l = lerNumero(lidas) || 0, d = lerNumero(dias);
  const por = t > 0 && d > 0 ? paginasPorDia(t, l, d) : 0;
  const salvar = () => gravar(habito, { total, lidas, dias });
  return (
    <>
      <Secao>O livro</Secao>
      <View className="flex-row gap-3">
        <View className="flex-1"><Campo rotulo="Páginas" value={total} onChangeText={setTotal} onBlur={salvar} inputMode="numeric" placeholder="300" /></View>
        <View className="flex-1"><Campo rotulo="Já leu" value={lidas} onChangeText={setLidas} onBlur={salvar} inputMode="numeric" placeholder="0" /></View>
        <View className="flex-1"><Campo rotulo="Dias" value={dias} onChangeText={setDias} onBlur={salvar} inputMode="numeric" placeholder="30" /></View>
      </View>
      {por ? (
        <>
          <Nota>{`Para terminar em ${d} dias: ${por} páginas por dia.`}</Nota>
          {por !== m.alvo ? <Acao onPress={() => (salvar(), mudarAlvo(por))}>{`Usar ${por} por dia`}</Acao> : null}
        </>
      ) : null}
    </>
  );
}

function Estudo({ m }: Props) {
  const fases = pomodoro(focosPara(m.alvo));
  return (
    <>
      <Secao>Pomodoro</Secao>
      <Text className="text-[17px] text-texto">{fases.map(f => (f.tipo === 'foco' ? `foco ${f.minutos}` : `${f.tipo} ${f.minutos}`)).join(' · ')}</Text>
      <Text className="mt-1 text-[15px] text-apagado">Em minutos. O cronômetro com aviso vem na próxima parte.</Text>
    </>
  );
}
