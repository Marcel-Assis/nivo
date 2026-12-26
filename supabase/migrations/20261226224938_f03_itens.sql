-- Frente 03 (conta N), 26/12/2026: tarefas, anotações e listas (e, nos próximos lotes, compromissos, projetos e remédios).
-- Uma tabela só para as seis coisas, para o app ler tudo num pedido (poucas leituras no plano grátis do Supabase). Cada linha guarda
-- o item inteiro em documento (o formato está em src/blocos/*/regras.ts); apagar vira apagado = true, para o outro aparelho saber.
-- Só da pessoa: owner_id e RLS. Aplicada pelo Claude com o ok do Marcel (26/12/2026, "Pode criar").
create table public.itens (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('tarefa', 'nota', 'lista', 'compromisso', 'projeto', 'remedio')),
  id text not null check (char_length(id) <= 40),
  documento jsonb check (documento is null or octet_length(documento::text) <= 100000),
  apagado boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, tipo, id)
);
create index itens_mudou on public.itens(owner_id, atualizado_em);
alter table public.itens enable row level security;
create policy "itens: só o dono" on public.itens for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
