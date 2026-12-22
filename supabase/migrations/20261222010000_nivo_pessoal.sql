-- Nivo, app pessoal com IA (22/12/2026). O banco do Nivo de vagas foi limpo antes (com o ok do Marcel); este é o começo do esquema novo.
-- Tudo é só da pessoa: cada linha tem owner_id e o RLS deixa cada um ver e mudar só o que é seu.

-- planos aceitos (a proposta da IA fica só no aparelho até a pessoa aceitar). O documento é o plano inteiro (src/dados/tipos.ts).
-- O id nasce no aparelho e só é único por pessoa (o plano escondido dos avulsos é "avulsos" para todo mundo).
create table public.planos (
  id text not null check (char_length(id) between 1 and 40),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  status text not null check (status in ('ativo', 'pausado', 'concluido')),
  documento jsonb not null check (pg_column_size(documento) <= 65536),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, id)
);
create index planos_dono on public.planos(owner_id, atualizado_em desc);
alter table public.planos enable row level security;
create policy "planos: só o dono" on public.planos for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- o que a pessoa marcou como feito: hábito por dia (h:dia:plano:hábito) ou tarefa (t:plano:tarefa)
create table public.feitos (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave text not null check (char_length(chave) <= 120),
  feito_em timestamptz not null default now(),
  primary key (owner_id, chave)
);
alter table public.feitos enable row level security;
create policy "feitos: só o dono" on public.feitos for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- quantas mensagens cada pessoa mandou para a IA por dia (dia de São Paulo). Só a função nivo-ia conta, por usar_ia().
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;
create table privado.uso_ia (
  owner_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  mensagens integer not null default 0,
  primary key (owner_id, dia)
);

-- conta uma mensagem e diz se ainda cabe no limite do dia
create or replace function public.usar_ia(p_limite integer default 30)
returns boolean language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid(); n integer;
begin
  if eu is null then return false; end if;
  insert into privado.uso_ia as u (owner_id, dia, mensagens) values (eu, (now() at time zone 'America/Sao_Paulo')::date, 1)
  on conflict (owner_id, dia) do update set mensagens = u.mensagens + 1
  returning mensagens into n;
  return n <= least(greatest(p_limite, 1), 200);
end $$;
revoke all on function public.usar_ia(integer) from public, anon;
grant execute on function public.usar_ia(integer) to authenticated;
