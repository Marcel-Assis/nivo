-- Frente 07 (conta H), 26/12/2026: Trazer do Homya e Hoje junto (combinado docs/integracao-homya.md v9, seções 4b e 10).
-- Aplicada pelo Claude direto no banco do Nivo (Marcel, 26/12/2026: banco sem perguntar, só o que apaga dados ou custa dinheiro).

-- 1) O que veio do Homya, como veio (cada coisa com o id do Homya, sem nada da casa: a função homya-levar limpa antes).
--    Serve de id de origem (levar de novo atualiza, não duplica) e guarda o que ainda não tem lugar no Nivo (contas, gastos,
--    bolsos, objetivos de guardar: a frente 04 lê daqui, sem pedir para a pessoa trazer de novo). Só da pessoa: owner_id e RLS.
create table public.do_homya (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  parte text not null check (parte in ('habitos', 'guardar', 'registros', 'tarefas', 'tarefas_feitas', 'anotacoes', 'listas',
    'compromissos', 'contas', 'gastos', 'bolsos', 'notas_da_semana', 'resumos_da_semana')),
  id_origem text not null check (char_length(id_origem) between 1 and 80),
  documento jsonb not null check (octet_length(documento::text) <= 100000),
  levado_em timestamptz not null default now(),
  primary key (owner_id, parte, id_origem)
);
alter table public.do_homya enable row level security;
create policy "do_homya: só o dono" on public.do_homya for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- 2) A marca "trouxe do Homya": quando e quanto. É ela que mostra "Abrir o Homya" em Você (P8 do combinado).
create table public.homya_trazido (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  levado_em timestamptz not null default now(),
  contagem jsonb not null default '{}'::jsonb check (octet_length(contagem::text) <= 4000)
);
alter table public.homya_trazido enable row level security;
create policy "homya_trazido: só o dono" on public.homya_trazido for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- 3) Hoje junto: o refresh token do Homya, cifrado (AES-GCM, chave só no segredo HOMYA_HOJE_CHAVE da função homya-hoje).
--    Mora no esquema privado (fora da API): nem a própria pessoa lê. Só a função homya-hoje, pela service_role, nas funções abaixo.
create table privado.homya_ligacao (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  cifrado text not null check (char_length(cifrado) <= 8000),
  desde timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table privado.homya_ligacao enable row level security;

create or replace function public.homya_ligacao_ler(p_owner uuid)
returns table (cifrado text, desde timestamptz) language sql security definer set search_path = '' as $$
  select l.cifrado, l.desde from privado.homya_ligacao l where l.owner_id = p_owner;
$$;
create or replace function public.homya_ligacao_gravar(p_owner uuid, p_cifrado text)
returns void language sql security definer set search_path = '' as $$
  insert into privado.homya_ligacao (owner_id, cifrado) values (p_owner, p_cifrado)
  on conflict (owner_id) do update set cifrado = excluded.cifrado, atualizado_em = now();
$$;
-- apaga só a linha da própria ligação (a pessoa desligou, ou o Homya disse que não há ligação)
create or replace function public.homya_ligacao_esquecer(p_owner uuid)
returns void language sql security definer set search_path = '' as $$
  delete from privado.homya_ligacao where owner_id = p_owner;
$$;
revoke all on function public.homya_ligacao_ler(uuid) from public, anon, authenticated;
revoke all on function public.homya_ligacao_gravar(uuid, text) from public, anon, authenticated;
revoke all on function public.homya_ligacao_esquecer(uuid) from public, anon, authenticated;
grant execute on function public.homya_ligacao_ler(uuid) to service_role;
grant execute on function public.homya_ligacao_gravar(uuid, text) to service_role;
grant execute on function public.homya_ligacao_esquecer(uuid) to service_role;
