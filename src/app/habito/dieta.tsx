/* Dieta (frente 02): a frase do dia ("Restam 850 kcal hoje."), o que comeu em cada refeição e "Comi isto": busca na TACO,
   escolhe o alimento, diz os gramas e anota. Meta de calorias em "Sua meta". Caderno: só texto; o marca-texto no que resta.
   Guardado no aparelho junto com os outros hábitos (nivo-habitos-v1, chave "dieta"). Apagar tem Desfazer. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { buscarAlimento, caloriasDoDia, deGramas, deTaco, REFEICOES, somar, type Alimento, type Comido } from '../../blocos/habitos/dieta';
import { useExtras } from '../../blocos/habitos/guardar';
import { FONTE_TACO, TACO } from '../../blocos/habitos/taco';
import { lerNumero } from '../../blocos/habitos/tipos';
import { Acao, CampoIA, Campo, Desfazer, Escolha, Frase, Marca, Secao, Tela, Titulo } from '../../components/ui';
import { hoje, somarDias } from '../../dados/datas';
import { usePortaoSaude } from '../../conta/aceiteSaude';

const lerJson = <T,>(v: unknown, padrao: T): T => { try { return v ? (JSON.parse(String(v)) as T) : padrao; } catch { return padrao; } };
const refeicaoAgora = () => { const h = new Date().getHours(); return h < 10 ? 'cafe' : h < 15 ? 'almoco' : h < 18 ? 'lanche' : 'jantar'; };

export default function Dieta() {
  const { de, gravar, pronto } = useExtras();
  const base = useMemo(() => deTaco(TACO), []);
  const dia = hoje();
  const x = de('dieta');
  const comidos = lerJson<Comido[]>(x.comidos, []);
  const meta = Number(x.meta ?? 2000);
  const [busca, setBusca] = useState('');
  const [escolhido, setEscolhido] = useState<Alimento>();
  const [gramas, setGramas] = useState('100');
  const [refeicao, setRefeicao] = useState(refeicaoAgora());
  const [metaTexto, setMetaTexto] = useState<string>();
  const [erro, setErro] = useState<string>();
  const [antes, setAntes] = useState<Comido[]>();
  const portao = usePortaoSaude('a dieta'); // aceite de dados de saúde (frente 09)
  if (portao) return portao;
  if (!pronto) return <Tela voltar="/voce" estreito>{null}</Tela>;

  const deHoje = comidos.filter(c => c.dia === dia);
  const total = somar(deHoje, base);
  const c = caloriasDoDia(meta, total.kcal);
  const salvar = (lista: Comido[]) => gravar('dieta', { comidos: JSON.stringify(lista.filter(i => i.dia >= somarDias(dia, -90))) });
  const anotar = () => {
    const g = lerNumero(gramas);
    if (!escolhido) return;
    if (!(g > 0 && g < 3000)) return setErro('Diga quantos gramas, como 150.');
    salvar([...comidos, { alimento: escolhido.id, gramas: g, refeicao, dia }]);
    setEscolhido(undefined); setBusca(''); setGramas('100'); setErro(undefined);
  };
  const tirar = (i: Comido) => { setAntes(comidos); salvar(comidos.filter(o => o !== i)); };
  const achados = escolhido ? [] : buscarAlimento(base, busca, 6);

  return (
    <Tela voltar="/voce" estreito>
      <CampoIA texto="O que como no jantar?" />
      <Titulo sobre="Você">Dieta</Titulo>
      <Frase>
        {c.passou ? <>Passou <Marca>{`${c.passou} kcal`}</Marca> hoje. Amanhã é outro dia.</> : <>Restam <Marca>{`${c.resta} kcal`}</Marca> hoje.</>}
      </Frase>
      <Text className="-mt-4 mb-2 text-[15px] text-apagado">
        {`${total.kcal} de ${meta} kcal\nproteína ${Math.round(total.proteina)} g · carboidrato ${Math.round(total.carbo)} g · gordura ${Math.round(total.gordura)} g`}
      </Text>

      <Secao>Comi isto</Secao>
      {escolhido ? (
        <>
          <Text className="text-lg font-semibold text-texto">{escolhido.nome}</Text>
          <Campo rotulo="Quantos gramas" inputMode="decimal" value={gramas} onChangeText={t => (setGramas(t), setErro(undefined))} onSubmitEditing={anotar} erro={erro} />
          <Text className="-mt-2 mb-2 text-[15px] text-apagado">{`${deGramas(escolhido, lerNumero(gramas) || 0).kcal} kcal`}</Text>
          <View className="flex-row flex-wrap gap-x-4">
            {REFEICOES.map(r => (
              <Pressable key={r.id} onPress={() => setRefeicao(r.id)} accessibilityRole="radio" accessibilityState={{ selected: refeicao === r.id }} className="min-h-toque justify-center">
                <Text className={`text-[17px] ${refeicao === r.id ? 'font-bold text-texto' : 'text-apagado'}`}>{refeicao === r.id ? <Marca>{r.nome}</Marca> : r.nome}</Text>
              </Pressable>
            ))}
          </View>
          <Acao destaque onPress={anotar}>Anotar</Acao>
          <Acao onPress={() => setEscolhido(undefined)}>Escolher outro</Acao>
        </>
      ) : (
        <>
          <Campo rotulo="Buscar alimento" value={busca} onChangeText={setBusca} placeholder="arroz, banana, ovo…" />
          {achados.map(a => (
            <Escolha key={a.id} onPress={() => setEscolhido(a)}>{`${a.nome} · ${a.kcal} kcal`}</Escolha>
          ))}
          {busca.trim().length > 1 && !achados.length ? <Text className="text-[15px] text-apagado">Nada com esse nome. Tente uma palavra só.</Text> : null}
        </>
      )}

      {REFEICOES.map(r => {
        const itens = deHoje.filter(i => i.refeicao === r.id);
        if (!itens.length) return null;
        return (
          <View key={r.id}>
            <Secao>{`${r.nome} · ${somar(itens, base).kcal} kcal`}</Secao>
            {itens.map((i, n) => {
              const a = base.find(b => b.id === i.alimento);
              return (
                <View key={n} className="min-h-toque flex-row items-center gap-3 py-1">
                  <Text className="flex-1 text-[17px] text-texto" numberOfLines={2}>{`${a?.nome ?? 'Alimento'} · ${i.gramas} g`}</Text>
                  <Text className="text-[17px] text-apagado">{a ? `${deGramas(a, i.gramas).kcal} kcal` : ''}</Text>
                  <Pressable onPress={() => tirar(i)} accessibilityRole="button" accessibilityLabel={`Tirar ${a?.nome ?? 'alimento'}`} className="min-h-toque justify-center px-1">
                    <Text className="text-[17px] text-apagado">Tirar</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        );
      })}

      <Secao>Sua meta</Secao>
      <Campo
        rotulo="Calorias por dia"
        inputMode="numeric"
        value={metaTexto ?? String(meta)}
        onChangeText={setMetaTexto}
        onBlur={() => { const n = lerNumero(metaTexto); if (n >= 800 && n <= 6000) gravar('dieta', { meta: Math.round(n) }); setMetaTexto(undefined); }}
      />
      <Text className="mt-2 text-[15px] text-apagado">{`Valores por 100 g da ${FONTE_TACO}. É uma referência, não uma orientação de nutricionista.`}</Text>

      {antes ? <Desfazer texto="Tirado." onDesfazer={() => (salvar(antes), setAntes(undefined))} onFim={() => setAntes(undefined)} /> : null}
    </Tela>
  );
}
