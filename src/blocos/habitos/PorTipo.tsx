/* Frente 02 · a parte de cada tipo na página do hábito, logo abaixo do número de hoje. O tipo vem da unidade da medida
   (ml = água, km = corrida, h = sono, páginas = leitura, min = estudo). Caderno: texto, campos e uma ação com seta; nada de cartão.
   As contas estão em src/blocos/habitos/tipos.ts. */
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Acao, Campo, Desfazer, Frase, Marca, Secao } from '../../components/ui';
import type { Medida } from '../../dados/tipos';
import { valor as fmt } from '../../dados/medidas';
import { aguaPeloPeso, coposQueFaltam, diasSem, focosPara, horasDeSono, lerNumero, lerTempo, mediaDe7, paginasPorDia, pomodoro, pararDo, registrarVez, ritmoTexto, variacao, type Anotacao, type Parar } from './tipos';
import { curto } from '../../dados/datas';
import { useExtras } from './guardar';

type Props = { habito: string; dia: string; m: Medida; valor: number; definir: (v: number) => void; somar: (delta: number) => void; mudarAlvo: (alvo: number) => void };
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
        <View className="min-w-0 flex-1"><Campo rotulo="Dormiu" value={dormiu} onChangeText={setDormiu} inputMode="numeric" placeholder="23:00" /></View>
        <View className="min-w-0 flex-1"><Campo rotulo="Acordou" value={acordou} onChangeText={setAcordou} inputMode="numeric" placeholder="07:00" erro={ok ? undefined : 'Escreva assim: 07:00.'} /></View>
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
        <View className="min-w-0 flex-1"><Campo rotulo="Páginas" value={total} onChangeText={setTotal} onBlur={salvar} inputMode="numeric" placeholder="300" /></View>
        <View className="min-w-0 flex-1"><Campo rotulo="Já leu" value={lidas} onChangeText={setLidas} onBlur={salvar} inputMode="numeric" placeholder="0" /></View>
        <View className="min-w-0 flex-1"><Campo rotulo="Dias" value={dias} onChangeText={setDias} onBlur={salvar} inputMode="numeric" placeholder="30" /></View>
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

/* o pomodoro de verdade: começa, pausa e segue sozinho de uma fase para a outra; cada foco que termina soma os minutos no dia.
   O fim de cada fase fica guardado (hora em que acaba), então sair da página e voltar não perde a contagem. */
function Estudo({ habito, dia, m, somar }: Props) {
  const { de, gravar } = useExtras();
  const k = `${habito}:pomodoro`;
  const fases = pomodoro(focosPara(m.alvo));
  const x = de(k);
  const fase = Number(x.fase ?? 0);
  const fim = Number(x.fim ?? 0); // hora (ms) em que a fase acaba; 0 = parado
  const resta = Number(x.resta ?? fases[0]?.minutos * 60); // segundos que faltam, quando parado
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    if (!fim) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [fim]);
  const seg = fim ? Math.max(0, Math.round((fim - agora) / 1000)) : resta;
  useEffect(() => {
    if (!fim || agora < fim || x.dia !== dia) return;
    const f = fases[fase];
    if (f?.tipo === 'foco') somar(f.minutos);
    const prox = fase + 1;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) (navigator as Navigator).vibrate?.(400);
    if (prox >= fases.length) gravar(k, { fase: 0, fim: 0, resta: fases[0].minutos * 60, dia, acabou: 1 });
    else gravar(k, { fase: prox, fim: Date.now() + fases[prox].minutos * 60000, resta: 0, dia, acabou: 0 });
  }, [agora, fim]);
  const atual = fases[fase] ?? fases[0];
  const mm = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
  const focosFeitos = fases.slice(0, fase).filter(f => f.tipo === 'foco').length;
  const totalFocos = fases.filter(f => f.tipo === 'foco').length;
  return (
    <>
      <Secao>Pomodoro</Secao>
      <Text className="font-titulo text-[40px] font-bold text-texto" accessibilityLiveRegion="polite">{mm}</Text>
      <Text className="text-[15px] text-apagado">
        {x.acabou && !fim ? 'Terminou. Bom trabalho.' : `${atual.tipo === 'foco' ? 'Foco' : atual.tipo === 'pausa' ? 'Pausa' : 'Pausa longa'} · ${focosFeitos} de ${totalFocos} ${totalFocos === 1 ? 'foco' : 'focos'}`}
      </Text>
      {fim ? (
        <Acao onPress={() => gravar(k, { fim: 0, resta: seg, dia })}>Pausar</Acao>
      ) : (
        <Acao destaque onPress={() => gravar(k, { fase, fim: Date.now() + seg * 1000, resta: 0, dia, acabou: 0 })}>{seg < atual.minutos * 60 ? 'Continuar' : 'Começar'}</Acao>
      )}
      {fim || fase ? <Acao onPress={() => gravar(k, { fase: 0, fim: 0, resta: fases[0].minutos * 60, dia, acabou: 0 })}>Recomeçar</Acao> : null}
      <Text className="mt-1 text-[15px] text-apagado">{`Cada foco de ${fases[0].minutos} min que termina entra no dia.`}</Text>
    </>
  );
}

/* ---------- sem medida: parar de (dias sem) e peso ---------- */
export type TipoSemMedida = 'quit' | 'numero';
const lerJson = <T,>(v: unknown, padrao: T): T => { try { return v ? (JSON.parse(String(v)) as T) : padrao; } catch { return padrao; } };
const kgTexto = (n: number) => `${n.toFixed(1).replace('.', ',')} kg`;

/* "Parar de…": desde = o dia que a pessoa escolheu (no hábito, muda no Editar), inicio = o começo do plano */
type SemMedidaProps = { tipo: TipoSemMedida; habito: string; dia: string; desde?: string; inicio?: string };
export function SemMedida(p: SemMedidaProps) {
  const { pronto } = useExtras();
  if (!pronto) return null;
  return p.tipo === 'quit' ? <PararDe {...p} /> : <Peso habito={p.habito} dia={p.dia} />;
}

function PararDe({ habito, dia, desde, inicio }: SemMedidaProps) {
  const { de, gravar } = useExtras();
  const [antes, setAntes] = useState<{ desfazer: () => void; texto: string }>();
  const p = pararDo(de(habito).parar, desde, inicio && inicio <= dia ? inicio : dia);
  const r = diasSem(p, dia);
  const salvar = (n: Parar) => gravar(habito, { parar: JSON.stringify(n) });
  const guardado = de(habito).parar;
  return (
    <>
      <Frase>
        <Marca>{`${r.agora} ${r.agora === 1 ? 'dia' : 'dias'}`}</Marca> sem.
      </Frase>
      <Text className="-mt-4 mb-2 text-[15px] text-apagado">
        {`Desde ${curto(p.desde)}: ${r.total} ${r.total === 1 ? 'dia' : 'dias'} sem, no total.${r.melhor > r.agora ? ` A melhor marca foi ${r.melhor} dias.` : ''}`}
      </Text>
      {p.vezes.includes(dia) ? (
        <Text className="text-[17px] text-texto">Anotado hoje. Amanhã é um dia novo.</Text>
      ) : (
        <Acao onPress={() => (setAntes({ desfazer: () => gravar(habito, { parar: String(guardado ?? '') }), texto: 'Anotado.' }), salvar(registrarVez(p, dia)))}>Aconteceu hoje</Acao>
      )}
      <Text className="mt-1 text-[15px] text-apagado">Nada se apaga: a contagem recomeça e a melhor marca fica guardada.</Text>
      {antes ? <Desfazer texto={antes.texto} onDesfazer={() => (antes.desfazer(), setAntes(undefined))} onFim={() => setAntes(undefined)} /> : null}
    </>
  );
}

function Peso({ habito, dia }: { habito: string; dia: string }) {
  const { de, gravar } = useExtras();
  const lista = lerJson<Anotacao[]>(de(habito).pesos, []);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string>();
  const v = variacao(lista, dia);
  const media = mediaDe7(lista, dia);
  const anotar = () => {
    const n = lerNumero(texto);
    if (!(n > 20 && n < 400)) return setErro('Use o peso em kg, como 72,5.');
    gravar(habito, { pesos: JSON.stringify([...lista.filter(a => a.dia !== dia), { dia, valor: n }]) });
    setTexto('');
    setErro(undefined);
  };
  const sinal = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${kgTexto(Math.abs(n))}`;
  return (
    <>
      {media !== null ? (
        <Frase>
          <Marca>{kgTexto(media)}</Marca> na média dos últimos 7 dias.
        </Frase>
      ) : (
        <Frase>Anote o peso de vez em quando. A média de 7 dias tira o sobe e desce do dia a dia.</Frase>
      )}
      {v ? (
        <Text className="-mt-4 mb-4 text-[15px] text-apagado">
          {`${sinal(v.desdeOComeco)} desde o começo${v.naSemana !== null ? ` · ${sinal(v.naSemana)} na semana` : ''}`}
        </Text>
      ) : null}
      <Campo rotulo="Peso de hoje (kg)" inputMode="decimal" value={texto} onChangeText={t => (setTexto(t), setErro(undefined))} onSubmitEditing={anotar} placeholder="72,5" erro={erro} />
      <Acao onPress={anotar}>Anotar</Acao>
      {lista.length ? (
        <>
          <Secao>Anotações</Secao>
          {[...lista].sort((a, b) => (a.dia < b.dia ? 1 : -1)).slice(0, 6).map(a => (
            <View key={a.dia} className="min-h-toque flex-row items-center justify-between">
              <Text className="text-[17px] text-texto">{curto(a.dia)}</Text>
              <Text className="text-[17px] text-apagado">{kgTexto(a.valor)}</Text>
            </View>
          ))}
        </>
      ) : null}
    </>
  );
}
