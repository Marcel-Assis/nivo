/* A nota de cada área, de 0 a 10 (a Roda da Vida clássica: "como está hoje?"). Uma linha por área: o nome e, à direita,
   o − e o + (Redondo, 44 px) com o número no meio. Sem nota, o número é "—" e o primeiro toque põe 5.
   Usada no começo (/comecar, onde as áreas com nota viram as áreas da pessoa) e em /roda/nota (quem já usa, uma vez por mês).
   salvarNotas grava: cria as áreas novas que ganharam nota e acrescenta a nota de hoje nas que já existem. */
import { Text, View } from 'react-native';
import type { Area } from '../dados/tipos';
import { CORES_AREA } from '../tema/useCores';
import { Redondo } from './ui';

export const CLASSICAS = ['Saúde', 'Saúde mental', 'Profissional', 'Dinheiro', 'Relacionamentos', 'Família', 'Lazer', 'Espiritual'];
const igual = (a: string, b: string) => a.trim().toLocaleLowerCase('pt-BR') === b.trim().toLocaleLowerCase('pt-BR');

/* as linhas: as áreas da pessoa e, com classicas, as clássicas que ela ainda não tem */
export const linhasDaNota = (areas: Area[], classicas: boolean) => [
  ...areas.map(a => ({ chave: a.id, nome: a.nome, area: a as Area | undefined })),
  ...(classicas ? CLASSICAS.filter(n => !areas.some(a => igual(a.nome, n))).map(n => ({ chave: `+${n}`, nome: n, area: undefined })) : []),
];

export function NotaAreas({ linhas, notas, mudar }: { linhas: { chave: string; nome: string }[]; notas: Record<string, number>; mudar: (chave: string, n: number) => void }) {
  return (
    <View>
      {linhas.map(l => {
        const n = notas[l.chave];
        const tem = n !== undefined;
        return (
          <View key={l.chave} className="min-h-[60px] flex-row items-center gap-3 py-1">
            <Text className={`flex-1 text-[17px] ${tem ? 'font-semibold text-texto' : 'text-texto'}`} numberOfLines={1}>
              {l.nome}
            </Text>
            <Redondo sinal="menos" rotulo={`Baixar a nota de ${l.nome}`} onPress={() => mudar(l.chave, tem ? Math.max(0, n - 1) : 5)} />
            <Text className={`w-9 text-center font-titulo text-[22px] font-bold ${tem ? 'text-texto' : 'text-apagado'}`} accessibilityLabel={tem ? `${l.nome}: ${n} de 10` : `${l.nome}: sem nota`}>
              {tem ? n : '—'}
            </Text>
            <Redondo sinal="mais" rotulo={`Subir a nota de ${l.nome}`} onPress={() => mudar(l.chave, tem ? Math.min(10, n + 1) : 5)} />
          </View>
        );
      })}
    </View>
  );
}

/* grava as notas de hoje: área nova para a clássica que ganhou nota, nota nova (ou trocada, se já deu hoje) na que existe */
export function salvarNotas(
  linhas: { chave: string; nome: string; area?: Area }[],
  notas: Record<string, number>,
  dia: string,
  loja: { areas: Area[]; criarArea: (nome: string, cor: Area['cor']) => Area; mudarArea: (id: string, patch: Partial<Pick<Area, 'notas'>>) => void },
) {
  let quantas = loja.areas.length;
  for (const l of linhas) {
    const nota = notas[l.chave];
    if (nota === undefined) continue;
    const area = l.area ?? loja.criarArea(l.nome, CORES_AREA[quantas++ % CORES_AREA.length].k);
    const antes = (l.area?.notas ?? []).filter(x => x.dia !== dia);
    loja.mudarArea(area.id, { notas: [...antes, { dia, nota }].slice(-24) });
  }
}
