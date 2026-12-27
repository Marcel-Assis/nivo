/* Ciclo menstrual (Você › Ciclo, frente 02): a frase do dia ("Dia 2 da menstruação." ou "A próxima deve vir por volta de 3 jan."),
   a base da previsão (a média dos últimos 3 ciclos; sem base, 28 dias), "Começou hoje" e "Terminou hoje", um dia que passou e
   os ciclos anotados. Dado de saúde: só depois do aceite (usePortaoSaude). É uma estimativa, não um método para evitar gravidez.
   Guardado com os outros hábitos (nivo-habitos-v1, chave "ciclo"), que sobe para a conta. Apagar tem Desfazer. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useExtras } from '../../blocos/habitos/guardar';
import { previsaoDoCiclo } from '../../blocos/habitos/tipos';
import { usePortaoSaude } from '../../conta/aceiteSaude';
import { Acao, CampoIA, Desfazer, Escolha, Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { curto, diaDaSemana, entre, hoje, SEMANA_CURTA, somarDias } from '../../dados/datas';

type Ciclo = { inicios: string[]; fins: Record<string, string> };
const VAZIO: Ciclo = { inicios: [], fins: {} };
const lerJson = <T,>(v: unknown, padrao: T): T => { try { return v ? (JSON.parse(String(v)) as T) : padrao; } catch { return padrao; } };
const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

export default function CicloMenstrual() {
  const { de, gravar, pronto } = useExtras();
  const [outroDia, setOutroDia] = useState(false);
  const [antes, setAntes] = useState<{ texto: string; c: Ciclo }>();
  const portao = usePortaoSaude('o ciclo');
  if (portao) return portao;
  if (!pronto) return <Tela voltar="/voce" estreito>{null}</Tela>;

  const dia = hoje();
  const c = lerJson<Ciclo>(de('ciclo').dados, VAZIO);
  const salvar = (n: Ciclo, texto: string) => { setAntes({ texto, c }); gravar('ciclo', { dados: JSON.stringify(n) }); };
  const ord = [...c.inicios].sort();
  const ultimo = ord[ord.length - 1];
  const duracoes = ord.filter(i => c.fins[i]).map(i => entre(i, c.fins[i]) + 1);
  const p = previsaoDoCiclo(ord, duracoes);
  const diaDele = ultimo ? entre(ultimo, dia) + 1 : 0;
  const menstruada = !!ultimo && !c.fins[ultimo] && diaDele <= 10;
  const faltam = p ? entre(dia, p.proximo) : 0;
  const nome = (d: string) => (d === dia ? 'Hoje' : d === somarDias(dia, -1) ? 'Ontem' : `${SEMANA_CURTA[diaDaSemana(d)]}, ${curto(d)}`);
  const comecou = (d: string) => { setOutroDia(false); salvar({ ...c, inicios: [...c.inicios.filter(i => i !== d), d] }, `Começo em ${curto(d)} anotado.`); };

  return (
    <Tela voltar="/voce" estreito>
      <CampoIA texto="Meu ciclo está atrasado?" />
      <Titulo sobre="Você">Ciclo</Titulo>

      {!p ? (
        <Frase>Anote o primeiro dia da menstruação e o Nivo estima a próxima.</Frase>
      ) : menstruada ? (
        <Frase>
          <Marca>{`Dia ${diaDele}`}</Marca> da menstruação.
        </Frase>
      ) : (
        <Frase>
          {faltam > 0 ? <>A próxima deve vir por volta de <Marca>{curto(p.proximo)}</Marca>.</> : faltam === 0 ? <>A próxima deve vir <Marca>hoje</Marca>.</> : <>Passou {dias(-faltam)} da data estimada, <Marca>{curto(p.proximo)}</Marca>.</>}
        </Frase>
      )}
      {p ? (
        <Text className="-mt-4 mb-2 text-[15px] text-apagado">
          {p.comBase ? `Ciclo de ${dias(p.ciclo)} e menstruação de ${dias(p.menstruacao)}, pela sua média.` : 'Ainda sem base: o Nivo usa 28 dias até ter dois ciclos anotados.'}
        </Text>
      ) : null}

      {menstruada ? (
        <Acao destaque onPress={() => salvar({ ...c, fins: { ...c.fins, [ultimo!]: dia } }, 'Fim anotado.')}>Terminou hoje</Acao>
      ) : ultimo !== dia ? (
        <Acao destaque onPress={() => comecou(dia)}>Começou hoje</Acao>
      ) : null}
      <Acao onPress={() => setOutroDia(!outroDia)}>Começou num dia que passou</Acao>
      {outroDia
        ? Array.from({ length: 7 }, (_, i) => somarDias(dia, -i - 1)).map(d => <Escolha key={d} onPress={() => comecou(d)}>{nome(d)}</Escolha>)
        : null}

      {ord.length ? (
        <>
          <Secao>Ciclos anotados</Secao>
          {[...ord].reverse().slice(0, 8).map((i, n, l) => {
            const prox = ord[ord.indexOf(i) + 1];
            const partes = [c.fins[i] ? `menstruação de ${dias(entre(i, c.fins[i]) + 1)}` : null, prox ? `ciclo de ${dias(entre(i, prox))}` : 'atual'].filter(Boolean);
            return (
              <View key={i} className="min-h-toque flex-row items-center gap-3 py-1">
                <Text className="w-24 text-[17px] text-texto">{curto(i)}</Text>
                <Text className="flex-1 text-[15px] text-apagado">{partes.join(' · ')}</Text>
                <Pressable onPress={() => { const f = { ...c.fins }; delete f[i]; salvar({ inicios: c.inicios.filter(x => x !== i), fins: f }, 'Ciclo tirado.'); }} accessibilityRole="button" accessibilityLabel={`Tirar o ciclo de ${curto(i)}`} className="min-h-toque justify-center px-1">
                  <Text className="text-[17px] text-apagado">Tirar</Text>
                </Pressable>
              </View>
            );
          })}
        </>
      ) : null}

      <Text className="mt-4 text-[15px] text-apagado">É uma estimativa pela sua média. Não serve como método para evitar gravidez. Ciclo muito irregular ou dor forte: vale conversar com um profissional de saúde.</Text>

      {antes ? <Desfazer texto={antes.texto} onDesfazer={() => (gravar('ciclo', { dados: JSON.stringify(antes.c) }), setAntes(undefined))} onFim={() => setAntes(undefined)} /> : null}
    </Tela>
  );
}
