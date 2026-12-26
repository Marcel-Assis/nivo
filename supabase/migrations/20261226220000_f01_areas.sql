-- Frente 01 (conta N), 26/12/2026: as áreas da vida (Estudo, Saúde, Leitura…). O modelo do Gus (24/12): as áreas organizam, o Hoje executa.
-- Cada plano diz a área dele dentro do documento (planos.documento->>'area'); esta tabela guarda só a lista de áreas da pessoa.
-- Só da pessoa: owner_id e RLS, como planos, feitos e registros. Aplicada pelo Claude no banco do Nivo, com o ok do Marcel ou do Gus (Marcel, 26/12/2026: aplica direto, sem colar).
create table if not exists public.areas (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (char_length(id) <= 40),
  nome text not null check (char_length(nome) between 1 and 40),
  cor text not null check (cor in ('a1', 'a2', 'a3', 'a4')),
  criada_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, id)
);
alter table public.areas enable row level security;
drop policy if exists "areas: só o dono" on public.areas;
create policy "areas: só o dono" on public.areas for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
-- o aviso do Supabase sobre privado.uso_ia: liga o RLS (sem política; o esquema privado já não tem acesso de anon nem authenticated)
alter table privado.uso_ia enable row level security;
