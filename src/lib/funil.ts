/* O funil (frente 01): quantas pessoas abrem o Nivo, criam uma área, começam um plano, marcam um passo e conversam com o Nivo.
   Só o tipo da ação e o dia, nunca o conteúdo (tabela eventos, migração 20261226224738_f01_funil.sql). Cada tipo conta uma vez por
   dia por pessoa: o app guarda os pendentes no aparelho e manda de uma vez, junto com a fila de gravações, só com login. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { hoje } from '../dados/datas';
import { supabase } from '../dados/supabase';
import { VERSAO } from './versao';

export type Evento =
  | 'abriu'
  | 'criou_area'
  | 'plano_proposto'
  | 'plano_comecado'
  | 'marcou_passo'
  | 'conversou'
  /* o começo (onboarding), na ordem das etapas; pulou = saiu antes de começar um plano */
  | 'onboarding_viu'
  | 'onboarding_nota'
  | 'onboarding_objetivo'
  | 'onboarding_rotina'
  | 'onboarding_plano'
  | 'onboarding_comecou'
  | 'onboarding_passo'
  | 'onboarding_pulou';

const CHAVE = 'nivo-funil-v1';
/* pendentes ("nome:dia") e os já mandados hoje (para não repetir) */
let pendentes = new Set<string>();
let mandados = new Set<string>();
let lido = false;

async function ler() {
  if (lido) return;
  lido = true;
  try {
    const o = JSON.parse((await AsyncStorage.getItem(CHAVE)) ?? '{}') as { p?: string[]; m?: string[] };
    const dia = hoje();
    (o.p ?? []).forEach(k => pendentes.add(k));
    (o.m ?? []).filter(k => k.endsWith(dia)).forEach(k => mandados.add(k));
  } catch {
    /* começa vazio */
  }
}
const guardar = () => AsyncStorage.setItem(CHAVE, JSON.stringify({ p: [...pendentes], m: [...mandados] })).catch(() => {});

export async function evento(nome: Evento) {
  await ler();
  const k = `${nome}:${hoje()}`;
  if (mandados.has(k) || pendentes.has(k)) return;
  pendentes.add(k);
  guardar();
}

/* manda os pendentes (chamado depois da fila de gravações); o banco ignora o repetido e recusa dia de mais de 2 dias atrás */
let enviando = false;
export async function enviarFunil(usuario: string) {
  await ler();
  if (enviando || !pendentes.size) return;
  enviando = true;
  const lote = [...pendentes];
  const plataforma = Platform.OS === 'web' || Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : '';
  const linhas = lote.map(k => {
    const [nome, dia] = k.split(':');
    return { owner_id: usuario, nome, dia, versao: VERSAO, plataforma };
  });
  const { error } = await supabase.from('eventos').upsert(linhas, { onConflict: 'owner_id,nome,dia', ignoreDuplicates: true });
  /* sem internet: tenta na próxima; recusado pela regra (dia velho, tabela que não existe): descarta */
  if (!error || /^(2|42P01|PGRST205|42501)/.test(error.code ?? '')) {
    lote.forEach(k => {
      pendentes.delete(k);
      mandados.add(k);
    });
    mandados = new Set([...mandados].filter(k => k.endsWith(hoje())));
    guardar();
  }
  enviando = false;
}
