/* O cliente do Supabase (projeto "nivo"). A chave pública pode ficar no app porque quem protege os dados são as regras
   RLS: cada pessoa só lê e grava o que é dela. Endereço e chave vêm do .env (nunca do repositório): veja .env.example. */
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const chave = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
/* O login fica sempre ligado (frente 09, 26/12/2026): o Nivo não terá domínio próprio, então a trava "até ter domínio" saiu.
   Só EXPO_PUBLIC_LOGIN=nao desliga (para testar o app sem conta); desligado, nada fala com o Supabase e tudo fica no aparelho. */
export const LOGIN_LIGADO = process.env.EXPO_PUBLIC_LOGIN !== 'nao';
export const configurado = !!url && !!chave && LOGIN_LIGADO;
/* para a resposta em partes da IA (src/dados/ia.ts), que vai por fetch e não pelo cliente */
export const SUPABASE_URL = url;
export const SUPABASE_CHAVE = chave;

export const supabase = createClient(url || 'https://configure-o-env.supabase.co', chave || 'sem-chave', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
});

export const BUCKET = 'documentos';

/* Mensagens de erro do login em uma frase que diz o que fazer. */
export function traduzirErro(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Não achamos este e-mail com esta senha. Confira a senha ou crie a sua conta.';
  if (m.includes('email not confirmed')) return 'Falta confirmar o e-mail: abra o link que enviamos e tente de novo.';
  if (m.includes('already registered')) return 'Este e-mail já tem conta. Entre com a sua senha.';
  if (m.includes('password')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (m.includes('rate limit')) return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
  if (m.includes('network') || m.includes('fetch')) return 'Sem internet. Conecte e tente de novo.';
  if (m.includes('mime') || m.includes('type')) return 'Envie um arquivo PDF, PNG ou JPG.';
  if (m.includes('size') || m.includes('large')) return 'O arquivo passa de 10 MB. Envie um menor.';
  return 'Não deu certo agora. Tente de novo em instantes.';
}
