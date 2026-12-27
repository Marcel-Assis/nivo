/* Frente 07 · Você › Homya (print aprovado em 25/12/2026, docs/referencias/hoje-junto/2-hoje-do-nivo.png): juntar o Hoje com o Homya,
   onde ver tudo (a mesma escolha do lado do Homya), o que vem e o que vai, desligar; e o Trazer do Homya (seção 4b do combinado).
   Precisa da conta do Nivo com o e-mail confirmado: o Homya só entrega para o mesmo e-mail. */
import { router } from 'expo-router';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { Acao, Aviso, Ficha, Secao, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { curto } from '../../dados/datas';
import { configurado } from '../../dados/supabase';
import { useHomya } from '../../hojeJunto/HojeJunto';
import type { Onde } from '../../hojeJunto/regras';
import { abrirHomya, entrarComHomya, textoDoErro, type Fluxo } from '../../importar/entrar';
import { COR } from '../../tema/cores';

const OPCOES: [Onde, string][] = [['nivo', 'No Nivo'], ['homya', 'No Homya'], ['dois', 'Nos dois']];
const SOBRE: Record<Onde, string> = {
  nivo: 'o Homya mostra só o que é dele e uma linha para abrir o Nivo',
  homya: 'o Nivo mostra só o que é dele e uma linha para abrir o Homya',
  dois: 'cada app mostra também o que é do outro',
};
const dia = (iso: string | null) => (iso ? curto(iso.slice(0, 10)) : '');

export default function Homya() {
  const { email } = useConta();
  const h = useHomya();
  const [erro, setErro] = useState<string | null>(null);
  const [abrir, setAbrir] = useState<'vem' | 'vai' | null>(null);

  const entrar = async (fluxo: Fluxo) => {
    setErro(null);
    try {
      const p = await entrarComHomya(fluxo);
      if (p) router.push({ pathname: '/homya/volta', params: p });
    } catch (e) {
      setErro(textoDoErro(e instanceof Error ? e.message : ''));
    }
  };

  if (!configurado || !email)
    return (
      <Tela estreito voltar="/voce">
        <Titulo>Homya</Titulo>
        <Text className="mb-5 text-[17px] leading-6 text-apagado">
          Para trazer o que é seu do Homya ou juntar o Hoje dos dois apps, entre na sua conta do Nivo com o mesmo e-mail do Homya.
        </Text>
        {configurado ? <Acao href="/entrar">Entrar ou criar conta</Acao> : <Text className="text-[17px] text-apagado">A conta do Nivo ainda não está ligada neste endereço.</Text>}
      </Tela>
    );

  return (
    <Tela estreito voltar="/voce">
      <Titulo>Homya</Titulo>

      <View className="min-h-[68px] flex-row items-center gap-3 py-2">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-texto">Juntar o Hoje com o Homya</Text>
          <Text className="mt-0.5 text-[15px] text-apagado">{h.ligado ? `ligado desde ${dia(h.desde)}` : 'veja no Hoje as suas coisas da casa'}</Text>
        </View>
        <Switch
          value={h.ligado}
          onValueChange={v => (v ? entrar('juntar') : h.desligar())}
          accessibilityLabel="Juntar o Hoje com o Homya"
          trackColor={{ true: COR.texto, false: COR.fraco }}
          thumbColor={COR.fundo}
        />
      </View>
      {h.ligado && h.entrar ? (
        <>
          <Text className="mb-1 text-[15px] text-apagado">A entrada no Homya venceu. Entre de novo para o Hoje voltar a mostrar a casa.</Text>
          <Acao ir onPress={() => entrar('juntar')}>Entrar com o Homya</Acao>
        </>
      ) : null}

      {h.ligado ? (
        <>
          <Secao>Onde você quer ver tudo?</Secao>
          <View className="flex-row flex-wrap gap-4" accessibilityRole="radiogroup">
            {OPCOES.map(([o, rotulo]) => (
              <Ficha key={o} ativa={h.onde === o} onPress={() => h.escolher(o)}>
                {rotulo}
              </Ficha>
            ))}
          </View>
          <Text className="mb-2 text-[15px] text-apagado">{SOBRE[h.onde]}</Text>
        </>
      ) : null}

      <Explica
        titulo="O que vem do Homya"
        resumo="suas tarefas da casa de hoje e as contas que você paga"
        aberto={abrir === 'vem'}
        onPress={() => setAbrir(a => (a === 'vem' ? null : 'vem'))}
        texto="Só o que é seu e de hoje: as tarefas da casa que estão com você (ou sem ninguém) e as contas que você paga, sem o valor. Tarefas de outras pessoas, lista de compras e o dinheiro da casa ficam no Homya. Marcar aqui vale lá, e a casa vê na hora."
      />
      <Explica
        titulo="O que vai para o Homya"
        resumo="seus passos e hábitos de hoje, só para você"
        aberto={abrir === 'vai'}
        onPress={() => setAbrir(a => (a === 'vai' ? null : 'vai'))}
        texto="Os passos dos seus planos e os hábitos de hoje, com a área. No Homya só você vê: quem mora com você não vê, a Mya não lê e não conta na Liga. Marcar lá vale aqui."
      />

      <Secao>Suas coisas do Homya</Secao>
      <Linha
        texto={h.trazidoEm ? 'Trazer do Homya de novo' : 'Trazer do Homya'}
        valor={h.trazidoEm ? `trazido em ${dia(h.trazidoEm)}` : undefined}
        onPress={() => entrar('levar')}
      />
      <Text className="mb-2 text-[15px] text-apagado">
        Hábitos, objetivos de juntar dinheiro, tarefas, anotações, listas e compromissos que eram só seus no Homya. Nada é apagado de lá, e trazer de novo não repete nada.
      </Text>
      {h.trazidoEm || h.ligado ? <Linha texto="Abrir o Homya" onPress={abrirHomya} /> : null}

      {erro ? <Aviso>{erro}</Aviso> : null}

      {h.ligado ? (
        <Pressable onPress={() => h.desligar()} accessibilityRole="button" className="mt-6 min-h-toque justify-center self-start active:opacity-70">
          <Text className="text-lg font-bold text-perigo">Desligar</Text>
        </Pressable>
      ) : null}
    </Tela>
  );
}

function Explica({ titulo, resumo, texto, aberto, onPress }: { titulo: string; resumo: string; texto: string; aberto: boolean; onPress: () => void }) {
  return (
    <>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: aberto }} className="min-h-[68px] flex-row items-center gap-3 py-3 active:opacity-70">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-texto">{titulo}</Text>
          <Text className="mt-0.5 text-[15px] text-apagado">{resumo}</Text>
        </View>
        {aberto ? <ChevronDown size={20} color={COR.apagado} /> : <ChevronRight size={20} color={COR.apagado} />}
      </Pressable>
      {aberto ? <Text className="mb-3 text-[17px] leading-6 text-texto">{texto}</Text> : null}
    </>
  );
}

function Linha({ texto, valor, onPress }: { texto: string; valor?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[48px] flex-row items-center gap-3 py-1.5 active:opacity-70">
      <Text className="grow shrink-0 basis-auto max-w-[70%] text-[17px] text-texto">{texto}</Text>
      {valor ? <Text className="shrink text-right text-[17px] text-apagado" numberOfLines={1}>{valor}</Text> : null}
      <ChevronRight size={18} color={COR.apagado} />
    </Pressable>
  );
}
