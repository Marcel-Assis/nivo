/* A área da empresa no Supabase: empresa com CNPJ, vagas do Nivo e candidatos.
   Regras no banco (supabase/migrations/20261220213000_area_da_empresa.sql): a empresa só vê o perfil completo de quem se
   candidatou às vagas dela; na busca, só quem marcou "Aceito ser encontrado"; vaga só fica pública com a empresa verificada. */
import type { Contrato, Vaga } from './exemplos';
import { supabase, traduzirErro } from './supabase';

export type Empresa = { id: string; nome: string; cnpj: string; endereco: string; cidade: string; verificada: boolean };
export type Modelo = 'presencial' | 'hibrido' | 'remoto';
export type LinhaVaga = {
  id: string;
  empresa: string;
  titulo: string;
  descricao: string;
  endereco: string;
  bairro: string | null;
  cidade: string;
  modelo: Modelo;
  contrato: Contrato;
  salario_min: number;
  salario_max: number;
  exige: string[];
  aberta: boolean;
  criada_em: string;
  empresas?: { nome: string } | null;
};
export type Situacao = 'enviada' | 'em_analise' | 'contratado' | 'nao_selecionado';
export const SITUACOES: { id: Situacao; nome: string }[] = [
  { id: 'em_analise', nome: 'Em análise' },
  { id: 'contratado', nome: 'Contratado' },
  { id: 'nao_selecionado', nome: 'Não selecionado' },
];
export const nomeSituacao = (s: Situacao) => (s === 'enviada' ? 'Aguardando resposta' : SITUACOES.find(x => x.id === s)?.nome ?? s);

export type Candidato = {
  usuario: string;
  nome: string | null;
  cidade: string | null;
  resumo: string | null;
  curriculo_caminho: string | null;
  provas: { competencia: string; acertos: number; total: number; aprovado: boolean }[];
  cursos: string[];
  certificados: { titulo: string; emissor: string | null; arquivo_caminho: string | null }[];
  candidatura?: { situacao: Situacao; feedback: string | null; criada_em: string };
};

const MODELO: Record<Modelo, Vaga['modelo']> = { presencial: 'Presencial', hibrido: 'Híbrido', remoto: 'Remoto' };
export const NOMES_MODELO = MODELO;

export const paraVaga = (l: LinhaVaga): Vaga => ({
  id: l.id,
  area: 'tecnologia',
  titulo: l.titulo,
  empresa: l.empresas?.nome ?? '',
  endereco: l.endereco,
  bairro: l.bairro ?? undefined,
  cidade: l.cidade,
  modelo: MODELO[l.modelo],
  salario: [l.salario_min, l.salario_max],
  contrato: l.contrato,
  descricao: l.descricao,
  origem: 'nivo',
  exige: l.exige,
  publicada: l.criada_em,
});

const erro = (e: { message: string } | null) => (e ? { erro: traduzirErro(e.message) } : {});
export const soDigitos = (s: string) => s.replace(/\D/g, '');

/* CNPJ com dígitos verificadores certos (a equipe do Nivo ainda confere na Receita antes de verificar). */
export function cnpjValido(cnpj: string) {
  const d = soDigitos(cnpj);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const dv = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = [...base].reduce((s, n, i) => s + Number(n) * pesos[i], 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(d.slice(0, 12)) === Number(d[12]) && dv(d.slice(0, 13)) === Number(d[13]);
}

export async function minhaEmpresa(usuario: string) {
  const r = await supabase.from('membros_empresa').select('empresas(id, nome, cnpj, endereco, cidade, verificada)').eq('usuario', usuario).limit(1).maybeSingle();
  if (r.error) throw r.error;
  return ((r.data as { empresas: Empresa | null } | null)?.empresas ?? null) as Empresa | null;
}

export async function cadastrarEmpresa(dados: { nome: string; cnpj: string; endereco: string; cidade: string }) {
  const r = await supabase.from('empresas').insert({ ...dados, cnpj: soDigitos(dados.cnpj) });
  if (r.error?.message.includes('duplicate')) return { erro: 'Este CNPJ já tem cadastro no Nivo. Peça acesso a quem cadastrou.' };
  return erro(r.error);
}

export async function vagasDaEmpresa(empresa: string) {
  const r = await supabase.from('vagas').select('*, empresas(nome)').eq('empresa', empresa).order('criada_em', { ascending: false });
  if (r.error) throw r.error;
  return (r.data ?? []) as LinhaVaga[];
}

export async function vagasPublicas() {
  const r = await supabase.from('vagas').select('*, empresas(nome)').eq('aberta', true).order('criada_em', { ascending: false });
  if (r.error) throw r.error;
  return (r.data ?? []) as LinhaVaga[];
}

export async function publicarVaga(v: Omit<LinhaVaga, 'id' | 'aberta' | 'criada_em' | 'empresas'>) {
  const r = await supabase.from('vagas').insert(v).select('id').single();
  return r.error ? { erro: traduzirErro(r.error.message) } : { id: r.data.id as string };
}

export async function fecharVaga(id: string, aberta: boolean) {
  return erro((await supabase.from('vagas').update({ aberta }).eq('id', id)).error);
}

/* Junta perfil, provas, cursos e certificados de vários candidatos (as regras do banco só deixam ver quem pode). */
async function montar(ids: string[]): Promise<Candidato[]> {
  if (!ids.length) return [];
  const [p, pr, cu, ce] = await Promise.all([
    supabase.from('perfis').select('id, nome, cidade, resumo, curriculo_caminho').in('id', ids),
    supabase.from('provas').select('usuario, competencia, acertos, total, aprovado').in('usuario', ids),
    supabase.from('cursos_feitos').select('usuario, curso_id').in('usuario', ids),
    supabase.from('certificados').select('usuario, titulo, emissor, arquivo_caminho').in('usuario', ids),
  ]);
  const falha = p.error ?? pr.error ?? cu.error ?? ce.error;
  if (falha) throw falha;
  return (p.data ?? []).map(x => ({
    usuario: x.id,
    nome: x.nome,
    cidade: x.cidade,
    resumo: x.resumo,
    curriculo_caminho: x.curriculo_caminho,
    provas: (pr.data ?? []).filter(y => y.usuario === x.id),
    cursos: (cu.data ?? []).filter(y => y.usuario === x.id).map(y => y.curso_id),
    certificados: (ce.data ?? []).filter(y => y.usuario === x.id),
  }));
}

export async function candidatosDaVaga(vaga: string) {
  const r = await supabase.from('candidaturas').select('usuario, situacao, feedback, criada_em').eq('vaga_id', vaga).order('criada_em');
  if (r.error) throw r.error;
  const lista = await montar((r.data ?? []).map(c => c.usuario));
  return lista.map(c => ({ ...c, candidatura: (r.data ?? []).find(x => x.usuario === c.usuario) as Candidato['candidatura'] }));
}

export async function responder(vaga: string, usuarios: string[], situacao: Situacao, feedback: string | null) {
  const r = await supabase
    .from('candidaturas')
    .update({ situacao, feedback: feedback?.trim() || null, respondida_em: new Date().toISOString() })
    .eq('vaga_id', vaga)
    .in('usuario', usuarios);
  return erro(r.error);
}

/* Busca de candidatos (empresa -> candidato): só quem aceitou ser encontrado e só para empresa verificada. */
export async function buscarCandidatos() {
  const r = await supabase.from('perfis').select('id').eq('aceita_ser_encontrado', true).limit(200);
  if (r.error) throw r.error;
  return montar((r.data ?? []).map(x => x.id));
}
