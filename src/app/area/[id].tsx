/* A área por dentro (Caderno, prancha m5): "● Área" em cinza, o nome grande e os blocos do registro (Planos, Hábitos…), cada um com
   o título e o + que cria ali; as linhas dizem o nome e o estado em cinza. "Editar" no alto, à direita, muda o nome e a cor.
   Os blocos vêm de src/blocos/registro.ts: cada frente acrescenta os seus lá, sem mexer nesta tela. */
import { Link, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { BLOCOS, blocosDa } from '../../blocos/registro';
import { useLoja03 } from '../../blocos/tarefas/loja03';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Acao, BlocoCab, CampoIA, Cartao, LinhaBloco, Tela, Titulo } from '../../components/ui';
import { useLoja } from '../../dados/loja';

export default function AreaPorDentro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { areas, planos, pronto } = useLoja();
  const f03 = useLoja03(); // frente 03: tarefas, listas e anotações
  const f04 = useLoja04(); // frente 04: dinheiro
  const area = areas.find(a => a.id === id);
  if (!area)
    return (
      <Tela voltar="/areas" estreito>
        <Titulo>{pronto ? 'Esta área não existe mais' : ''}</Titulo>
        {pronto ? <Acao href="/areas">Ver as áreas</Acao> : null}
      </Tela>
    );
  return (
    <Tela
      voltar="/areas"
      estreito
      direita={
        <Link href={{ pathname: '/area/nova', params: { id: area.id } }} asChild>
          <Pressable accessibilityRole="button" className="-mr-1 min-h-toque justify-center px-1 active:opacity-70">
            <Text className="text-[17px] font-semibold text-texto">Editar</Text>
          </Pressable>
        </Link>
      }
    >
      <CampoIA texto={`O que falta em ${area.nome.toLowerCase()}?`} area={area.id} />
      <Titulo sobre="Área" ponto={area.cor}>
        {area.nome}
      </Titulo>
      {blocosDa({ area, planos, f03, f04 }).map(({ bloco, linhas }) => (
        <Cartao key={bloco.id} cor={area.cor} className="mt-5">
          <BlocoCab titulo={bloco.nome} novo={bloco.novo?.({ area, planos, f03, f04 })} />
          {linhas.length ? (
            linhas.map(l => <LinhaBloco key={l.id} nome={l.nome} estado={l.estado} href={l.href} destaque={l.destaque} />)
          ) : (
            <Text className="py-1.5 text-[17px] text-apagado">Nenhum ainda. Toque no + para montar o seu.</Text>
          )}
        </Cartao>
      ))}
      {/* os blocos que ainda não têm nada nesta área: "+ Nova tarefa", "+ Nova lista"… para começar */}
      <View className="mt-6">
        {BLOCOS.filter(b => b.criar && b.novo && !blocosDa({ area, planos, f03, f04 }).some(x => x.bloco.id === b.id)).map(b => (
          <Acao key={b.id} mais href={b.novo!({ area, planos, f03, f04 })}>
            {b.criar!}
          </Acao>
        ))}
      </View>
    </Tela>
  );
}
