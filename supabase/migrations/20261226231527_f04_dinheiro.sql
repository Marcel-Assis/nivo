-- Frente 04 (conta H), 26/12/2026: o dinheiro pessoal (contas, gastos, renda, dívidas, objetivos e o plano 50/30/20).
-- Mesmo jeito da tabela itens da frente 03: uma linha por coisa, o documento inteiro (formato em src/blocos/dinheiro/regras.ts);
-- apagar vira apagado = true, para o outro aparelho saber. Só da pessoa: owner_id e RLS. Tabela própria para não mexer na da 03.
-- Aplicada pelo Claude direto no banco (banco sem perguntar, Marcel 26/12/2026); versão registrada 20261226231527.
create table public.dinheiro (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('conta', 'gasto', 'fonte', 'entrada', 'divida', 'objetivo', 'plano')),
  id text not null check (char_length(id) <= 40),
  documento jsonb check (documento is null or octet_length(documento::text) <= 100000),
  apagado boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, tipo, id)
);
create index dinheiro_mudou on public.dinheiro(owner_id, atualizado_em);
alter table public.dinheiro enable row level security;
create policy "dinheiro: só o dono" on public.dinheiro for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke truncate on public.dinheiro from anon, authenticated;
