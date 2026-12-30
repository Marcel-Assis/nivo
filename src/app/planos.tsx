/* Todos os planos num lugar só (Marcel, 27/12/2026: "um local que eu veja e consiga apagar/editar, manualmente e com o coach"):
   andando, pausados e terminados, com a área e o estado. O › abre a página do plano, onde ficam Editar (à mão, abre no resumo),
   Mudar com o Nivo (a conversa do plano) e Apagar (pergunta antes). Abre por Áreas › Todos os planos e por Você. */
import { Text, View } from 'react-native';
import { Acao, Frase, LinhaBloco, Secao, Tela, Titulo } from '../components/ui';
import { hoje } from '../dados/datas';
import { AVULSOS, useLoja } from '../dados/loja';
import { estadoNaLista, porGrupo } from '../dados/planos';

export default function Planos() {
  const { planos, areas } = useLoja();
  const grupos = porGrupo(planos, AVULSOS);
  const dia = hoje();
  return (
    <Tela voltar="/areas" estreito>
      <Titulo>Objetivos</Titulo>
      {!grupos.length ? <Frase>Seus objetivos aparecem aqui: os que estão andando, os pausados e os que terminaram.</Frase> : null}
      {grupos.map(g => (
        <View key={g.status} className="mb-3">
          <Secao>{g.titulo}</Secao>
          {g.planos.map(p => {
            const a = areas.find(x => x.id === p.area);
            return <LinhaBloco key={p.id} nome={p.nome} estado={estadoNaLista(p, dia, a?.nome)} ponto={a?.cor} href={`/plano/${p.id}`} />;
          })}
        </View>
      ))}
      <View className="mt-3">
        <Acao mais href="/plano/editar">
          Novo objetivo
        </Acao>
        <Acao href="/conversa">Montar um objetivo com o Nivo</Acao>
      </View>
      {grupos.length ? <Text className="mt-4 text-[15px] text-apagado">Abra um objetivo para editar, mudar com o Nivo ou apagar.</Text> : null}
    </Tela>
  );
}
