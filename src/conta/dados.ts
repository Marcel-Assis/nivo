/* "Baixar o que é meu" e "Excluir conta" (frente 09; lojas e LGPD). O banco responde pela função nivo-conta; o que fica só no
   aparelho (conversa com o Ivo, proposta, rascunhos) entra junto no arquivo. Excluir apaga a conta, os dados no banco e os deste aparelho. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { CHAVE_SESSAO, configurado, supabase } from '../dados/supabase';
import { CAMINHO, chaveDoNivo } from '../lib/endereco';

async function doAparelho() {
  const chaves = (await AsyncStorage.getAllKeys()).filter(k => k.startsWith('nivo'));
  const pares = await AsyncStorage.multiGet(chaves);
  const saida: Record<string, unknown> = {};
  for (const [k, v] of pares) {
    if (!v || k.includes('auth-token')) continue; // o login não vai no arquivo
    try {
      saida[k] = JSON.parse(v);
    } catch {
      saida[k] = v;
    }
  }
  return saida;
}

/* monta o arquivo e entrega: na web baixa; no celular abre o compartilhar (salvar em Arquivos, mandar por e-mail…) */
export async function baixarOQueEMeu(logado: boolean): Promise<{ erro?: string }> {
  let banco: unknown = null;
  if (configurado && logado) {
    const { data, error } = await supabase.functions.invoke('nivo-conta', { body: { acao: 'baixar' } });
    if (error) return { erro: 'Não deu para buscar o que está na sua conta. Confira a internet e tente de novo.' };
    banco = data;
  }
  const dia = new Date().toISOString().slice(0, 10);
  const texto = JSON.stringify({ app: 'Nivo', gerado_em: new Date().toISOString(), conta: banco, aparelho: await doAparelho() }, null, 2);
  const nome = `nivo-meus-dados-${dia}.json`;
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    return {};
  }
  const arquivo = new File(Paths.cache, nome);
  if (arquivo.exists) arquivo.delete();
  arquivo.create();
  arquivo.write(texto);
  await Sharing.shareAsync(arquivo.uri, { mimeType: 'application/json', dialogTitle: 'Seus dados do Nivo', UTI: 'public.json' });
  return {};
}

/* apaga a conta (banco, arquivos e cadastro) e limpa este aparelho; sem conta, só limpa o aparelho */
export async function excluirTudo(logado: boolean): Promise<{ erro?: string }> {
  if (configurado && logado) {
    const { error } = await supabase.functions.invoke('nivo-conta', { body: { acao: 'excluir', confirmo: 'EXCLUIR' } });
    if (error) return { erro: 'Não deu para excluir agora. Confira a internet e tente de novo; nada foi apagado.' };
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }
  if (Platform.OS === 'web') await AsyncStorage.multiRemove((await AsyncStorage.getAllKeys()).filter(k => chaveDoNivo(k, CHAVE_SESSAO)));
  else await AsyncStorage.clear();
  if (Platform.OS === 'web') window.location.replace(`${CAMINHO}/`);
  else await reloadAppAsync('conta excluída');
  return {};
}
