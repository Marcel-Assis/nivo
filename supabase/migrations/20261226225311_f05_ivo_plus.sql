-- Frente 05 (26/12/2026): o Ivo é do Nivo Plus (Marcel, 26/12/2026). No grátis a pessoa monta os planos à mão e pode ter
-- uma amostra: o Ivo monta um plano para ela (até 3 propostas: o plano e 2 ajustes). Até o Plus estar à venda, usam o Ivo
-- só as contas liberadas (Marcel, Gus e quem eles convidarem para testar), em privado.ia_liberada.
-- A trava começa desligada (privado.ia_config.so_plus = false): liga quando o plano feito à mão estiver no app.
-- Quando a frente 08 tiver o Plus de verdade, acesso_ia() passa a olhar também o plano da pessoa.

-- quem usa o Ivo sem limite de amostra (teste, convidados; depois o Plus). Ninguém de fora lê nem grava: só as funções abaixo.
create table if not exists privado.ia_liberada (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  motivo text not null default 'teste' check (motivo in ('teste', 'convite', 'plus')),
  criado_em timestamptz not null default now()
);

-- quantas propostas de plano a amostra do grátis já usou
create table if not exists privado.ia_amostra (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  propostas integer not null default 0,
  atualizado_em timestamptz not null default now()
);

-- a chave geral: com so_plus = false, todo mundo com conta usa o Ivo como antes
create table if not exists privado.ia_config (
  id boolean primary key default true check (id),
  so_plus boolean not null default false,
  amostra_propostas integer not null default 3 check (amostra_propostas between 0 and 20)
);
insert into privado.ia_config (id) values (true) on conflict (id) do nothing;

-- o que a pessoa pode com o Ivo agora: livre (liberada, ou trava desligada), amostra (ainda tem propostas) ou fechado.
-- O app usa para mostrar a linha do Ivo ou o convite ao Plus; a função nivo-ia usa para barrar no servidor.
create or replace function public.acesso_ia()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := auth.uid(); c privado.ia_config; usadas integer;
begin
  if eu is null then return jsonb_build_object('nivel', 'fechado', 'restam', 0); end if;
  select * into c from privado.ia_config where id;
  if not coalesce(c.so_plus, false) or exists (select 1 from privado.ia_liberada where owner_id = eu) then
    return jsonb_build_object('nivel', 'livre', 'restam', null);
  end if;
  select propostas into usadas from privado.ia_amostra where owner_id = eu;
  if coalesce(usadas, 0) < c.amostra_propostas then
    return jsonb_build_object('nivel', 'amostra', 'restam', c.amostra_propostas - coalesce(usadas, 0));
  end if;
  return jsonb_build_object('nivel', 'fechado', 'restam', 0);
end $$;
revoke all on function public.acesso_ia() from public, anon;
grant execute on function public.acesso_ia() to authenticated;

-- conta uma proposta de plano da amostra (a função nivo-ia chama quando o Ivo propõe um plano a quem está na amostra)
create or replace function public.gastar_amostra_ia()
returns void language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid();
begin
  if eu is null then return; end if;
  insert into privado.ia_amostra as a (owner_id, propostas) values (eu, 1)
  on conflict (owner_id) do update set propostas = a.propostas + 1, atualizado_em = now();
end $$;
revoke all on function public.gastar_amostra_ia() from public, anon;
grant execute on function public.gastar_amostra_ia() to authenticated;

-- As contas liberadas entram à mão, sem e-mail no repositório (é público):
-- insert into privado.ia_liberada (owner_id, motivo) values ('<id da conta>', 'teste') on conflict do nothing;
-- Ligar a trava: update privado.ia_config set so_plus = true;
