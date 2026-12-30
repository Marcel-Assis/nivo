/* Nivo Plus (frente 08). Caderno: texto, sem cartões. No grátis, a frase grande diz o que a pessoa já usa (dado real) e a lista
   mostra o que muda no Plus, linha por linha; as opções de preço são escolhas de texto e o botão cheio fica só no fim.
   No Plus, o que ela já usou no mês e "Gerenciar assinatura". Restaurar compras e os links de termos e privacidade ficam perto
   do botão (regras das lojas). As páginas legais moram no site do Homya (homya.app/nivo/…). */
import { router } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Acao, Aviso, Botao, Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { useConta } from '../../dados/conta';
import { useLoja } from '../../dados/loja';
import { comprar, comprasAbertas, type Opcao, type Pacotes, pacotes, PRECOS, restaurar } from '../../plus/compras';
import { atualizarPlano, restam, usePlano } from '../../plus/plano';
import { Check } from 'lucide-react-native';
import { COR } from '../../tema/cores';

const TERMOS = 'https://homya.app/nivo/termos';
const PRIVACIDADE = 'https://homya.app/nivo/privacidade';
const GERENCIAR = Platform.select({
  ios: 'https://apps.apple.com/account/subscriptions',
  android: 'https://play.google.com/store/account/subscriptions',
  default: 'https://play.google.com/store/account/subscriptions',
});

const data = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });

export default function Plus() {
  const { usuario } = useConta();
  const { areas } = useLoja();
  const plano = usePlano();
  const [loja, setLoja] = useState<Pacotes>({});
  const [opcao, setOpcao] = useState<Opcao>('anual');
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; tipo: 'erro' | 'ok' } | null>(null);

  useEffect(() => {
    atualizarPlano();
    if (usuario && comprasAbertas) pacotes(usuario).then(setLoja, () => setLoja({}));
  }, [usuario]);

  /* o anual em destaque (vem escolhido); o vitalício por último, enquanto houver vagas (Marcel, 27/12/2026) */
  const opcoes: Opcao[] = plano.vitalicioRestam > 0 ? ['anual', 'mensal', 'vitalicio'] : ['anual', 'mensal'];

  const assinar = async () => {
    const p = loja[opcao]?.pacote;
    if (!usuario || !p) return;
    setOcupado(true);
    setAviso(null);
    const r = await comprar(usuario, p);
    setOcupado(false);
    if (r === 'ok') setAviso({ texto: 'Pronto, você é Plus. O Nivo já está liberado.', tipo: 'ok' });
    else if (r !== 'cancelou') setAviso({ texto: r, tipo: 'erro' });
  };
  const recuperar = async () => {
    if (!usuario) return router.push('/entrar');
    setOcupado(true);
    setAviso(null);
    const r = await restaurar(usuario);
    setOcupado(false);
    setAviso(
      r === 'ok'
        ? { texto: 'Achei a sua compra. O Plus voltou.', tipo: 'ok' }
        : r === 'nada'
          ? { texto: 'Não achei uma compra do Nivo nesta conta da loja.', tipo: 'erro' }
          : { texto: r, tipo: 'erro' },
    );
  };

  if (plano.plus) {
    const linhas: [string, ReturnType<typeof restam>, number | null][] = [
      ['Conversas com o Nivo', restam(plano.conversas), plano.conversas.limite],
      ['Objetivos novos', restam(plano.planos), plano.planos.limite],
      ['Refazer um objetivo', restam(plano.refazer), plano.refazer.limite],
    ];
    return (
      <Tela voltar="/voce" estreito>
        <Titulo sobre="Nivo">Plus</Titulo>
        <Frase>
          Você é <Marca>Plus</Marca>
          {plano.vitalicio ? ' para sempre.' : plano.ate ? ` até ${data(plano.ate)}.` : '.'}
        </Frase>
        <Secao>Este mês</Secao>
        {linhas.map(([t, r, lim]) => (
          <Linha key={t} texto={t} valor={lim === null ? 'à vontade' : `faltam ${r} de ${lim}`} />
        ))}
        <Text className="mt-2 text-[15px] text-apagado">No dia 1º tudo volta ao começo. Marcar, criar e editar à mão nunca contam.</Text>
        {plano.origem === 'loja' && !plano.vitalicio ? (
          <View className="mt-6">
            <Acao onPress={() => openBrowserAsync(GERENCIAR)}>Gerenciar assinatura</Acao>
          </View>
        ) : null}
        <Rodape onRestaurar={recuperar} ocupado={ocupado} />
        {aviso ? <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso> : null}
      </Tela>
    );
  }

  /* o que muda, com o que a pessoa já usa no grátis */
  /* a trava de áreas só existe quando o banco tem o limite (plus_limites.areas_gratis); desligada, a linha não aparece (antes dizia "3 de 2") */
  const mudancas: [string, string, string][] = [
    ...(plano.areasMax !== null ? [['Áreas', `${areas.length} de ${plano.areasMax}`, 'quantas quiser'] as [string, string, string]] : []),
    /* o grátis (Marcel, 27/12/2026): o plano do começo com 5 ajustes, depois 1 por mês com 3 ajustes cada */
    ['Objetivos do Nivo', `${plano.noGratis.planosMes} por mês`, `${plano.noPlus.planosMes} novos por mês`],
    ['Ajustar um objetivo', `${plano.noGratis.ajustesPorPlano} em cada objetivo`, `até ${plano.noPlus.refazerMes} por mês`],
    ['Conversas', `${plano.noGratis.conversasMes} por mês`, `${plano.noPlus.conversasPrimeiroMes} no 1º mês, depois ${plano.noPlus.conversasMes}`],
    ['Revisão da semana', 'o resumo', 'com o ajuste pronto'],
  ];
  const podeComprar = !!usuario && comprasAbertas && !!loja[opcao];

  return (
    <Tela voltar="/voce" estreito>
      <Titulo sobre="Nivo">Plus</Titulo>
      <Frase>
        O Nivo monta o caminho e <Marca>refaz quando a vida aperta</Marca>.
      </Frase>

      <View className="flex-row pb-1">
        <Text className="flex-1 text-sm text-apagado" />
        <Text className="w-[30%] text-sm text-apagado">Agora</Text>
        <Text className="w-[34%] text-sm text-apagado">No Plus</Text>
      </View>
      {mudancas.map(([t, agora, plus]) => (
        <View key={t} className="min-h-[52px] flex-row items-center py-2">
          <Text className="flex-1 pr-2 text-[17px] text-texto">{t}</Text>
          <Text className="w-[30%] pr-2 text-[15px] text-apagado">{agora}</Text>
          <Text className="w-[34%] text-[15px] font-bold text-texto">{plus}</Text>
        </View>
      ))}
      <Text className="mt-3 text-[15px] text-apagado">
        No começo, o Nivo monta o seu primeiro plano com {plano.noGratis.onboardingAjustes} ajustes, fora o do mês. Hábitos, listas, anotações e planos feitos à mão seguem sem limite no grátis.
      </Text>

      <Secao>Escolha</Secao>
      <View accessibilityRole="radiogroup">
        {opcoes.map(o => {
          const ativa = o === opcao;
          const nome = o === 'vitalicio' ? 'Vitalício' : o === 'anual' ? 'Anual' : 'Mensal';
          const detalhe = o === 'vitalicio' ? `sem renovar · ${plano.vitalicioRestam === 1 ? 'falta 1 vaga' : `faltam ${plano.vitalicioRestam} vagas`}` : PRECOS[o].detalhe;
          return (
            <Pressable
              key={o}
              onPress={() => setOpcao(o)}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativa }}
              className="min-h-[64px] flex-row items-center justify-between py-2 active:opacity-70"
            >
              <View className="flex-1">
                <Text className={`text-xl ${ativa ? 'font-bold text-texto' : 'text-texto'}`}>
                  {ativa ? <Marca>{nome}</Marca> : nome} <Text className="text-[17px] font-normal text-texto">{loja[o]?.preco ?? PRECOS[o].preco}</Text>
                </Text>
                <Text className="mt-0.5 text-[15px] text-apagado">{detalhe}</Text>
              </View>
              {ativa ? <Check size={20} color={COR.texto} strokeWidth={2.4} /> : null}
            </Pressable>
          );
        })}
      </View>

      <View className="mt-6">
        {!usuario ? (
          <Botao href="/entrar">{opcao === 'vitalicio' ? 'Entrar para comprar' : 'Entrar para assinar'}</Botao>
        ) : podeComprar ? (
          <Botao onPress={assinar} desligado={ocupado}>
            {ocupado ? 'Abrindo a loja…' : opcao === 'vitalicio' ? 'Comprar o vitalício' : 'Assinar o Plus'}
          </Botao>
        ) : (
          <>
            <Botao desligado>Assinar o Plus</Botao>
            <Text className="mt-2 text-center text-[15px] text-apagado">
              {Platform.OS === 'web' ? 'A assinatura é feita no app do Nivo, no iPhone ou no Android.' : 'As assinaturas abrem em breve.'}
            </Text>
          </>
        )}
      </View>
      {aviso ? (
        <View className="mt-3">
          <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>
        </View>
      ) : null}
      <Text className="mt-3 text-[15px] leading-5 text-apagado">
        {opcao === 'vitalicio'
          ? `Paga uma vez e não renova. Os limites do mês do Plus valem igual: ${plano.noPlus.conversasPrimeiroMes} conversas no 1º mês e ${plano.noPlus.conversasMes} nos outros, ${plano.noPlus.planosMes} objetivos novos e até ${plano.noPlus.refazerMes} refazer por mês.`
          : 'Renova sozinha no fim de cada período. Cancele quando quiser na loja, até 24 horas antes de renovar.'}
      </Text>
      <Rodape onRestaurar={recuperar} ocupado={ocupado} />
    </Tela>
  );
}

/* Restaurar compras e os links legais: as lojas pedem que fiquem perto da compra */
function Rodape({ onRestaurar, ocupado }: { onRestaurar: () => void; ocupado: boolean }) {
  return (
    <View className="mb-6 mt-4">
      <Acao onPress={ocupado ? undefined : onRestaurar}>Restaurar compras</Acao>
      <View className="mt-1 flex-row gap-5">
        <Pressable accessibilityRole="link" onPress={() => openBrowserAsync(TERMOS)} className="min-h-toque justify-center active:opacity-70">
          <Text className="text-[15px] text-apagado underline">Termos de uso</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => openBrowserAsync(PRIVACIDADE)} className="min-h-toque justify-center active:opacity-70">
          <Text className="text-[15px] text-apagado underline">Privacidade</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Linha({ texto, valor }: { texto: string; valor: string }) {
  return (
    <View className="min-h-[48px] flex-row items-center gap-3 py-1.5">
      <Text className="grow shrink-0 basis-auto text-[17px] text-texto">{texto}</Text>
      <Text className="shrink text-right text-[17px] text-apagado" numberOfLines={1}>{valor}</Text>
    </View>
  );
}
