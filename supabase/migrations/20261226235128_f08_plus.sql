-- Frente 08 (conta H), 26/12/2026: o Nivo Plus no servidor. Decisões: Gus 24/12/2026 22:46Z (preços e limites aprovados) e
-- Marcel 26/12/2026 (o Ivo é só do Plus; no grátis, plano à mão e uma amostra do Ivo). Banco sem perguntar (Marcel, 26/12 22:48Z).
--
-- O que entra:
--   privado.plus         quem é Plus, até quando e de onde veio (loja, admin, teste)
--   privado.plus_limites os números do grátis e do Plus num lugar só (mudar sem migração)
--   privado.uso_mes      contadores do mês (dia de São Paulo): conversas, planos novos e refeitos. Só o servidor conta.
--   privado.custo_ia     tokens de cada pedido ao Ivo (sem conteúdo), para o painel ver o custo
--   privado.precos_ia    preço de cada modelo por milhão de tokens (em dólar)
--   privado.admins       quem vê o painel e dá Plus (sem e-mail no repositório: entra à mão)
--   acesso_ia()          passa a olhar o Plus
--   usar_ia_mes()        confere e conta conversa, plano ou refazer
--   meu_plano()          o que o app precisa para as travas (Plus, limites, o quanto já usou)
--   trava de áreas       no grátis, 2 áreas (liga em plus_limites.areas_gratis; começa desligada até a tela mostrar a trava)
--   admin_*()            painel: dar e tirar Plus, ver uso, custo e o funil
--   plus_da_loja()       a função nivo-plus (aviso do RevenueCat) grava a assinatura; só a service_role chama
--
-- Só contam as conversas com o Ivo. Marcar, criar e editar à mão nunca contam (nada disso passa por aqui).

-- 1) quem é Plus
create table if not exists privado.plus (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  origem text not null check (origem in ('loja', 'admin', 'teste')),
  produto text not null default '' check (char_length(produto) <= 100),
  ate timestamptz,                                -- null = sem fim (dado pelo admin)
  fundador boolean not null default false,        -- preço de fundador (R$ 119,90 no 1º ano, só os 300 primeiros)
  primeiro_em timestamptz not null default now(), -- quando virou Plus pela primeira vez (o 1º mês tem mais conversas)
  atualizado_em timestamptz not null default now()
);
alter table privado.plus enable row level security;

-- 2) os números (uma linha só)
create table if not exists privado.plus_limites (
  id boolean primary key default true check (id),
  areas_gratis integer check (areas_gratis is null or areas_gratis between 1 and 50), -- null = trava de áreas desligada
  conversas_amostra integer not null default 10 check (conversas_amostra between 0 and 500), -- grátis, enquanto tem amostra
  conversas_primeiro_mes integer not null default 100 check (conversas_primeiro_mes between 0 and 2000),
  conversas_mes integer not null default 50 check (conversas_mes between 0 and 2000),
  planos_mes integer not null default 3 check (planos_mes between 0 and 100),
  refazer_mes integer not null default 10 check (refazer_mes between 0 and 200),
  fundadores integer not null default 300 check (fundadores between 0 and 100000)
);
insert into privado.plus_limites (id) values (true) on conflict (id) do nothing;
alter table privado.plus_limites enable row level security;

-- 3) contadores do mês
create table if not exists privado.uso_mes (
  owner_id uuid not null references auth.users(id) on delete cascade,
  mes date not null, -- primeiro dia do mês, em São Paulo
  conversas integer not null default 0,
  planos integer not null default 0,
  refazer integer not null default 0,
  atualizado_em timestamptz not null default now(),
  primary key (owner_id, mes)
);
alter table privado.uso_mes enable row level security;

-- 4) custo da IA (só números; a pessoa some daqui se apagar a conta)
create table if not exists privado.custo_ia (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete set null,
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  modelo text not null check (char_length(modelo) <= 60),
  entrada integer not null default 0,
  saida integer not null default 0,
  cache_lido integer not null default 0,
  cache_escrito integer not null default 0,
  criado_em timestamptz not null default now()
);
create index if not exists custo_ia_dia on privado.custo_ia (dia);
alter table privado.custo_ia enable row level security;

create table if not exists privado.precos_ia (
  modelo text primary key,
  entrada numeric not null,       -- US$ por milhão de tokens
  saida numeric not null,
  cache_lido numeric not null,
  cache_escrito numeric not null  -- cache de 5 minutos
);
insert into privado.precos_ia (modelo, entrada, saida, cache_lido, cache_escrito) values
  ('claude-haiku-5-5', 0.10, 0.50, 0.01, 0.125),
  ('claude-sonnet-5-6', 2.00, 10.00, 0.10, 2.50)
on conflict (modelo) do nothing;
alter table privado.precos_ia enable row level security;

create table if not exists privado.admins (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table privado.admins enable row level security;

-- ajudantes (só para as funções abaixo)
create or replace function privado.e_plus(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.plus where owner_id = p and (ate is null or ate > now()));
$$;
create or replace function privado.e_admin(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.admins where owner_id = p);
$$;
create or replace function privado.mes_sp()
returns date language sql stable set search_path = '' as $$
  select date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
$$;
-- o limite de conversas do mês para a pessoa (null = sem limite: contas liberadas para teste)
create or replace function privado.limite_conversas(p uuid)
returns integer language plpgsql stable security definer set search_path = '' as $$
declare l privado.plus_limites; primeiro timestamptz;
begin
  select * into l from privado.plus_limites where id;
  if exists (select 1 from privado.ia_liberada where owner_id = p) then return null; end if;
  if privado.e_plus(p) then
    select primeiro_em into primeiro from privado.plus where owner_id = p;
    return case when primeiro > now() - interval '30 days' then l.conversas_primeiro_mes else l.conversas_mes end;
  end if;
  return l.conversas_amostra;
end $$;

-- 5) acesso_ia(): o Plus libera o Ivo (o resto como a frente 05 deixou)
create or replace function public.acesso_ia()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := auth.uid(); c privado.ia_config; usadas integer; plus boolean;
begin
  if eu is null then return jsonb_build_object('nivel', 'fechado', 'restam', 0, 'plus', false); end if;
  plus := privado.e_plus(eu);
  select * into c from privado.ia_config where id;
  if plus or not coalesce(c.so_plus, false) or exists (select 1 from privado.ia_liberada where owner_id = eu) then
    return jsonb_build_object('nivel', 'livre', 'restam', null, 'plus', plus);
  end if;
  select propostas into usadas from privado.ia_amostra where owner_id = eu;
  if coalesce(usadas, 0) < c.amostra_propostas then
    return jsonb_build_object('nivel', 'amostra', 'restam', c.amostra_propostas - coalesce(usadas, 0), 'plus', false);
  end if;
  return jsonb_build_object('nivel', 'fechado', 'restam', 0, 'plus', false);
end $$;
revoke all on function public.acesso_ia() from public, anon;
grant execute on function public.acesso_ia() to authenticated;

-- 6) confere e conta. p_tipo: conversa | plano | refazer. p_gastar = false só confere (antes de chamar a IA);
--    true conta (depois que a resposta saiu: pedido parado ou com erro não conta). Responde { cabe, usadas, limite }.
create or replace function public.usar_ia_mes(p_tipo text, p_gastar boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid(); l privado.plus_limites; u privado.uso_mes; lim integer; usadas integer; m date := privado.mes_sp();
begin
  if eu is null or p_tipo not in ('conversa', 'plano', 'refazer') then
    return jsonb_build_object('cabe', false, 'usadas', 0, 'limite', 0);
  end if;
  select * into l from privado.plus_limites where id;
  select * into u from privado.uso_mes where owner_id = eu and mes = m;
  usadas := coalesce(case p_tipo when 'conversa' then u.conversas when 'plano' then u.planos else u.refazer end, 0);
  if p_tipo = 'conversa' then
    lim := privado.limite_conversas(eu);
  elsif exists (select 1 from privado.ia_liberada where owner_id = eu) then
    lim := null;
  elsif privado.e_plus(eu) then
    lim := case p_tipo when 'plano' then l.planos_mes else l.refazer_mes end;
  else
    lim := null; -- no grátis, planos e ajustes seguem a amostra (privado.ia_amostra, frente 05)
  end if;
  if lim is not null and usadas >= lim then
    return jsonb_build_object('cabe', false, 'usadas', usadas, 'limite', lim);
  end if;
  if p_gastar then
    insert into privado.uso_mes as x (owner_id, mes, conversas, planos, refazer)
    values (eu, m, (p_tipo = 'conversa')::int, (p_tipo = 'plano')::int, (p_tipo = 'refazer')::int)
    on conflict (owner_id, mes) do update set
      conversas = x.conversas + (p_tipo = 'conversa')::int,
      planos = x.planos + (p_tipo = 'plano')::int,
      refazer = x.refazer + (p_tipo = 'refazer')::int,
      atualizado_em = now();
    usadas := usadas + 1;
  end if;
  return jsonb_build_object('cabe', true, 'usadas', usadas, 'limite', lim);
end $$;
revoke all on function public.usar_ia_mes(text, boolean) from public, anon;
grant execute on function public.usar_ia_mes(text, boolean) to authenticated;

-- a função nivo-ia guarda os tokens de cada chamada (só números)
create or replace function public.anotar_custo_ia(p_modelo text, p_entrada integer, p_saida integer, p_cache_lido integer, p_cache_escrito integer)
returns void language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid();
begin
  if eu is null then return; end if;
  insert into privado.custo_ia (owner_id, modelo, entrada, saida, cache_lido, cache_escrito)
  values (eu, left(p_modelo, 60), greatest(coalesce(p_entrada, 0), 0), greatest(coalesce(p_saida, 0), 0),
          greatest(coalesce(p_cache_lido, 0), 0), greatest(coalesce(p_cache_escrito, 0), 0));
end $$;
revoke all on function public.anotar_custo_ia(text, integer, integer, integer, integer) from public, anon;
grant execute on function public.anotar_custo_ia(text, integer, integer, integer, integer) to authenticated;

-- 7) o que o app precisa para as travas e para a tela do Plus
create or replace function public.meu_plano()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := auth.uid(); l privado.plus_limites; p privado.plus; u privado.uso_mes; plus boolean; liberada boolean; fund integer;
        c privado.ia_config; am integer;
begin
  select * into l from privado.plus_limites where id;
  select * into c from privado.ia_config where id;
  select count(*) into fund from privado.plus where fundador;
  if eu is null then
    return jsonb_build_object('plus', false, 'areas_max', l.areas_gratis, 'fundador_restam', greatest(l.fundadores - fund, 0));
  end if;
  plus := privado.e_plus(eu);
  liberada := exists (select 1 from privado.ia_liberada where owner_id = eu);
  select * into p from privado.plus where owner_id = eu;
  select * into u from privado.uso_mes where owner_id = eu and mes = privado.mes_sp();
  select propostas into am from privado.ia_amostra where owner_id = eu;
  return jsonb_build_object(
    'plus', plus,
    'origem', case when plus then p.origem end,
    'ate', case when plus then p.ate end,
    'fundador', coalesce(plus and p.fundador, false),
    'areas_max', case when plus or liberada then null else l.areas_gratis end,
    'conversas', jsonb_build_object('usadas', coalesce(u.conversas, 0), 'limite', privado.limite_conversas(eu)),
    'planos', jsonb_build_object('usadas', coalesce(u.planos, 0), 'limite', case when liberada then null when plus then l.planos_mes end),
    'refazer', jsonb_build_object('usadas', coalesce(u.refazer, 0), 'limite', case when liberada then null when plus then l.refazer_mes end),
    'no_plus', jsonb_build_object('conversas_primeiro_mes', l.conversas_primeiro_mes, 'conversas_mes', l.conversas_mes,
                                  'planos_mes', l.planos_mes, 'refazer_mes', l.refazer_mes),
    'fundador_restam', greatest(l.fundadores - fund, 0),
    -- a amostra do Ivo no grátis (frente 05): um plano e 2 ajustes
    'amostra', jsonb_build_object('total', c.amostra_propostas, 'restam', greatest(c.amostra_propostas - coalesce(am, 0), 0)),
    'admin', privado.e_admin(eu)
  );
end $$;
revoke all on function public.meu_plano() from public;
grant execute on function public.meu_plano() to anon, authenticated;

-- 8) trava de áreas no grátis (o app já mostra a trava antes; isto é a garantia no servidor).
--    Só na criação: quem sai do Plus guarda as áreas que tem. Desligada enquanto areas_gratis for null.
create or replace function privado.trava_areas()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lim integer; n integer;
begin
  select areas_gratis into lim from privado.plus_limites where id;
  if lim is null or privado.e_plus(new.owner_id) or exists (select 1 from privado.ia_liberada where owner_id = new.owner_id) then
    return new;
  end if;
  if exists (select 1 from public.areas where owner_id = new.owner_id and id = new.id) then return new; end if;
  select count(*) into n from public.areas where owner_id = new.owner_id;
  if n >= lim then
    raise exception 'No grátis são % áreas. No Plus, quantas quiser.', lim using errcode = 'check_violation';
  end if;
  return new;
end $$;
create or replace trigger areas_trava_plus before insert on public.areas for each row execute function privado.trava_areas();

-- 9) o aviso do RevenueCat (função nivo-plus, com a service_role) grava a assinatura
create or replace function public.plus_da_loja(p_owner uuid, p_produto text, p_ate timestamptz, p_fundador boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users where id = p_owner) then return; end if;
  insert into privado.plus as x (owner_id, origem, produto, ate, fundador)
  values (p_owner, 'loja', left(coalesce(p_produto, ''), 100), p_ate, coalesce(p_fundador, false))
  on conflict (owner_id) do update set
    -- o Plus dado pelo admin sem fim não é trocado por uma assinatura que vence
    origem = case when x.origem = 'admin' and x.ate is null then x.origem else 'loja' end,
    produto = excluded.produto,
    ate = case when x.origem = 'admin' and x.ate is null then null else excluded.ate end,
    fundador = x.fundador or excluded.fundador,
    atualizado_em = now();
end $$;
revoke all on function public.plus_da_loja(uuid, text, timestamptz, boolean) from public, anon, authenticated;
grant execute on function public.plus_da_loja(uuid, text, timestamptz, boolean) to service_role;

-- 10) painel do admin
create or replace function public.admin_dar_plus(p_email text, p_dias integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare alvo uuid; ate_ timestamptz;
begin
  if not privado.e_admin(auth.uid()) then raise exception 'só admin' using errcode = '42501'; end if;
  select id into alvo from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if alvo is null then return jsonb_build_object('ok', false, 'erro', 'Não achei uma conta com este e-mail.'); end if;
  ate_ := case when p_dias is null then null else now() + make_interval(days => greatest(p_dias, 1)) end;
  insert into privado.plus as x (owner_id, origem, ate) values (alvo, 'admin', ate_)
  on conflict (owner_id) do update set origem = 'admin', ate = ate_, atualizado_em = now();
  return jsonb_build_object('ok', true, 'ate', ate_);
end $$;

create or replace function public.admin_tirar_plus(p_email text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare alvo uuid;
begin
  if not privado.e_admin(auth.uid()) then raise exception 'só admin' using errcode = '42501'; end if;
  select id into alvo from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if alvo is null then return jsonb_build_object('ok', false, 'erro', 'Não achei uma conta com este e-mail.'); end if;
  -- não apaga a linha (guarda quando virou Plus); só encerra agora
  update privado.plus set ate = now(), atualizado_em = now() where owner_id = alvo and origem <> 'loja';
  return jsonb_build_object('ok', true);
end $$;

-- tudo o que o painel mostra, numa chamada: Plus, uso e custo da IA (30 dias), quem mais usa e o funil (eventos)
create or replace function public.admin_painel()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not privado.e_admin(auth.uid()) then raise exception 'só admin' using errcode = '42501'; end if;
  with custo as (
    select c.dia, c.owner_id, c.modelo,
           (c.entrada * p.entrada + c.saida * p.saida + c.cache_lido * p.cache_lido + c.cache_escrito * p.cache_escrito) / 1e6 as usd
    from privado.custo_ia c left join privado.precos_ia p on p.modelo = c.modelo
    where c.dia >= (now() at time zone 'America/Sao_Paulo')::date - 29
  )
  select jsonb_build_object(
    'contas', (select count(*) from auth.users),
    'plus', (select coalesce(jsonb_agg(jsonb_build_object('email', u.email, 'origem', p.origem, 'ate', p.ate, 'fundador', p.fundador) order by p.atualizado_em desc), '[]')
             from privado.plus p join auth.users u on u.id = p.owner_id where p.ate is null or p.ate > now()),
    'plus_total', (select count(*) from privado.plus where ate is null or ate > now()),
    'por_origem', (select coalesce(jsonb_object_agg(origem, n), '{}') from (select origem, count(*) n from privado.plus where ate is null or ate > now() group by origem) o),
    'custo_30d', (select coalesce(round(sum(usd)::numeric, 4), 0) from custo),
    'custo_por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia', dia, 'usd', round(usd::numeric, 4)) order by dia), '[]')
                      from (select dia, sum(usd) usd from custo group by dia) d),
    'custo_por_modelo', (select coalesce(jsonb_object_agg(modelo, round(usd::numeric, 4)), '{}') from (select modelo, sum(usd) usd from custo group by modelo) m),
    'quem_mais_usa', (select coalesce(jsonb_agg(jsonb_build_object('email', u.email, 'usd', round(t.usd::numeric, 4), 'plus', privado.e_plus(t.owner_id)) order by t.usd desc), '[]')
                      from (select owner_id, sum(usd) usd from custo where owner_id is not null group by owner_id order by 2 desc limit 10) t
                      join auth.users u on u.id = t.owner_id),
    'uso_mes', (select jsonb_build_object('pessoas', count(*), 'conversas', coalesce(sum(conversas), 0), 'planos', coalesce(sum(planos), 0), 'refazer', coalesce(sum(refazer), 0))
                from privado.uso_mes where mes = privado.mes_sp()),
    'funil_7d', (select coalesce(jsonb_object_agg(nome, n), '{}') from (select nome, count(distinct owner_id) n from public.eventos where dia >= current_date - 6 group by nome) f),
    'funil_30d', (select coalesce(jsonb_object_agg(nome, n), '{}') from (select nome, count(distinct owner_id) n from public.eventos where dia >= current_date - 29 group by nome) f),
    'limites', (select to_jsonb(l) - 'id' from privado.plus_limites l where id)
  ) into r;
  return r;
end $$;

revoke all on function public.admin_dar_plus(text, integer), public.admin_tirar_plus(text), public.admin_painel() from public, anon;
grant execute on function public.admin_dar_plus(text, integer), public.admin_tirar_plus(text), public.admin_painel() to authenticated;

-- Admins entram à mão, sem e-mail no repositório (é público):
-- insert into privado.admins (owner_id) select id from auth.users where email = '<e-mail>' on conflict do nothing;
