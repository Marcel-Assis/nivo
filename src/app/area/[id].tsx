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
import { useLoja, visivel } from '../../dados/loja';
import { ObjetivosDaArea } from '../../components/ObjetivosDaArea';
import { hoje } from '../../dados/datas';
import { deOndeVeio, faltam as faltamNaRoda, NOTA_DIAS, notaDe, numero, roda } from '../../dados/roda';
import { perguntasDa } from '../../dados/comoEsta';
import { curto, entre } from '../../dados/datas';
import { useDepois } from '../../lib/perguntasDepois';

export default function AreaPorDentro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { areas, planos, pronto, feitos } = useLoja();
  const f03 = useLoja03(); // frente 03: tarefas, listas e anotações
  const f04 = useLoja04(); // frente 04: dinheiro
  const area = areas.find(a => a.id === id);
  const [abrir, setAbrir] = useState(false);
  const depois = useDepois();
  if (!area)
    return (
      <Tela voltar="/areas" estreito>
        <Titulo>{pronto ? 'Esta área não existe mais' : ''}</Titulo>
        {pronto ? <Acao href="/areas">Ver as áreas</Acao> : null}
      </Tela>
    );
  const temBloco = blocosDa({ area, planos, f03, f04 }).filter(b => !['planos', 'habitos'].includes(b.bloco.id)); // a área por objetivos (Marcel, 30/12/2026): os planos e hábitos ficam em ObjetivosDaArea
  const faltam = BLOCOS.filter(b => b.criar && b.novo && !temBloco.some(x => x.bloco.id === b.id));
  /* as perguntas da área (parte 5): o convite aparece ao entrar, enquanto não respondeu ou quando a nota passou de 30 dias;
     "Agora não" guarda por 30 dias neste aparelho. As de saúde contam só depois do aceite (são opcionais) */
  const nPerguntas = perguntasDa(area.nome).filter(p => !p.saude).length;
  const ultima = notaDe(area);
  const convidar = nPerguntas > 0 && (!ultima?.respostas || entre(ultima.dia, hoje()) >= NOTA_DIAS) && !depois.adiou(area.id);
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
      {/* o número da área na Roda da Vida (src/dados/roda.ts): começa na nota e sobe com os passos dos planos */}
      {(() => {
        const n = roda([area], planos, feitos, hoje())[0];
        const f = faltamNaRoda(n);
        return (
          <Text className="-mt-2 mb-2 text-[15px] text-apagado">
            Na roda: {numero(n)} de 10{f ? ` · faltam ${f} ${f === 1 ? 'passo' : 'passos'} para o ${numero(n) + 1}` : ''}
          </Text>
        );
      })()}
      {/* as perguntas da área (parte 5): o convite aparece ao entrar, enquanto não respondeu ou quando a nota passou de 30 dias;
         "Agora não" guarda por 30 dias neste aparelho */}
      {convidar ? (
        <View className="mb-2 mt-4">
          <Text className="text-[17px] leading-6 text-texto">
            {notaDe(area)?.respostas
              ? `A sua nota de ${area.nome} tem mais de 30 dias. Ela ainda combina com você?`
              : `Como está ${area.nome} para você? ${nPerguntas} frases curtas deixam a nota mais perto de você e ajudam o Nivo a saber por onde começar.`}
          </Text>
          <View className="mt-2 flex-row flex-wrap items-center gap-x-4">
            <Acao ir href={{ pathname: '/area/perguntas', params: { id: area.id } }}>
              {`Responder as ${nPerguntas} frases`}
            </Acao>
            <Pressable accessibilityRole="button" onPress={() => depois.adiar(area.id)} className="my-1 min-h-toque justify-center active:opacity-70">
              <Text className="text-[17px] text-apagado">Agora não</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      <ObjetivosDaArea area={area} />
      {/* as áreas se ligam (Marcel, 30/12/2026: "ter mais dinheiro requer um trabalho melhor, que requer estudo"): os objetivos de outras
         áreas que também ajudam esta (Plano.ajuda). Só mostra; os passos deles somam na área de cada um */}
      {(() => {
        const ajudam = planos.filter(p => visivel(p) && p.status === 'ativo' && p.area !== area.id && p.ajuda?.includes(area.id));
        return ajudam.length ? (
          <Cartao cor={area.cor} className="mt-6">
            <BlocoCab titulo={`Também ajudam ${area.nome}`} />
            {ajudam.map(p => (
              <LinhaBloco key={p.id} nome={p.nome} estado={areas.find(a => a.id === p.area)?.nome} href={`/plano/${p.id}`} />
            ))}
          </Cartao>
        ) : null;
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
      {/* Novo objetivo e Adicionar à área lado a lado (layout, 31/12/2026: antes, duas pílulas soltas uma embaixo da outra) */}
      <View className="mt-6 flex-row flex-wrap gap-x-3">
        <Acao mais href={{ pathname: '/plano/editar', params: { area: area.id } }}>
          Novo objetivo
        </Acao>
        {faltam.length && !abrir ? (
          <Acao mais onPress={() => setAbrir(true)}>
            Adicionar à área
          </Acao>
        ) : null}
      </View>
      {faltam.length && abrir ? (
        <View className="mt-4">
          <Text className="mb-1 text-[15px] text-apagado">Adicionar à área</Text>
          {faltam.map(b => (
            <LinhaBloco key={b.id} nome={b.criar!} href={b.novo!({ area, planos, f03, f04 })} />
          ))}
        </View>
      ) : null}
      {/* de onde veio o que a área somou desde a nota: cada objetivo com o que ele somou; tocar abre o objetivo, onde a área se corrige */}
      {(() => {
        const v = deOndeVeio(area, planos, feitos);
        return v.length ? (
          <View className="mt-8">
            <Text className="mb-1 text-[15px] text-apagado">De onde veio o que {area.nome} somou na roda</Text>
            {v.map(x => (
              <LinhaBloco key={x.plano.id} nome={x.plano.nome} estado={`+${x.somou.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} · ${x.pontos} ${x.pontos === 1 ? 'passo' : 'passos'}`} href={`/plano/${x.plano.id}`} />
            ))}
            <Text className="mt-1 text-[13px] text-apagado">No máximo 3 passos por objetivo contam por dia. Objetivo na área errada? Abra e mude a área: os passos vão junto.</Text>
          </View>
        ) : null;
      })()}
      {/* refazer as perguntas quando quiser: uma linha discreta no fim */}
      {nPerguntas && !convidar ? (
        <View className="mt-8">
          <LinhaBloco
            nome="Perguntas da área"
            estado={ultima?.respostas ? curto(ultima.dia) : `${nPerguntas} frases`}
            href={{ pathname: '/area/perguntas', params: { id: area.id } }}
          />
        </View>
      ) : null}
    </Tela>
  );
}
