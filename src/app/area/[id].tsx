/* A área por dentro (Caderno, prancha m5): "● Área" em cinza, o nome grande e os blocos do registro (Planos, Hábitos…), cada um com
   o título e o + que cria ali; as linhas dizem o nome e o estado em cinza. "Editar" no alto, à direita, muda o nome e a cor.
   Os blocos vêm de src/blocos/registro.ts: cada frente acrescenta os seus lá, sem mexer nesta tela. */
import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BLOCOS, blocosDa } from '../../blocos/registro';
import { useLoja03 } from '../../blocos/tarefas/loja03';
import { useLoja04 } from '../../blocos/dinheiro/loja04';
import { Acao, BlocoCab, CampoIA, Cartao, LinhaBloco, Tela, Titulo } from '../../components/ui';
import { useLoja } from '../../dados/loja';
import { hoje } from '../../dados/datas';
import { roda } from '../../dados/roda';

export default function AreaPorDentro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { areas, planos, pronto, feitos } = useLoja();
  const f03 = useLoja03(); // frente 03: tarefas, listas e anotações
  const f04 = useLoja04(); // frente 04: dinheiro
  const area = areas.find(a => a.id === id);
  const [abrir, setAbrir] = useState(false);
  if (!area)
    return (
      <Tela voltar="/areas" estreito>
        <Titulo>{pronto ? 'Esta área não existe mais' : ''}</Titulo>
        {pronto ? <Acao href="/areas">Ver as áreas</Acao> : null}
      </Tela>
    );
  const temBloco = blocosDa({ area, planos, f03, f04 });
  const faltam = BLOCOS.filter(b => b.criar && b.novo && !temBloco.some(x => x.bloco.id === b.id));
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
      {/* o nível da área na Roda da Vida (src/dados/roda.ts): só sobe */}
      {(() => {
        const n = roda([area], planos, feitos, hoje())[0];
        return (
          <Text className="-mt-2 mb-2 text-[15px] text-apagado">
            Nível {n.nivel} na roda{n.falta ? ` · faltam ${n.falta} ${n.falta === 1 ? 'passo' : 'passos'} para o ${n.nivel + 1}` : ''}
          </Text>
        );
      })()}
      {temBloco.map(({ bloco, linhas }) => (
        <Cartao key={bloco.id} cor={area.cor} className="mt-5">
          <BlocoCab titulo={bloco.nome} novo={bloco.novo?.({ area, planos, f03, f04 })} />
          {linhas.length ? (
            linhas.map(l => <LinhaBloco key={l.id} nome={l.nome} estado={l.estado} href={l.href} destaque={l.destaque} />)
          ) : (
            <Text className="py-1.5 text-[17px] text-apagado">Nenhum ainda. Toque no + para montar o seu.</Text>
          )}
        </Cartao>
      ))}
      {/* os blocos que ainda não têm nada nesta área ficam numa linha só, "+ Adicionar à área", que abre a escolha ali mesmo
         (curadoria, 27/12/2026: antes eram três ou mais "+ Nova…" soltos no fim) */}
      {faltam.length ? (
        <View className="mt-6">
          {abrir ? (
            <>
              <Text className="mb-1 text-[15px] text-apagado">Adicionar à área</Text>
              {faltam.map(b => (
                <LinhaBloco key={b.id} nome={b.criar!} href={b.novo!({ area, planos, f03, f04 })} />
              ))}
            </>
          ) : (
            <Acao mais onPress={() => setAbrir(true)}>
              Adicionar à área
            </Acao>
          )}
        </View>
      ) : null}
    </Tela>
  );
}
