/* Currículo em PDF e certificados: os arquivos ficam no bucket privado "documentos", na pasta da própria pessoa
   ({usuario}/...). Para abrir, o app pede um link assinado que vale poucos minutos. */
import * as DocumentPicker from 'expo-document-picker';
import { BUCKET, supabase, traduzirErro } from './supabase';

export type Perfil = {
  nome: string | null;
  cidade: string | null;
  resumo: string | null;
  curriculo_caminho: string | null;
  curriculo_nome: string | null;
  aceita_ser_encontrado: boolean;
};
export type Certificado = { id: string; titulo: string; emissor: string | null; emitido_em: string | null; arquivo_caminho: string | null };

const MAX = 10 * 1024 * 1024;

/* sempre filtrando pela própria pessoa: uma conta de empresa também enxerga perfis de candidatos */
export async function lerPerfil(usuario: string) {
  const r = await supabase.from('perfis').select('nome, cidade, resumo, curriculo_caminho, curriculo_nome, aceita_ser_encontrado').eq('id', usuario).maybeSingle();
  if (r.error) throw r.error;
  return r.data as Perfil | null;
}

export async function salvarPerfil(usuario: string, campos: Partial<Perfil>) {
  const r = await supabase.from('perfis').update(campos).eq('id', usuario);
  return r.error ? { erro: traduzirErro(r.error.message) } : {};
}

/* Abre o seletor de arquivo. Devolve null se a pessoa cancelou. */
async function escolher(tipos: string[]) {
  const r = await DocumentPicker.getDocumentAsync({ type: tipos, copyToCacheDirectory: true, multiple: false });
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  if (a.size && a.size > MAX) return { erro: traduzirErro('size') };
  const corpo = a.file ?? (await (await fetch(a.uri)).blob());
  return { nome: a.name, tipo: a.mimeType ?? 'application/pdf', corpo };
}

async function enviar(caminho: string, arq: { tipo: string; corpo: Blob }) {
  const r = await supabase.storage.from(BUCKET).upload(caminho, arq.corpo, { upsert: true, contentType: arq.tipo });
  return r.error ? { erro: traduzirErro(r.error.message) } : {};
}

export async function enviarCurriculo(usuario: string) {
  const arq = await escolher(['application/pdf']);
  if (!arq) return {};
  if ('erro' in arq) return arq;
  const caminho = `${usuario}/curriculo.pdf`;
  const e = await enviar(caminho, arq);
  if (e.erro) return e;
  return salvarPerfil(usuario, { curriculo_caminho: caminho, curriculo_nome: arq.nome });
}

export async function removerCurriculo(usuario: string, caminho: string) {
  await supabase.storage.from(BUCKET).remove([caminho]);
  return salvarPerfil(usuario, { curriculo_caminho: null, curriculo_nome: null });
}

export async function abrirArquivo(caminho: string) {
  const r = await supabase.storage.from(BUCKET).createSignedUrl(caminho, 300);
  if (r.error || !r.data) return { erro: traduzirErro(r.error?.message ?? '') };
  return { url: r.data.signedUrl };
}

export async function lerCertificados(usuario: string) {
  const r = await supabase.from('certificados').select('id, titulo, emissor, emitido_em, arquivo_caminho').eq('usuario', usuario).order('criado_em', { ascending: false });
  if (r.error) throw r.error;
  return (r.data ?? []) as Certificado[];
}

/* Cria o certificado; o arquivo (PDF ou imagem) é opcional e a pessoa escolhe na hora. */
export async function adicionarCertificado(usuario: string, titulo: string, emissor: string, comArquivo: boolean) {
  const id = crypto.randomUUID();
  let arquivo_caminho: string | null = null;
  if (comArquivo) {
    const arq = await escolher(['application/pdf', 'image/png', 'image/jpeg']);
    if (!arq) return { cancelado: true };
    if ('erro' in arq) return arq;
    const ext = arq.tipo === 'image/png' ? 'png' : arq.tipo === 'image/jpeg' ? 'jpg' : 'pdf';
    arquivo_caminho = `${usuario}/certificados/${id}.${ext}`;
    const e = await enviar(arquivo_caminho, arq);
    if (e.erro) return e;
  }
  const r = await supabase.from('certificados').insert({ id, usuario, titulo: titulo.trim(), emissor: emissor.trim() || null, arquivo_caminho });
  return r.error ? { erro: traduzirErro(r.error.message) } : {};
}

export async function removerCertificado(c: Certificado) {
  if (c.arquivo_caminho) await supabase.storage.from(BUCKET).remove([c.arquivo_caminho]);
  const r = await supabase.from('certificados').delete().eq('id', c.id);
  return r.error ? { erro: traduzirErro(r.error.message) } : {};
}
