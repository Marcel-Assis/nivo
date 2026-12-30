/* "O que o Nivo sabe de você" (frente 05): fatos curtos que a pessoa contou dela (rotina, horário em que rende, gostos, o que já não
   funcionou, cuidados). Com conta, moram na tabela memoria (RLS: só a pessoa), que o Nivo lê e onde guarda pela função nivo-ia.
   Sem conta, ficam neste aparelho e sobem quando a pessoa entra. Sempre à vista, editável e apagável (com Desfazer). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useConta } from '../dados/conta';
import { configurado, supabase } from '../dados/supabase';

export type Assunto = 'rotina' | 'preferencia' | 'nao_funcionou' | 'cuidado' | 'outro';
/* area: o id da área quando o fato é só dela (a conversa daquela área usa; Roda da Vida, 30/12/2026); sem area, vale para tudo */
export type ItemMemoria = { id: string; texto: string; assunto: Assunto; origem: 'pessoa' | 'ivo'; criado: number; area?: string | null };

/* na ordem da tela, com o nome que a pessoa lê */
export const ASSUNTOS: { k: Assunto; nome: string }[] = [
  { k: 'rotina', nome: 'Rotina e tempo livre' },
  { k: 'preferencia', nome: 'Do que você gosta' },
  { k: 'nao_funcionou', nome: 'O que já não funcionou' },
  { k: 'cuidado', nome: 'Cuidados' },
  { k: 'outro', nome: 'Outras coisas' },
];
export const MEMORIA_MAX = 80;

export const CHAVE_MEMORIA = 'nivo-memoria-v1';
const CHAVE = CHAVE_MEMORIA;
/* uuid v4, para o item feito sem conta subir com o mesmo id */
const uuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => ((c === 'x' ? Math.random() * 16 : (Math.random() * 4) | 8) | 0).toString(16));
const limpar = (t: string) => t.trim().replace(/\s+/g, ' ').slice(0, 160);

type Linha = { id: string; texto: string; assunto: Assunto; origem: 'pessoa' | 'ivo'; criado_em: string; area?: string | null };
const daLinha = (r: Linha): ItemMemoria => ({ id: r.id, texto: r.texto, assunto: r.assunto, origem: r.origem, criado: Date.parse(r.criado_em) || Date.now(), area: r.area ?? null });

export function useMemoria() {
  const { usuario } = useConta();
  const naConta = configurado && !!usuario;
  const [itens, setItens] = useState<ItemMemoria[]>([]);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const guardarLocal = (l: ItemMemoria[]) => AsyncStorage.setItem(CHAVE, JSON.stringify(l));

  const carregar = useCallback(async () => {
    const local: ItemMemoria[] = JSON.parse((await AsyncStorage.getItem(CHAVE)) ?? '[]');
    if (!naConta) {
      setItens(local);
      return setPronto(true);
    }
    /* entrou na conta: o que foi guardado no aparelho sobe uma vez */
    if (local.length) {
      const { error } = await supabase
        .from('memoria')
        .upsert(local.map(m => ({ id: m.id, texto: m.texto, assunto: m.assunto, origem: m.origem })), { onConflict: 'id', ignoreDuplicates: true });
      if (!error) await AsyncStorage.removeItem(CHAVE);
    }
    const { data, error } = await supabase.from('memoria').select('id, texto, assunto, origem, criado_em, area').order('criado_em');
    if (error) setErro('Não consegui abrir agora. Confira a internet.');
    else setItens((data as Linha[]).map(daLinha));
    setPronto(true);
  }, [naConta]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  /* cada mudança aparece na hora; na conta, grava no banco e volta atrás se falhar */
  const aplicar = async (nova: ItemMemoria[], banco: () => PromiseLike<{ error: unknown }>) => {
    const antes = itens;
    setItens(nova);
    setErro(null);
    if (!naConta) return guardarLocal(nova);
    const { error } = await banco();
    if (error) {
      setItens(antes);
      setErro('Não consegui guardar agora. Confira a internet e tente de novo.');
    }
  };

  return {
    itens,
    pronto,
    erro,
    naConta,
    cheia: itens.length >= MEMORIA_MAX,
    adicionar: (texto: string, assunto: Assunto) => {
      const t = limpar(texto);
      if (!t || itens.length >= MEMORIA_MAX) return;
      const m: ItemMemoria = { id: uuid(), texto: t, assunto, origem: 'pessoa', criado: Date.now() };
      return aplicar([...itens, m], () => supabase.from('memoria').insert({ id: m.id, texto: t, assunto, origem: 'pessoa' }));
    },
    mudar: (id: string, texto: string, assunto: Assunto) => {
      const t = limpar(texto);
      if (!t) return;
      return aplicar(
        itens.map(m => (m.id === id ? { ...m, texto: t, assunto } : m)),
        () => supabase.from('memoria').update({ texto: t, assunto, atualizado_em: new Date().toISOString() }).eq('id', id),
      );
    },
    /* devolve o item apagado, para o Desfazer */
    apagar: (id: string) => {
      const m = itens.find(x => x.id === id);
      aplicar(
        itens.filter(x => x.id !== id),
        () => supabase.from('memoria').delete().eq('id', id),
      );
      return m;
    },
    restaurar: (m: ItemMemoria) =>
      aplicar([...itens, m].sort((a, b) => a.criado - b.criado), () =>
        supabase.from('memoria').insert({ id: m.id, texto: m.texto, assunto: m.assunto, origem: m.origem, area: m.area ?? null }),
      ),
  };
}

/* o Desfazer do "Guardei: …" na conversa: apaga o que o Nivo acabou de guardar, ou volta o texto de antes se ele trocou */
export async function desfazerLembrou(l: { id: string; trocou: string | null }) {
  if (l.trocou) return supabase.from('memoria').update({ texto: l.trocou, atualizado_em: new Date().toISOString() }).eq('id', l.id);
  return supabase.from('memoria').delete().eq('id', l.id);
}
