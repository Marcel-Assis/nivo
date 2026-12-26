/* Avisos (Você › Avisos, frente 02): ligar, o silêncio da noite, quantos por dia no máximo, de onde vêm e os próximos.
   No navegador, o aviso só toca com o Nivo aberto; no app do celular, toca com ele fechado. Caderno: só texto. */
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { mudarPreferencias, pedirPermissao, useAvisos } from '../../blocos/avisos/avisos';
import { horaValida } from '../../blocos/avisos/regras';
import { Campo, CampoIA, Escolha, Ficha, LinhaBloco, Secao, Tela, Titulo } from '../../components/ui';
import { diasPorExtenso } from '../../dados/datas';

const NOMES: Record<string, string> = { habitos: 'Hábitos', tarefas: 'Tarefas', remedios: 'Remédios', compromissos: 'Compromissos', notas: 'Anotações' };

export default function Avisos() {
  const { prefs, porOrigem, vale, fora } = useAvisos();
  const [negado, setNegado] = useState(false);
  const [de, setDe] = useState<string>();
  const [ate, setAte] = useState<string>();
  const ligar = async (sim: boolean) => {
    if (!sim) return mudarPreferencias({ ligado: false });
    const ok = await pedirPermissao();
    setNegado(!ok);
    if (ok) mudarPreferencias({ ligado: true });
  };
  const salvarHora = (k: 'silencioDe' | 'silencioAte', v?: string) => { if (v && horaValida(v)) mudarPreferencias({ [k]: v }); };

  return (
    <Tela voltar="/voce" estreito>
      <CampoIA texto="Me avise de beber água" />
      <Titulo sobre="Você">Avisos</Titulo>
      <Escolha ativa={prefs.ligado} onPress={() => ligar(true)}>Avisar no horário</Escolha>
      <Escolha ativa={!prefs.ligado} onPress={() => ligar(false)}>Não avisar</Escolha>
      {negado ? <Text className="mb-2 text-[15px] text-perigo">O aparelho não deixou. Libere os avisos do Nivo nos ajustes do celular ou do navegador.</Text> : null}
      {Platform.OS === 'web' ? <Text className="mb-2 text-[15px] text-apagado">No navegador, o aviso só toca com o Nivo aberto. No app do celular, toca com ele fechado.</Text> : null}

      {prefs.ligado ? (
        <>
          <Secao>Silêncio da noite</Secao>
          <View className="flex-row gap-3">
            <View className="flex-1"><Campo rotulo="Das" value={de ?? prefs.silencioDe} onChangeText={setDe} onBlur={() => (salvarHora('silencioDe', de), setDe(undefined))} inputMode="numeric" /></View>
            <View className="flex-1"><Campo rotulo="Até" value={ate ?? prefs.silencioAte} onChangeText={setAte} onBlur={() => (salvarHora('silencioAte', ate), setAte(undefined))} inputMode="numeric" /></View>
          </View>

          <Secao>No máximo por dia</Secao>
          <View className="flex-row gap-4">
            {[6, 12, 20].map(n => <Ficha key={n} ativa={prefs.porDia === n} onPress={() => mudarPreferencias({ porDia: n })}>{String(n)}</Ficha>)}
          </View>
          {fora ? <Text className="text-[15px] text-apagado">{`${fora} ${fora === 1 ? 'aviso ficou' : 'avisos ficaram'} de fora pelo limite ou pelo silêncio.`}</Text> : null}

          {Object.keys(porOrigem).filter(o => porOrigem[o].length).length ? <Secao>De onde vêm</Secao> : null}
          {Object.keys(porOrigem).filter(o => porOrigem[o].length).map(o => {
            const on = prefs.origens[o] !== false;
            return <Escolha key={o} ativa={on} onPress={() => mudarPreferencias({ origens: { ...prefs.origens, [o]: !on } })}>{`${NOMES[o] ?? o} (${porOrigem[o].length})`}</Escolha>;
          })}

          <Secao>Avisos</Secao>
          {vale.length ? (
            vale.slice(0, 12).map(a => <LinhaBloco key={`${a.origem}:${a.id}`} nome={a.titulo} estado={`${a.hora} · ${a.data ?? diasPorExtenso(a.dias?.length ? a.dias : [0, 1, 2, 3, 4, 5, 6])}`} />)
          ) : (
            <Text className="text-[17px] text-apagado">Nada para avisar ainda. Hábitos com hora no plano entram aqui sozinhos.</Text>
          )}
        </>
      ) : null}
    </Tela>
  );
}
