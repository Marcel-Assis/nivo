/* O que entra (frente 04): as fontes de renda (salário de valor certo, freela que varia) e o que caiu no mês. A renda do mês soma
   as fontes de valor certo e tudo o que caiu; a fonte que varia entra pelo que caiu. Antes de cair, o mês planeja pela média. */
import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { Acao, Frase, Item, Marca, Secao, Tela, Titulo } from '../../../components/ui';
import { curto, hoje } from '../../../dados/datas';
import { useLoja04 } from '../../../blocos/dinheiro/loja04';
import { Linha, Mes, Nota, Pronta } from '../../../blocos/dinheiro/pecas';
import * as D from '../../../blocos/dinheiro/regras';

export default function RendaPronta() {
  return <Pronta>{() => <Renda />}</Pronta>;
}

function Renda() {
  const f04 = useLoja04();
  const agora = D.mesDe(hoje());
  const [mes, setMes] = useState(agora);
  const fontes = f04.fontes.filter(f => D.fonteNoMes(f, mes));
  const caiu = f04.entradas.filter(e => D.mesDe(e.dia) === mes).sort((a, b) => b.dia.localeCompare(a.dia));
  const renda = D.rendaDoMes(f04, mes);
  const prevista = D.rendaPrevista(f04, mes);
  return (
    <Tela voltar="/dinheiro" estreito>
      <Mes mes={mes} hojeMes={agora} onMes={setMes} />
      <Titulo>O que entra</Titulo>
      <Frase>
        {renda || prevista ? (
          <>
            {mes > agora || !renda ? 'Devem entrar' : 'Entram'} <Marca>{D.reais(renda || prevista)}</Marca> em {D.nomeDoMes(mes)}.
          </>
        ) : (
          'Quanto entra por mês?'
        )}
      </Frase>

      <Secao>De onde vem</Secao>
      {fontes.map(f => (
        <Linha key={f.id} texto={f.nome} valor={f.valor != null ? `${D.reais(f.valor)}${f.dia ? ` · dia ${f.dia}` : ''}` : 'varia'} href={{ pathname: '/dinheiro/renda/[id]', params: { id: f.id, tipo: 'fonte' } }} />
      ))}
      {!fontes.length ? <Nota>Salário, aposentadoria, mesada, freela: cada um é uma fonte. O que muda todo mês fica sem valor e entra pelo que caiu.</Nota> : null}
      <Acao mais href={{ pathname: '/dinheiro/renda/[id]', params: { id: 'nova', tipo: 'fonte' } }}>
        Nova fonte
      </Acao>

      <Secao>{`O que caiu em ${D.nomeDoMes(mes)}`}</Secao>
      {caiu.map(e => (
        <Item
          key={e.id}
          titulo={e.nome}
          detalhe={curto(e.dia)}
          onAbrir={() => router.push({ pathname: '/dinheiro/renda/[id]', params: { id: e.id, tipo: 'entrada' } })}
          direita={<Text className="text-[17px] text-texto">{D.reais(e.valor)}</Text>}
        />
      ))}
      {!caiu.length ? <Text className="py-1.5 text-[17px] text-apagado">Nada anotado ainda.</Text> : null}
      <Acao mais href={{ pathname: '/dinheiro/renda/[id]', params: { id: 'nova', tipo: 'entrada' } }}>
        Anotar o que caiu
      </Acao>
    </Tela>
  );
}
