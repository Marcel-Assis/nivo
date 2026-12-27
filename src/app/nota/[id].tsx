/* Anotação (frente 03): abre na leitura, com "Editar" no alto (como as Notas do iPhone). Na leitura, os itens se marcam ali mesmo.
   Editando: título, texto (as linhas "- [ ] leite" viram itens), pasta, fixar, lembrete; arquivar e apagar (com Desfazer) em texto.
   Nova (id "nova", com ?area=) já abre editando, com o botão cheio no fim. */
import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as N from '../../blocos/notas/regras';
import { lerDia, lerHora, mostrarDia } from '../../blocos/tarefas/campos';
import { horaCurta } from '../../blocos/tarefas/comum';
import { useLoja03 } from '../../blocos/tarefas/loja03';
import { Acao, Botao, Campo, Desfazer, Ficha, Item, Pequena, Secao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { COR } from '../../tema/cores';

/* espera os dados do aparelho antes de montar o formulário (os campos começam com o que está guardado) */
export default function NotaTelaPronta() {
  const { id, area } = useLocalSearchParams<{ id: string; area?: string }>();
  const f03 = useLoja03();
  if (!f03.pronto) return <Tela voltar="/" estreito>{null}</Tela>;
  return <NotaTela key={id} id={id} area={area} />;
}

function NotaTela({ id, area }: { id: string; area?: string }) {
  const f03 = useLoja03();
  const { areas } = useLoja();
  const dia = hoje();
  const salva = f03.notas.find(n => n.id === id);
  const novaRef = useRef(N.nova({ area: area ?? null }));
  const [editando, setEditando] = useState(!salva);
  const [n, setN] = useState<N.Nota>(salva ?? novaRef.current);
  const [lembDia, setLembDia] = useState(mostrarDia(n.lembrete?.dia ?? null));
  const [lembHora, setLembHora] = useState(n.lembrete?.hora ?? '');
  const [item, setItem] = useState('');
  const [erro, setErro] = useState('');
  const [apagada, setApagada] = useState<N.Nota | null>(null);
  const areaDa = areas.find(a => a.id === (salva ?? n).area);
  const voltar = areaDa ? (`/area/${areaDa.id}` as const) : ('/' as const);

  if (apagada)
    return (
      <Tela voltar={voltar} estreito>
        <Titulo>Anotação apagada</Titulo>
        <Desfazer texto="Anotação apagada" onDesfazer={() => (f03.gravar('notas', apagada), setApagada(null))} onFim={() => router.back()} />
      </Tela>
    );
  if (id !== 'nova' && !salva)
    return (
      <Tela voltar={voltar} estreito>
        <Titulo>{f03.pronto ? 'Esta anotação não existe mais' : ''}</Titulo>
      </Tela>
    );

  /* leitura */
  if (salva && !editando) {
    const x = salva;
    return (
      <Tela
        voltar={voltar}
        estreito
        direita={
          <Pressable
            onPress={() => (setN(x), setLembDia(mostrarDia(x.lembrete?.dia ?? null)), setLembHora(x.lembrete?.hora ?? ''), setEditando(true))}
            accessibilityRole="button"
            className="-mr-1 min-h-toque justify-center px-1 active:opacity-70"
          >
            <Text className="text-[17px] font-semibold text-texto">Editar</Text>
          </Pressable>
        }
      >
        <Titulo sobre={[x.pasta ?? 'Anotação', x.fixada ? 'fixada' : null, x.arquivada ? 'arquivada' : null].filter(Boolean).join(' · ')} ponto={areaDa?.cor}>
          {N.nome(x)}
        </Titulo>
        {x.lembrete ? (
          <Text className="mb-3 text-[15px] text-apagado">
            Lembrete em {mostrarDia(x.lembrete.dia).slice(0, 5)} às {horaCurta(x.lembrete.hora)}
          </Text>
        ) : null}
        {x.texto ? <Text className="mb-3 text-[17px] leading-[26px] text-texto">{x.titulo.trim() ? x.texto : x.texto.split('\n').slice(1).join('\n').trim()}</Text> : null}
        {x.itens.map(i => (
          <Item key={i.id} titulo={i.texto} feito={i.feito} onMarcar={() => f03.gravar('notas', N.marcarItem(x, i.id))} />
        ))}
        {!x.texto && !x.itens.length ? <Text className="text-[17px] text-apagado">Nada escrito ainda. Toque em Editar.</Text> : null}
      </Tela>
    );
  }

  /* editando (ou nova) */
  const salvar = () => {
    const sep = N.separarItens(n.texto);
    const pronta: N.Nota = { ...n, titulo: n.titulo.trim(), texto: sep.texto, itens: [...n.itens, ...sep.itens], atualizado: Date.now() };
    if (!pronta.titulo && !pronta.texto && !pronta.itens.length) return setErro('Escreva alguma coisa: um título, um texto ou um item.');
    const d = lembDia.trim() ? lerDia(lembDia, dia) : null;
    if (lembDia.trim() && !d) return setErro('O dia do lembrete ficou estranho. Escreva como 12/03.');
    const comLembrete = N.lembrar(pronta, d, lerHora(lembHora) ?? '09:00');
    f03.gravar('notas', { ...comLembrete, atualizado: Date.now() });
    if (salva) setEditando(false);
    else router.replace({ pathname: '/nota/[id]', params: { id: comLembrete.id } });
  };
  const pastas = N.pastas(f03.notas);

  return (
    <Tela voltar={voltar} estreito>
      <Titulo sobre={areaDa?.nome} ponto={areaDa?.cor}>
        {salva ? 'Editar anotação' : 'Nova anotação'}
      </Titulo>
      <Campo rotulo="Título" value={n.titulo} onChangeText={x => (setN({ ...n, titulo: x }), setErro(''))} placeholder="Ex.: Ideias para a viagem" maxLength={120} autoFocus={!salva} />
      <Campo
        rotulo="Texto"
        multilinha
        value={n.texto}
        onChangeText={x => (setN({ ...n, texto: x }), setErro(''))}
        placeholder={'Escreva o que quiser.\nUma linha com "- [ ] pão" vira um item para marcar.'}
      />
      {n.itens.length ? <Secao>Itens</Secao> : null}
      {n.itens.map(i => (
        <Item
          key={i.id}
          titulo={i.texto}
          feito={i.feito}
          onMarcar={() => setN(N.marcarItem(n, i.id))}
          direita={<Pequena onPress={() => setN({ ...n, itens: n.itens.filter(x => x.id !== i.id) })} rotulo={`Tirar ${i.texto}`}>Tirar</Pequena>}
        />
      ))}
      <View className="min-h-[56px] flex-row items-center gap-3">
        <Plus size={20} color={COR.apagado} strokeWidth={2} />
        <TextInput
          value={item}
          onChangeText={setItem}
          onSubmitEditing={() => (setN(N.comItem(n, item)), setItem(''))}
          blurOnSubmit={false}
          placeholder="Adicionar um item para marcar"
          placeholderTextColor={COR.apagado}
          returnKeyType="done"
          accessibilityLabel="Adicionar um item para marcar"
          className="flex-1 py-3 text-texto"
          style={{ fontSize: 17 }}
        />
      </View>

      <Secao>Pasta</Secao>
      <View className="flex-row flex-wrap gap-x-4">
        <Ficha ativa={!n.pasta} onPress={() => setN({ ...n, pasta: null })}>Sem pasta</Ficha>
        {pastas.map(p => (
          <Ficha key={p.nome} ativa={n.pasta === p.nome} onPress={() => setN({ ...n, pasta: p.nome })}>
            {p.nome}
          </Ficha>
        ))}
      </View>
      <View className="mt-2">
        <Campo
          rotulo="Ou uma pasta nova"
          value={pastas.some(p => p.nome === n.pasta) ? '' : (n.pasta ?? '')}
          onChangeText={x => setN({ ...n, pasta: x.trim() ? x : null })}
          placeholder="Trabalho"
          maxLength={40}
        />
      </View>

      <Secao>Lembrete (opcional)</Secao>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo rotulo="Dia" value={lembDia} onChangeText={setLembDia} placeholder="12/03" keyboardType="numbers-and-punctuation" />
        </View>
        <View className="flex-1">
          <Campo rotulo="Hora" value={lembHora} onChangeText={setLembHora} placeholder="9h" keyboardType="numbers-and-punctuation" />
        </View>
      </View>
      <Ficha ativa={n.fixada} onPress={() => setN({ ...n, fixada: !n.fixada })}>
        {n.fixada ? 'Fixada no alto' : 'Fixar no alto'}
      </Ficha>
      {erro ? <Text className="mt-3 text-[15px] text-perigo">{erro}</Text> : null}

      <View className="mt-6 gap-2">
        <Botao onPress={salvar}>{salva ? 'Salvar' : 'Criar anotação'}</Botao>
        {salva ? (
          <>
            <Acao onPress={() => (f03.gravar('notas', N.arquivar(salva)), setEditando(false))}>{salva.arquivada ? 'Tirar do arquivo' : 'Arquivar'}</Acao>
            <Acao perigo onPress={() => setApagada(f03.apagar('notas', salva.id) ?? null)}>Apagar</Acao>
          </>
        ) : null}
      </View>
    </Tela>
  );
}
