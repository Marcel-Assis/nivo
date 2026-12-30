/* A montagem do plano ao vivo (frente 05; Marcel, 27/12/2026): enquanto o Nivo monta, a conversa mostra o que ele está fazendo,
   linha a linha, na ordem em que acontece: cada busca na web ("Procurei: …"), juntar com o que sabe da pessoa e cada grupo do
   plano. O que já passou ganha o ✓; o que está acontecendo agora fica com o marca-texto. Nada aqui é inventado: cada linha é um
   evento que a função nivo-ia mandou. */
import { Check } from 'lucide-react-native';
import { Text, View } from 'react-native';
import type { Fase } from '../dados/ia';
import { COR } from '../tema/cores';
import { Marca } from './ui';

const GRUPO: Record<string, string> = { etapas: 'Etapas do caminho', habitos: 'Hábitos e rotina', tarefas: 'Tarefas', listas: 'Listas e anotações' };

export function linhasDaMontagem(fases: Fase[]): string[] {
  const l: string[] = [];
  for (const f of fases) {
    if (f.fase === 'buscando') l.push(`Procurei: ${f.busca}`);
    else if (f.fase === 'juntando') l.push('Juntei com o que sei de você');
    else if (f.fase === 'grupo') l.push(GRUPO[f.grupo]);
  }
  return l.length ? l : ['Pensando no caminho'];
}

export function Montagem({ fases }: { fases: Fase[] }) {
  const linhas = linhasDaMontagem(fases);
  return (
    <View className="mb-4 pl-8" accessibilityLiveRegion="polite">
      <Text className="mb-1 text-sm text-apagado">Montando o seu objetivo</Text>
      {linhas.map((t, i) => {
        const agora = i === linhas.length - 1;
        return (
          <View key={`${i}-${t}`} className="min-h-toque flex-row items-center gap-3">
            <View className="w-5 items-center">{agora ? <Text className="text-texto">•</Text> : <Check size={18} color={COR.texto} strokeWidth={2.4} />}</View>
            <Text className="flex-1 text-[17px] text-texto" numberOfLines={2}>
              {agora ? <Marca>{t}</Marca> : t}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
