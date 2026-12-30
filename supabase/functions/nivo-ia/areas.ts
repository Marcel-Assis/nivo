// As áreas da vida (frente 01: tabela areas). O Nivo vê a lista pelo apelido (a1, a2…) e propõe em qual área o plano entra:
// uma que já existe ou uma nova. Quem cria a área é o app, quando a pessoa começa o plano (a IA propõe, a pessoa decide).
/* roda: o número da área na Roda da Vida (0 a 10, a nota da pessoa mais o que os planos somaram); nota: a última nota que ela deu */
export type Area = { id: string; ref: string; nome: string; roda?: number; nota?: number };

/* o que a resposta leva para a prévia: id da área que já existe (ou null) e o nome; nova = o app cria ao começar o plano */
export function areaDoPlano(proposta: unknown, areas: Area[], daConversa: Area | null): { id: string | null; nome: string; nova: boolean } | null {
  const p = (proposta ?? {}) as { existente?: unknown; nova?: unknown };
  const achada = areas.find(a => a.ref === p.existente || a.id === p.existente);
  if (achada) return { id: achada.id, nome: achada.nome, nova: false };
  const nome = typeof p.nova === 'string' ? p.nova.trim().replace(/\s+/g, ' ').slice(0, 30) : '';
  if (nome) {
    const igual = areas.find(a => a.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'));
    return igual ? { id: igual.id, nome: igual.nome, nova: false } : { id: null, nome, nova: true };
  }
  return daConversa ? { id: daConversa.id, nome: daConversa.nome, nova: false } : null;
}
