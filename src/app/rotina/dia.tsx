/* Mudar um dia (frente 02): imprevisto, folga extra, plantão extra, trocar com outro dia ou atrasar. A escala não muda;
   só este dia. Desfazer volta ao que a escala diz. Sem "tem certeza?": cada escolha grava e o aviso de baixo tem Desfazer. */
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { diaDeTrabalho, escalaNoDia, frase, somar } from '../../blocos/rotina/escala';
import { useRotina } from '../../blocos/rotina/guardar';
import { Acao, Desfazer, Escolha, Frase, Secao, Tela, Titulo } from '../../components/ui';
import { curto, diaDaSemana, hoje, SEMANA_CURTA } from '../../dados/datas';
import type { ConfigRotina } from '../../blocos/rotina/dias';

export default function MudarDia() {
  const { dia = hoje() } = useLocalSearchParams<{ dia: string }>();
  const { rotina, mudarDia, trocar, desfazer, voltar } = useRotina();
  const [aviso, setAviso] = useState<{ texto: string; antes: ConfigRotina }>();
  const d = diaDeTrabalho(rotina.escalas, rotina.mudancas, dia);
  const semMudanca = diaDeTrabalho(rotina.escalas, {}, dia);
  const e = escalaNoDia(rotina.escalas, dia);
  const turnos = e ? (e.tipo === 'semana' ? [e.turno] : e.turnos) : [];
  const nome = (x: string) => `${x === hoje() ? 'hoje' : SEMANA_CURTA[diaDaSemana(x)]}, ${curto(x)}`;
  const feito = (texto: string, f: () => void) => { const antes = rotina; f(); setAviso({ texto, antes }); };
  /* para trocar: os próximos dias com o contrário deste (folga ↔ trabalho) */
  const outros = Array.from({ length: 14 }, (_, i) => somar(dia, i + 1)).filter(x => !!diaDeTrabalho(rotina.escalas, rotina.mudancas, x).turno !== !!d.turno).slice(0, 4);

  return (
    <Tela voltar="/rotina" estreito>
      <Titulo sobre={nome(dia)}>Mudar este dia</Titulo>
      <Frase>{frase(d)}.</Frase>
      {d.mudou ? (
        <>
          <Text className="-mt-4 mb-2 text-[15px] text-apagado">Pela escala seria: {frase(semMudanca).toLowerCase()}.</Text>
          <Acao onPress={() => feito('Voltou ao que a escala diz.', () => desfazer(dia))}>Voltar ao que a escala diz</Acao>
        </>
      ) : null}

      <Secao>O que muda?</Secao>
      {d.turno ? (
        <Escolha onPress={() => feito('Este dia virou folga.', () => mudarDia(dia, { tipo: 'folga' }))}>Vou folgar</Escolha>
      ) : (
        turnos.map(t => (
          <Escolha key={t.id} onPress={() => feito('Plantão extra anotado.', () => mudarDia(dia, { tipo: 'turno', turno: t.id }))}>
            {`Vou trabalhar (${t.inicio} às ${t.fim})`}
          </Escolha>
        ))
      )}
      {d.turno
        ? [60, 120].map(m => (
            <Escolha key={m} onPress={() => feito(`Começa ${m / 60} h mais tarde.`, () => mudarDia(dia, { tipo: 'atrasar', minutos: m }))}>
              {`Começo ${m / 60} h mais tarde`}
            </Escolha>
          ))
        : null}

      {outros.length ? (
        <>
          <Secao>Trocar com outro dia</Secao>
          {outros.map(x => (
            <Escolha key={x} onPress={() => feito(`Trocado com ${nome(x)}.`, () => trocar(dia, x))}>
              {nome(x).replace(/^./, c => c.toUpperCase())}
            </Escolha>
          ))}
        </>
      ) : null}
      <Text className="mt-3 text-[15px] text-apagado">Só este dia muda. A escala continua a mesma.</Text>

      {aviso ? <Desfazer texto={aviso.texto} onDesfazer={() => (voltar(aviso.antes), setAviso(undefined))} onFim={() => setAviso(undefined)} /> : null}
    </Tela>
  );
}
