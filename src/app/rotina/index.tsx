/* Sua rotina (frente 02): a frase do dia ("Hoje é folga" / "Hoje: plantão das 19:00 às 07:00"), os próximos 14 dias pela escala,
   com o que mudou marcado, a escala que vale e os horários de cada tipo de dia. Tocar num dia abre "Mudar este dia".
   Caderno: só texto, sem cartões; o marca-texto só no que é de hoje. */
import { Text, View } from 'react-native';
import { rotinaDoDia, janelasLivres } from '../../blocos/rotina/dias';
import { escalaNoDia, frase, proximasFolgas } from '../../blocos/rotina/escala';
import { useRotina } from '../../blocos/rotina/guardar';
import { Acao, CampoIA, Frase, LinhaBloco, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { curto, hoje, SEMANA_CURTA, somarDias, diaDaSemana } from '../../dados/datas';

const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export default function Rotina() {
  const { rotina, temEscala } = useRotina();
  const dia = hoje();
  const r = rotinaDoDia(rotina, dia);
  const escala = escalaNoDia(rotina.escalas, dia);
  const folga = proximasFolgas(rotina.escalas, rotina.mudancas, somarDias(dia, 1), 1)[0];
  const livre = janelasLivres(r, 30);
  const nome = (d: string) => (d === dia ? 'Hoje' : d === somarDias(dia, 1) ? 'Amanhã' : `${SEMANA_CURTA[diaDaSemana(d)]}, ${curto(d)}`);

  return (
    <Tela voltar="/voce" estreito>
      <CampoIA texto="Mudei de escala" />
      <Titulo sobre="Você">Rotina</Titulo>

      {temEscala ? (
        <Frase>
          Hoje: <Marca>{minuscula(frase(r.trabalho))}</Marca>.
          {folga && r.trabalho.turno ? ` Próxima folga ${nome(folga).toLowerCase()}.` : ''}
        </Frase>
      ) : (
        <>
          <Frase>Conte como é a sua semana de trabalho e o Nivo encaixa os objetivos nela.</Frase>
          <Acao href="/rotina/escala" destaque>Escolher a escala</Acao>
        </>
      )}

      {temEscala ? (
        <>
          {livre.length ? (
            <Text className="-mt-3 mb-2 text-[15px] text-apagado">
              Livre hoje: {livre.map(j => `${j.inicio} às ${j.fim}`).join(' · ')}
            </Text>
          ) : null}

          <Secao>Próximos dias</Secao>
          {Array.from({ length: 14 }, (_, i) => somarDias(dia, i)).map(d => {
            const x = rotinaDoDia(rotina, d);
            const t = x.trabalho.turno;
            const estado = t ? `${t.inicio} às ${t.fim}` : x.trabalho.saidaDaNoite ? 'saindo do plantão' : 'folga';
            return (
              <LinhaBloco
                key={d}
                nome={`${nome(d)}${x.trabalho.mudou ? ' · mudou' : ''}`}
                estado={estado}
                destaque={d === dia}
                href={{ pathname: '/rotina/dia', params: { dia: d } }}
              />
            );
          })}

          <Secao>Escala</Secao>
          <LinhaBloco nome={escala?.tipo === 'semana' ? 'Segunda a sexta' : escala?.nome ?? 'Sem escala'} estado="mudar" href="/rotina/escala" />
          <Text className="mt-1 text-[15px] text-apagado">Mudar a escala vale daqui para a frente. Os dias que passaram ficam como foram.</Text>
        </>
      ) : null}

      <Secao>Seus dias</Secao>
      {rotina.tipos.map(t => (
        <View key={t.id} className="min-h-toque justify-center py-1.5">
          <Text className="text-lg font-semibold text-texto">{t.nome}</Text>
          <Text className="text-[15px] text-apagado">acorda {t.acordar} · dorme {t.dormir}</Text>
        </View>
      ))}
    </Tela>
  );
}
