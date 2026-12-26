-- Frente 01 (conta N), 26/12/2026: o funil (quantas pessoas abrem, criam uma área, começam um plano, marcam um passo, conversam com o Ivo).
-- Só o tipo da ação, nunca o conteúdo (nem nome de plano, de área ou o que a pessoa escreveu). Ok do Marcel em 26/12/2026.
-- Cada pessoa só grava os próprios eventos e não lê nenhum: a leitura é do painel (service_role), contando por tipo e por dia.
-- O app junta os eventos no aparelho e manda de uma vez (src/lib/funil.ts); o mesmo tipo, no máximo uma vez por dia por pessoa.
create table if not exists public.eventos (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (nome ~ '^[a-z][a-z_]{1,39}$'),
  dia date not null,
  versao text not null default '' check (char_length(versao) <= 20),
  plataforma text not null default '' check (plataforma in ('', 'web', 'ios', 'android')),
  criado_em timestamptz not null default now(),
  primary key (owner_id, nome, dia)
);
alter table public.eventos enable row level security;
drop policy if exists "eventos: grava os seus" on public.eventos;
create policy "eventos: grava os seus" on public.eventos for insert to authenticated
  with check (owner_id = (select auth.uid()) and dia between current_date - 2 and current_date + 1);
create index if not exists eventos_por_dia on public.eventos (dia, nome);
