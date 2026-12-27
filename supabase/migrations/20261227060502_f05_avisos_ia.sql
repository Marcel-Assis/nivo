-- Frente 05 (27/12/2026): "Avisar sobre esta resposta" (regra das lojas para conteúdo gerado por IA).
-- A pessoa avisa que uma resposta do Nivo veio errada, ofensiva ou perigosa. Fica só a resposta avisada e o motivo; quem lê é o time pelo painel.
create table public.avisos_ia (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  resposta text not null check (char_length(resposta) between 1 and 4000),
  motivo text not null check (motivo in ('errada', 'ofensiva', 'perigosa', 'outro')),
  criado_em timestamptz not null default now()
);
create index avisos_ia_quando on public.avisos_ia(criado_em);
alter table public.avisos_ia enable row level security;
create policy "avisos_ia: a pessoa avisa" on public.avisos_ia for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "avisos_ia: a pessoa vê os seus" on public.avisos_ia for select to authenticated using (owner_id = (select auth.uid()));
