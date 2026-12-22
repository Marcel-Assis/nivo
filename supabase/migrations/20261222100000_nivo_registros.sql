-- Nivo, lote 1 do que vem do Pessoal do Homya (22/12/2026): hábitos que se medem (água, páginas, minutos, km, horas).
-- registros: quanto a pessoa anotou num dia de um hábito, pela mesma chave dos feitos (h:dia:plano:hábito). Ao chegar no alvo,
-- o app grava também o feito do dia. Só da pessoa: owner_id e RLS, como planos e feitos.
create table public.registros (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave text not null check (char_length(chave) <= 120),
  valor numeric not null check (valor > 0 and valor < 1000000),
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, chave)
);
alter table public.registros enable row level security;
create policy "registros: só o dono" on public.registros for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
