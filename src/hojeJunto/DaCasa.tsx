/* Frente 07 · o bloco "Da casa" no Hoje (print aprovado pelo Gus em 25/12/2026, docs/referencias/hoje-junto/2-hoje-do-nivo.png).
   Vem depois do que é da pessoa: as tarefas da casa de hoje que são dela e as contas que ela paga, sem valor (o dinheiro da casa fica
   no Homya). Marcar aqui vale no Homya. Fim: "Abrir o Homya". Quando o principal é o Homya ("No Homya"), o Nivo mostra só a linha
   "A casa está no Homya". Sem ligação, nada aparece. */
import { router } from 'expo-router';
import { ArrowUpRight, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Aviso, Item, Pequena } from '../components/ui';
import { abrirHomya } from '../importar/entrar';
import { COR } from '../tema/cores';
import { useHomya } from './HojeJunto';
import type { ItemDaCasa } from './regras';

const detalhe = (i: ItemDaCasa) =>
  i.tipo === 'conta' ? `Conta · você paga${i.atrasada ? ' · venceu ontem' : ''}` : ['Casa', i.hora, i.atrasada ? 'era para ontem' : null].filter(Boolean).join(' · ');
const titulo = (i: ItemDaCasa) => (i.tipo === 'conta' ? `${i.titulo} ${i.atrasada ? 'venceu' : 'vence hoje'}` : i.titulo);

/** Quantas coisas da casa ainda faltam hoje (a frase do alto do Hoje soma). */
export function useFaltaDaCasa() {
  const h = useHomya();
  return h.onde === 'homya' ? 0 : h.daCasa.filter(i => !i.feito).length;
}

export function DaCasa() {
  const h = useHomya();
  const [aviso, setAviso] = useState<string | null>(null);
  if (!h.ligado) return null;
  if (h.entrar)
    return <LinhaHomya titulo="Entre com o Homya de novo" detalhe="para ver o que é seu da casa hoje" href="/homya" />;
  if (h.onde === 'homya') {
    const n = h.daCasa.filter(i => !i.feito).length;
    return <LinhaHomya titulo="A casa está no Homya" detalhe={n ? `${n} ${n === 1 ? 'coisa sua' : 'coisas suas'} lá hoje` : 'nada seu lá hoje'} />;
  }
  if (!h.daCasa.length) return null;
  const marcar = async (i: ItemDaCasa) => {
    setAviso(null);
    const r = await h.marcar(i);
    if (r === 'pague') setAviso(`${i.titulo}: esta conta se paga pelo Homya.`);
    if (r === 'depois') setAviso('Sem internet: avisamos o Homya quando a conexão voltar.');
  };
  return (
    <View>
      <View className="mb-1 mt-5 flex-row items-center gap-1.5">
        <Text className="text-sm font-bold text-texto">Da casa</Text>
        <Text className="text-sm text-apagado">· do Homya</Text>
      </View>
      {h.daCasa.map(i =>
        i.tipo === 'conta' ? (
          <Item
            key={i.id}
            titulo={titulo(i)}
            detalhe={detalhe(i)}
            feito={i.feito}
            direita={
              i.feito ? null : i.pode_pagar ? (
                <Pequena onPress={() => marcar(i)} rotulo={`Paguei ${i.titulo}`}>
                  Paguei
                </Pequena>
              ) : (
                <Pequena onPress={abrirHomya} rotulo={`Pagar ${i.titulo} no Homya`}>
                  Pagar no Homya
                </Pequena>
              )
            }
          />
        ) : (
          <Item key={i.id} titulo={titulo(i)} detalhe={detalhe(i)} feito={i.feito} onMarcar={i.feito ? undefined : () => marcar(i)} />
        ),
      )}
      {aviso ? <Aviso>{aviso}</Aviso> : null}
      <Pressable onPress={abrirHomya} accessibilityRole="link" className="min-h-toque flex-row items-center gap-1.5 self-start active:opacity-70">
        <Text className="text-[17px] text-apagado">Abrir o Homya</Text>
        <ArrowUpRight size={18} color={COR.apagado} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

function LinhaHomya({ titulo, detalhe, href }: { titulo: string; detalhe: string; href?: '/homya' }) {
  return (
    <Pressable
      onPress={href ? () => router.push(href) : abrirHomya}
      accessibilityRole="link"
      className="mt-5 min-h-[68px] flex-row items-center gap-3 py-3 active:opacity-70"
    >
      <View className="flex-1">
        <Text className="text-lg font-semibold text-texto">{titulo}</Text>
        <Text className="mt-0.5 text-[15px] text-apagado">{detalhe}</Text>
      </View>
      {href ? <ChevronRight size={20} color={COR.texto} strokeWidth={2} /> : <ArrowUpRight size={20} color={COR.texto} strokeWidth={2} />}
    </Pressable>
  );
}
