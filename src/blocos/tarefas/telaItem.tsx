/* O que as telas de item da frente 03 têm em comum (compromisso, projeto, remédio): esperar os dados do aparelho, o rascunho que
   na tela nova só grava no botão cheio e no item que já existe grava a cada mudança, e o "apagado" com Desfazer. */
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { Tela, Titulo } from '../../components/ui';
import { useLoja } from '../../dados/loja';
import { useLoja03, type Dados03 } from './loja03';

type Tipo = 'compromissos' | 'projetos' | 'remedios';
type ItemDe<K extends Tipo> = Dados03[K][number];

/* espera os dados do aparelho; depois monta a tela com a chave do id (os campos começam com o que está guardado) */
export function Pronta({ children }: { children: (id: string, area: string | null) => ReactNode }) {
  const { id, area } = useLocalSearchParams<{ id: string; area?: string }>();
  const f03 = useLoja03();
  if (!f03.pronto) return <Tela voltar="/" estreito>{null}</Tela>;
  return <>{children(id, area ?? null)}</>;
}

export function useItem<K extends Tipo>(tipo: K, id: string, criar: () => ItemDe<K>) {
  const f03 = useLoja03();
  const { areas } = useLoja();
  const salvo = (f03[tipo] as ItemDe<K>[]).find(x => x.id === id);
  const novo = useRef<ItemDe<K> | null>(null);
  if (!salvo && !novo.current) novo.current = criar();
  const [x, setX] = useState<ItemDe<K>>(salvo ?? novo.current!);
  const atual = salvo && x.id === salvo.id ? x : (salvo ?? x);
  const mudar = (n: ItemDe<K>) => {
    const comHora = { ...n, atualizado: Date.now() } as ItemDe<K>;
    setX(comHora);
    if (salvo) f03.gravar(tipo, comHora);
  };
  const area = areas.find(a => a.id === atual.area);
  return {
    x: atual,
    salvo: !!salvo,
    some: id !== 'nova' && !salvo,
    mudar,
    criar: (n: ItemDe<K> = atual) => f03.gravar(tipo, { ...n, atualizado: Date.now() } as ItemDe<K>),
    apagar: () => f03.apagar(tipo, atual.id),
    restaurar: (n: ItemDe<K>) => f03.gravar(tipo, n),
    area,
    voltar: area ? (`/area/${area.id}` as const) : ('/' as const),
  };
}

export function NaoExiste({ texto }: { texto: string }) {
  return (
    <Tela voltar="/" estreito>
      <Titulo>{texto}</Titulo>
    </Tela>
  );
}
