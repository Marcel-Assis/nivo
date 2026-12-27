/* Lista (frente 03): compras só suas, desejos, para ler, o que quiser. A frase grande diz quanto falta (e o total, quando há preço).
   Adicionar no alto da lista; tocar num item abre ali mesmo o preço, o link e o "volta para a lista a cada X dias".
   O que foi marcado fica recolhido em "Feitos". "Editar" no alto muda o nome e o tipo, arquiva ou apaga (com Desfazer). */
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import * as L from '../../blocos/listas/regras';
import { useLoja03 } from '../../blocos/tarefas/loja03';
import { Acao, Botao, Campo, Desfazer, Escolha, Ficha, Frase, Item, Marca, Pequena, Secao, Tela, Titulo } from '../../components/ui';
import { hoje } from '../../dados/datas';
import { useLoja } from '../../dados/loja';
import { COR } from '../../tema/cores';

const dominio = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
const REPETIR = [7, 15, 30];

/* espera os dados do aparelho antes de montar o formulário (os campos começam com o que está guardado) */
export default function ListaTelaPronta() {
  const { id, area } = useLocalSearchParams<{ id: string; area?: string }>();
  const f03 = useLoja03();
  if (!f03.pronto) return <Tela voltar="/" estreito>{null}</Tela>;
  return <ListaTela key={id} id={id} area={area} />;
}

function ListaTela({ id, area }: { id: string; area?: string }) {
  const f03 = useLoja03();
  const { areas } = useLoja();
  const dia = hoje();
  const salva = f03.listas.find(l => l.id === id);
  const novaRef = useRef(L.nova('', 'compras', { area: area ?? null }));
  const [rasc, setRasc] = useState<L.Lista>(salva ?? novaRef.current);
  const [editando, setEditando] = useState(!salva);
  const [novo, setNovo] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [verFeitos, setVerFeitos] = useState(false);
  const [erro, setErro] = useState('');
  const [apagada, setApagada] = useState<L.Lista | null>(null);
  const [desfazerItem, setDesfazerItem] = useState<L.Lista | null>(null);
  const areaDa = areas.find(a => a.id === (salva ?? rasc).area);
  const voltar = areaDa ? (`/area/${areaDa.id}` as const) : ('/' as const);

  if (apagada)
    return (
      <Tela voltar={voltar} estreito>
        <Titulo>Lista apagada</Titulo>
        <Desfazer texto={`"${apagada.nome}" apagada`} onDesfazer={() => (f03.gravar('listas', apagada), setApagada(null))} onFim={() => router.back()} />
      </Tela>
    );
  if (id !== 'nova' && !salva)
    return (
      <Tela voltar={voltar} estreito>
        <Titulo>{f03.pronto ? 'Esta lista não existe mais' : ''}</Titulo>
      </Tela>
    );

  /* nome e tipo: a lista nova, ou "Editar" */
  if (editando || !salva) {
    const salvar = () => {
      if (!rasc.nome.trim()) return setErro('Dê um nome à lista, como "Mercado só meu".');
      const l = { ...(salva ?? rasc), nome: rasc.nome.trim(), tipo: rasc.tipo, atualizado: Date.now() };
      f03.gravar('listas', l);
      if (salva) setEditando(false);
      else router.replace({ pathname: '/lista/[id]', params: { id: l.id } });
    };
    return (
      <Tela voltar={voltar} estreito>
        <Titulo sobre={areaDa?.nome} ponto={areaDa?.cor}>
          {salva ? 'Editar lista' : 'Nova lista'}
        </Titulo>
        <Campo
          rotulo="Nome"
          value={rasc.nome}
          onChangeText={x => (setRasc({ ...rasc, nome: x }), setErro(''))}
          placeholder="Ex.: Mercado só meu"
          maxLength={60}
          autoFocus={!salva}
          returnKeyType="done"
          onSubmitEditing={salvar}
          erro={erro}
        />
        <Secao>Tipo</Secao>
        <View accessibilityRole="radiogroup">
          {L.TIPOS.map(([k, nome]) => (
            <Escolha key={k} ativa={rasc.tipo === k} onPress={() => setRasc({ ...rasc, tipo: k })}>
              {nome}
            </Escolha>
          ))}
        </View>
        <View className="mt-6 gap-2">
          <Botao onPress={salvar}>{salva ? 'Salvar' : 'Criar lista'}</Botao>
          {salva ? (
            <>
              <Acao onPress={() => (f03.gravar('listas', { ...salva, arquivada: !salva.arquivada, atualizado: Date.now() }), setEditando(false))}>
                {salva.arquivada ? 'Tirar do arquivo' : 'Arquivar'}
              </Acao>
              <Acao perigo onPress={() => setApagada(f03.apagar('listas', salva.id) ?? null)}>Apagar lista</Acao>
            </>
          ) : null}
        </View>
      </Tela>
    );
  }

  const l = salva;
  const { falta, feitos } = L.divididos(l, dia);
  const total = L.total(l, dia);
  const gravar = (x: L.Lista) => f03.gravar('listas', x);
  const detalhe = (i: L.ItemLista) =>
    [i.preco !== null ? L.reais(i.preco) : null, i.repetir ? `volta a cada ${i.repetir} dias` : null, i.link ? dominio(i.link) : null].filter(Boolean).join(' · ') || undefined;

  return (
    <Tela
      voltar={voltar}
      estreito
      direita={
        <Pressable onPress={() => (setRasc(l), setEditando(true))} accessibilityRole="button" className="-mr-1 min-h-toque justify-center px-1 active:opacity-70">
          <Text className="text-[17px] font-semibold text-texto">Editar</Text>
        </Pressable>
      }
    >
      <Titulo sobre={l.tipo === 'outra' ? 'Lista' : L.TIPOS.find(([k]) => k === l.tipo)?.[1]} ponto={areaDa?.cor}>
        {l.nome}
      </Titulo>
      <Frase>
        {!l.itens.length ? (
          'Lista vazia. Comece pelo primeiro item.'
        ) : !falta.length ? (
          <>
            <Marca>Tudo feito.</Marca>
          </>
        ) : (
          <>
            Falta{falta.length === 1 ? '' : 'm'} <Marca>{falta.length === 1 ? '1 item' : `${falta.length} itens`}</Marca>
            {total !== null ? `, ${L.reais(total)}` : ''}.
          </>
        )}
      </Frase>

      <View className="min-h-[56px] flex-row items-center gap-3">
        <Plus size={20} color={COR.apagado} strokeWidth={2} />
        <TextInput
          value={novo}
          onChangeText={setNovo}
          onSubmitEditing={() => {
            gravar(L.comItem(l, novo));
            setNovo('');
          }}
          blurOnSubmit={false}
          placeholder="Adicionar item"
          placeholderTextColor={COR.apagado}
          returnKeyType="done"
          accessibilityLabel="Adicionar item"
          className="flex-1 py-3 text-texto"
          style={{ fontSize: 17 }}
        />
      </View>

      {falta.map(i => (
        <View key={i.id}>
          <Item titulo={i.nome} detalhe={detalhe(i)} onMarcar={() => gravar(L.marcar(l, i.id, dia))} onAbrir={() => setAberto(aberto === i.id ? null : i.id)} />
          {aberto === i.id ? (
            <ItemAberto
              item={i}
              onMudar={m => gravar(L.mudarItem(l, i.id, m))}
              onTirar={() => {
                setDesfazerItem(l);
                setAberto(null);
                gravar(L.semItem(l, i.id));
              }}
            />
          ) : null}
        </View>
      ))}

      {feitos.length ? (
        <>
          <Pressable onPress={() => setVerFeitos(v => !v)} accessibilityRole="button" accessibilityState={{ expanded: verFeitos }} className="mt-6 min-h-toque flex-row items-center gap-2">
            {verFeitos ? <ChevronDown size={18} color={COR.apagado} /> : <ChevronRight size={18} color={COR.apagado} />}
            <Text className="flex-1 text-sm text-apagado">Feitos ({feitos.length})</Text>
          </Pressable>
          {verFeitos ? (
            <>
              {feitos.map(i => (
                <Item
                  key={i.id}
                  titulo={i.nome}
                  detalhe={i.repetir ? `Volta para a lista em ${L.voltaEm(i)!.slice(8, 10)}/${L.voltaEm(i)!.slice(5, 7)}` : detalhe(i)}
                  feito
                  onMarcar={() => gravar(L.marcar(l, i.id, dia))}
                />
              ))}
              {feitos.some(i => !i.repetir) ? <Acao onPress={() => (setDesfazerItem(l), gravar(L.limparFeitos(l)))}>Limpar os feitos</Acao> : null}
            </>
          ) : null}
        </>
      ) : null}

      {desfazerItem ? <Desfazer texto="Item tirado da lista" onDesfazer={() => (gravar(desfazerItem), setDesfazerItem(null))} onFim={() => setDesfazerItem(null)} /> : null}
    </Tela>
  );
}

/* o item aberto na própria linha: preço, link, repetir e tirar */
function ItemAberto({ item, onMudar, onTirar }: { item: L.ItemLista; onMudar: (m: Partial<L.ItemLista>) => void; onTirar: () => void }) {
  const [preco, setPreco] = useState(item.preco !== null ? item.preco.toFixed(2).replace('.', ',') : '');
  const [link, setLink] = useState(item.link ?? '');
  return (
    <View className="mb-3 pl-1">
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo
            rotulo="Preço"
            value={preco}
            onChangeText={x => {
              setPreco(x);
              onMudar({ preco: L.lerPreco(x) });
            }}
            placeholder="R$ 0,00"
            keyboardType="decimal-pad"
            erro={preco.trim() && L.lerPreco(preco) === null ? 'Escreva só o valor, como 12,90.' : undefined}
          />
        </View>
        <View className="flex-1">
          <Campo
            rotulo="Link"
            value={link}
            onChangeText={x => {
              setLink(x);
              onMudar({ link: L.lerLink(x) });
            }}
            placeholder="loja.com/produto"
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>
      </View>
      <Text className="mb-1 text-[15px] text-apagado">Volta para a lista sozinho</Text>
      <View className="mb-1 flex-row flex-wrap gap-x-4">
        <Ficha ativa={!item.repetir} onPress={() => onMudar({ repetir: null })}>Não</Ficha>
        {REPETIR.map(n => (
          <Ficha key={n} ativa={item.repetir === n} onPress={() => onMudar({ repetir: n })}>
            {`a cada ${n} dias`}
          </Ficha>
        ))}
      </View>
      <View className="flex-row gap-4">
        {item.link ? <Pequena onPress={() => Linking.openURL(item.link!)} rotulo={`Abrir o link de ${item.nome}`}>Abrir o link</Pequena> : null}
        <Pequena onPress={onTirar} rotulo={`Tirar ${item.nome} da lista`}>Tirar da lista</Pequena>
      </View>
    </View>
  );
}
