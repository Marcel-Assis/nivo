-- Frente 02 (conta N), 26/12/2026: a rotina e a escala, o que cada hábito guarda além do número do dia (peso, tempo da corrida,
-- livro, pomodoro, parar de, peso) e a dieta. Três documentos por pessoa (chave rotina, habitos, dieta), cada um inteiro em
-- documento; o mais recente ganha (atualizado_em = hora da mudança no aparelho). Um pedido só para ler tudo.
-- Só da pessoa: owner_id e RLS. Aplicada pelo Claude (Marcel, 26/12/2026: "no Nivo, pode aplicar no banco e publicar sem perguntar").
create table public.dados02 (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave text not null check (chave in ('rotina', 'habitos', 'dieta')),
  documento jsonb not null check (octet_length(documento::text) <= 300000),
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, chave)
);
alter table public.dados02 enable row level security;
create policy "dados02: só o dono" on public.dados02 for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
