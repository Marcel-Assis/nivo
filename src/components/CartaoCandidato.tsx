/* O candidato como a empresa vê: provas com nota, cursos feitos, certificados, currículo e o motivo da posição na lista.
   A ordem é explicável e sem destaque pago: quem passou em mais competências da vaga, depois a melhor nota média. */
import { FileText } from 'lucide-react-native';
import { Linking, Pressable, Text, View } from 'react-native';
import { abrirArquivo } from '../dados/documentos';
import type { Candidato } from '../dados/empresa';
import { CURSOS, competencia } from '../dados/exemplos';
import { COR } from '../tema/cores';
import { Selo } from './ui';

const melhor = (c: Candidato, comp: string) => {
  const ps = c.provas.filter(p => p.competencia === comp);
  return ps.length ? Math.max(...ps.map(p => p.acertos / p.total)) : null;
};
const passou = (c: Candidato, comp: string) => c.provas.some(p => p.competencia === comp && p.aprovado);

/* pontua e explica: competências aprovadas entre as pedidas, depois a média das melhores notas nelas */
export function avaliar(c: Candidato, exige: string[]) {
  const comps = exige.length ? exige : [...new Set(c.provas.map(p => p.competencia))];
  const aprovadas = comps.filter(x => passou(c, x));
  const notas = comps.map(x => melhor(c, x)).filter((n): n is number => n !== null);
  const media = notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0;
  const motivo = exige.length
    ? `Passou em ${aprovadas.length} de ${exige.length} ${exige.length === 1 ? 'competência' : 'competências'} da vaga${notas.length ? `, com nota média de ${Math.round(media * 100)}%` : ''}.`
    : `Aprovado em ${aprovadas.length} competência${aprovadas.length === 1 ? '' : 's'}${notas.length ? `, nota média de ${Math.round(media * 100)}%` : ''}.`;
  return { pontos: aprovadas.length * 1000 + Math.round(media * 100), motivo };
}

export function CartaoCandidato({ c, exige, posicao, children }: { c: Candidato; exige: string[]; posicao: number; children?: React.ReactNode }) {
  const { motivo } = avaliar(c, exige);
  const comps = [...new Set([...exige, ...c.provas.map(p => p.competencia)])];
  const cursos = CURSOS.filter(k => c.cursos.includes(k.id));
  const abrir = async (caminho: string) => {
    const r = await abrirArquivo(caminho);
    if (r.url) Linking.openURL(r.url);
  };
  return (
    <View className="mb-3 rounded-2xl border border-borda bg-cartao p-5">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-lg font-semibold text-texto">{`${posicao}. ${c.nome || 'Sem nome'}`}</Text>
          {c.cidade ? <Text className="text-base text-apagado">{c.cidade}</Text> : null}
        </View>
        {c.curriculo_caminho ? (
          <Pressable onPress={() => abrir(c.curriculo_caminho!)} accessibilityRole="link" className="min-h-toque flex-row items-center gap-2">
            <FileText size={18} color={COR['nivel-forte']} />
            <Text className="text-base font-semibold text-nivel-forte underline">Currículo</Text>
          </Pressable>
        ) : null}
      </View>
      <Text className="mt-2 text-sm text-texto">{`Por que aparece aqui: ${motivo}`}</Text>
      {c.resumo ? <Text className="mt-2 text-base text-apagado">{c.resumo}</Text> : null}

      <View className="mt-3 flex-row flex-wrap gap-2">
        {comps.map(x => {
          const n = melhor(c, x);
          return (
            <Selo key={x} cor={passou(c, x) ? 'nivel' : 'neutro'}>
              {`${competencia(x)?.nome ?? x}${n === null ? ': sem prova' : `: ${Math.round(n * 100)}%`}`}
            </Selo>
          );
        })}
      </View>
      {cursos.length ? <Text className="mt-3 text-sm text-apagado">{`Cursos feitos: ${cursos.map(k => k.titulo).join(', ')}`}</Text> : null}
      {c.certificados.length ? (
        <View className="mt-2">
          {c.certificados.map(k => (
            <Pressable
              key={k.titulo}
              disabled={!k.arquivo_caminho}
              onPress={() => k.arquivo_caminho && abrir(k.arquivo_caminho)}
              className="min-h-toque justify-center self-start"
              accessibilityRole={k.arquivo_caminho ? 'link' : 'text'}
            >
              <Text className={`text-sm ${k.arquivo_caminho ? 'text-nivel-forte underline' : 'text-apagado'}`}>
                {`Certificado: ${k.titulo}${k.emissor ? ` · ${k.emissor}` : ''}`}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {children}
    </View>
  );
}
