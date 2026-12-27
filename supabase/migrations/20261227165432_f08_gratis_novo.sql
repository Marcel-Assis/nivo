-- Limites novos do grátis (Marcel, 27/12/2026): "no onboarding pode liberar um uso da IA pra construir e cinco pra editar,
-- no grátis pode ter 3 usos por mês de criação e 3 de edição pra cada uso de criação"; depois, "1 plano por mes no gratis".
-- Substitui a amostra única (um plano e 2 ajustes).
--   onboarding: o primeiro plano montado pelo Nivo (1) traz 5 ajustes; não desconta do plano do mês
--   depois:     1 plano novo por mês; cada um traz 3 ajustes
-- Os ajustes ficam num saldo (privado.ia_gratis.ajustes_saldo): cada plano soma os seus e cada ajuste gasta 1. Assim os 3 ajustes
-- de um plano não somem na virada do mês, sem o app precisar dizer qual plano está sendo mudado.
-- Os números ficam em privado.plus_limites (mudar sem migração). O Plus não muda. Tudo contado no servidor (nivo-ia).
-- privado.ia_amostra e gastar_amostra_ia() ficam (sem uso), para não apagar nada.

alter table privado.plus_limites
  add column if not exists onboarding_planos integer not null default 1 check (onboarding_planos between 0 and 10),
  add column if not exists onboarding_ajustes integer not null default 5 check (onboarding_ajustes between 0 and 50),
  add column if not exists planos_gratis_mes integer not null default 1 check (planos_gratis_mes between 0 and 100),
  add column if not exists ajustes_por_plano integer not null default 3 check (ajustes_por_plano between 0 and 50);
-- as conversas do grátis (a guarda contra abuso; o que vale são os planos e os ajustes): 10 por mês não davam para o onboarding
-- e o plano do mês com os ajustes. 30 por mês, cerca de US$ 0,05 no Haiku.
update privado.plus_limites set conversas_amostra = 30 where id and conversas_amostra = 10;

create table if not exists privado.ia_gratis (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  onboarding_planos integer not null default 0,  -- planos do onboarding já montados
  ajustes_saldo integer not null default 0,      -- ajustes que ainda cabem (somam com cada plano, gastam 1 por ajuste)
  ajustes_usados integer not null default 0,     -- só para o painel
  atualizado_em timestamptz not null default now()
);
alter table privado.ia_gratis enable row level security;

-- o grátis com a trava ligada (quem não é Plus nem conta liberada); com so_plus desligada, todo mundo segue livre
create or replace function privado.no_gratis(p uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select so_plus from privado.ia_config where id), false)
     and not privado.e_plus(p)
     and not exists (select 1 from privado.ia_liberada where owner_id = p);
$$;

-- o que cabe no grátis agora: planos (do onboarding e do mês) e ajustes
create or replace function privado.gratis_agora(p uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l privado.plus_limites; g privado.ia_gratis; usados_mes integer;
begin
  select * into l from privado.plus_limites where id;
  select * into g from privado.ia_gratis where owner_id = p;
  select planos into usados_mes from privado.uso_mes where owner_id = p and mes = privado.mes_sp();
  return jsonb_build_object(
    'onboarding', greatest(l.onboarding_planos - coalesce(g.onboarding_planos, 0), 0) > 0,
    'onboarding_ajustes', l.onboarding_ajustes,
    'planos_mes', jsonb_build_object('usadas', coalesce(usados_mes, 0), 'limite', l.planos_gratis_mes),
    'planos_restam', greatest(l.onboarding_planos - coalesce(g.onboarding_planos, 0), 0) + greatest(l.planos_gratis_mes - coalesce(usados_mes, 0), 0),
    'ajustes_restam', coalesce(g.ajustes_saldo, 0),
    'ajustes_por_plano', l.ajustes_por_plano
  );
end $$;

-- acesso_ia(): no grátis, 'amostra' enquanto cabe um plano ou um ajuste; 'restam' = planos que ainda cabem, 'ajustes' = ajustes
create or replace function public.acesso_ia()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := auth.uid(); plus boolean; g jsonb;
begin
  if eu is null then return jsonb_build_object('nivel', 'fechado', 'restam', 0, 'plus', false); end if;
  plus := privado.e_plus(eu);
  if not privado.no_gratis(eu) then
    return jsonb_build_object('nivel', 'livre', 'restam', null, 'plus', plus);
  end if;
  g := privado.gratis_agora(eu);
  if (g->>'planos_restam')::int > 0 or (g->>'ajustes_restam')::int > 0 then
    return jsonb_build_object('nivel', 'amostra', 'restam', (g->>'planos_restam')::int, 'ajustes', (g->>'ajustes_restam')::int,
                              'onboarding', (g->>'onboarding')::boolean, 'plus', false);
  end if;
  return jsonb_build_object('nivel', 'fechado', 'restam', 0, 'ajustes', 0, 'onboarding', false, 'plus', false);
end $$;
revoke all on function public.acesso_ia() from public, anon;
grant execute on function public.acesso_ia() to authenticated;

-- usar_ia_mes(): conversa e o Plus como antes; no grátis, plano e refazer seguem o onboarding, os 3 do mês e o saldo de ajustes.
-- Responde também 'de' (onboarding | mes | ajuste) e 'ajustes' (o saldo depois), para o app mostrar quanto falta.
create or replace function public.usar_ia_mes(p_tipo text, p_gastar boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare eu uuid := auth.uid(); l privado.plus_limites; u privado.uso_mes; g privado.ia_gratis; lim integer; usadas integer;
        m date := privado.mes_sp();
begin
  if eu is null or p_tipo not in ('conversa', 'plano', 'refazer') then
    return jsonb_build_object('cabe', false, 'usadas', 0, 'limite', 0);
  end if;
  select * into l from privado.plus_limites where id;
  select * into u from privado.uso_mes where owner_id = eu and mes = m;

  -- grátis: planos e ajustes
  if p_tipo <> 'conversa' and privado.no_gratis(eu) then
    select * into g from privado.ia_gratis where owner_id = eu;
    if p_tipo = 'plano' then
      if coalesce(g.onboarding_planos, 0) < l.onboarding_planos then
        if p_gastar then
          insert into privado.ia_gratis as x (owner_id, onboarding_planos, ajustes_saldo) values (eu, 1, l.onboarding_ajustes)
          on conflict (owner_id) do update set onboarding_planos = x.onboarding_planos + 1,
            ajustes_saldo = x.ajustes_saldo + l.onboarding_ajustes, atualizado_em = now();
        end if;
        return jsonb_build_object('cabe', true, 'usadas', coalesce(g.onboarding_planos, 0) + p_gastar::int, 'limite', l.onboarding_planos,
                                  'de', 'onboarding', 'ajustes', coalesce(g.ajustes_saldo, 0) + case when p_gastar then l.onboarding_ajustes else 0 end);
      end if;
      usadas := coalesce(u.planos, 0);
      if usadas >= l.planos_gratis_mes then
        return jsonb_build_object('cabe', false, 'usadas', usadas, 'limite', l.planos_gratis_mes, 'de', 'mes', 'ajustes', coalesce(g.ajustes_saldo, 0));
      end if;
      if p_gastar then
        insert into privado.uso_mes as x (owner_id, mes, planos) values (eu, m, 1)
        on conflict (owner_id, mes) do update set planos = x.planos + 1, atualizado_em = now();
        insert into privado.ia_gratis as x (owner_id, ajustes_saldo) values (eu, l.ajustes_por_plano)
        on conflict (owner_id) do update set ajustes_saldo = x.ajustes_saldo + l.ajustes_por_plano, atualizado_em = now();
      end if;
      return jsonb_build_object('cabe', true, 'usadas', usadas + p_gastar::int, 'limite', l.planos_gratis_mes, 'de', 'mes',
                                'ajustes', coalesce(g.ajustes_saldo, 0) + case when p_gastar then l.ajustes_por_plano else 0 end);
    end if;
    -- refazer: gasta 1 do saldo
    if coalesce(g.ajustes_saldo, 0) <= 0 then
      return jsonb_build_object('cabe', false, 'usadas', coalesce(g.ajustes_usados, 0), 'limite', coalesce(g.ajustes_usados, 0), 'de', 'ajuste', 'ajustes', 0);
    end if;
    if p_gastar then
      update privado.ia_gratis set ajustes_saldo = ajustes_saldo - 1, ajustes_usados = ajustes_usados + 1, atualizado_em = now() where owner_id = eu;
      insert into privado.uso_mes as x (owner_id, mes, refazer) values (eu, m, 1)
      on conflict (owner_id, mes) do update set refazer = x.refazer + 1, atualizado_em = now();
    end if;
    return jsonb_build_object('cabe', true, 'usadas', coalesce(g.ajustes_usados, 0) + p_gastar::int, 'limite', null, 'de', 'ajuste',
                              'ajustes', g.ajustes_saldo - p_gastar::int);
  end if;

  -- conversa (todos) e o Plus (como a frente 08 deixou)
  usadas := coalesce(case p_tipo when 'conversa' then u.conversas when 'plano' then u.planos else u.refazer end, 0);
  if p_tipo = 'conversa' then
    lim := privado.limite_conversas(eu);
  elsif exists (select 1 from privado.ia_liberada where owner_id = eu) then
    lim := null;
  elsif privado.e_plus(eu) then
    lim := case p_tipo when 'plano' then l.planos_mes else l.refazer_mes end;
  else
    lim := null; -- trava desligada: segue livre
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

-- meu_plano(): o mesmo de antes, mais 'gratis' (o que cabe agora e os números) e os números novos em 'no_gratis'.
-- 'amostra' continua para o app antigo: total 1 e restam 1 enquanto o plano do onboarding não saiu.
create or replace function public.meu_plano()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := auth.uid(); l privado.plus_limites; p privado.plus; u privado.uso_mes; plus boolean; liberada boolean; fund integer;
        g jsonb;
begin
  select * into l from privado.plus_limites where id;
  select count(*) into fund from privado.plus where fundador;
  if eu is null then
    return jsonb_build_object('plus', false, 'areas_max', l.areas_gratis, 'fundador_restam', greatest(l.fundadores - fund, 0),
      'no_gratis', jsonb_build_object('onboarding_planos', l.onboarding_planos, 'onboarding_ajustes', l.onboarding_ajustes,
                                      'planos_mes', l.planos_gratis_mes, 'ajustes_por_plano', l.ajustes_por_plano, 'conversas_mes', l.conversas_amostra));
  end if;
  plus := privado.e_plus(eu);
  liberada := exists (select 1 from privado.ia_liberada where owner_id = eu);
  select * into p from privado.plus where owner_id = eu;
  select * into u from privado.uso_mes where owner_id = eu and mes = privado.mes_sp();
  g := privado.gratis_agora(eu);
  return jsonb_build_object(
    'plus', plus,
    'origem', case when plus then p.origem end,
    'ate', case when plus then p.ate end,
    'fundador', coalesce(plus and p.fundador, false),
    'areas_max', case when plus or liberada then null else l.areas_gratis end,
    'conversas', jsonb_build_object('usadas', coalesce(u.conversas, 0), 'limite', privado.limite_conversas(eu)),
    'planos', jsonb_build_object('usadas', coalesce(u.planos, 0), 'limite', case when liberada then null when plus then l.planos_mes else l.planos_gratis_mes end),
    'refazer', jsonb_build_object('usadas', coalesce(u.refazer, 0), 'limite', case when liberada then null when plus then l.refazer_mes end),
    'no_plus', jsonb_build_object('conversas_primeiro_mes', l.conversas_primeiro_mes, 'conversas_mes', l.conversas_mes,
                                  'planos_mes', l.planos_mes, 'refazer_mes', l.refazer_mes),
    'no_gratis', jsonb_build_object('onboarding_planos', l.onboarding_planos, 'onboarding_ajustes', l.onboarding_ajustes,
                                    'planos_mes', l.planos_gratis_mes, 'ajustes_por_plano', l.ajustes_por_plano, 'conversas_mes', l.conversas_amostra),
    'gratis', case when plus or liberada then null else g end,
    'fundador_restam', greatest(l.fundadores - fund, 0),
    'amostra', jsonb_build_object('total', 1, 'restam', case when (g->>'onboarding')::boolean then 1 else 0 end),
    'admin', privado.e_admin(eu)
  );
end $$;
revoke all on function public.meu_plano() from public;
grant execute on function public.meu_plano() to anon, authenticated;
