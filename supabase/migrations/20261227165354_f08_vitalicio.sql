-- Plus vitalício (Marcel, 27/12/2026): R$ 399,90 uma vez, só as 200 primeiras vagas, no lugar da oferta de fundador.
-- Os limites do mês do Plus valem igual para ele (conversas, planos novos, refazer). É uma compra única na loja
-- (produto sem fim, ligado ao direito "plus" no RevenueCat): ate fica null e nunca é trocado por uma assinatura que vence.
-- A coluna fundador e o número fundadores ficam (sem drop), parados: ninguém mais compra o fundador.
alter table privado.plus add column if not exists vitalicio boolean not null default false;
alter table privado.plus_limites add column if not exists vitalicios integer not null default 200 check (vitalicios between 0 and 100000);

create or replace function public.meu_plano()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := auth.uid(); l privado.plus_limites; p privado.plus; u privado.uso_mes; plus boolean; liberada boolean; fund integer;
        vit integer; c privado.ia_config; am integer;
begin
  select * into l from privado.plus_limites where id;
  select * into c from privado.ia_config where id;
  select count(*) into fund from privado.plus where fundador;
  select count(*) into vit from privado.plus where vitalicio;
  if eu is null then
    return jsonb_build_object('plus', false, 'areas_max', l.areas_gratis, 'fundador_restam', 0,
                              'vitalicio_restam', greatest(l.vitalicios - vit, 0));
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
    'vitalicio', coalesce(plus and p.vitalicio, false),
    'areas_max', case when plus or liberada then null else l.areas_gratis end,
    'conversas', jsonb_build_object('usadas', coalesce(u.conversas, 0), 'limite', privado.limite_conversas(eu)),
    'planos', jsonb_build_object('usadas', coalesce(u.planos, 0), 'limite', case when liberada then null when plus then l.planos_mes end),
    'refazer', jsonb_build_object('usadas', coalesce(u.refazer, 0), 'limite', case when liberada then null when plus then l.refazer_mes end),
    'no_plus', jsonb_build_object('conversas_primeiro_mes', l.conversas_primeiro_mes, 'conversas_mes', l.conversas_mes,
                                  'planos_mes', l.planos_mes, 'refazer_mes', l.refazer_mes),
    -- o fundador saiu (o app antigo esconde a opção com 0); as vagas do vitalício
    'fundador_restam', 0,
    'vitalicio_restam', greatest(l.vitalicios - vit, 0),
    'amostra', jsonb_build_object('total', c.amostra_propostas, 'restam', greatest(c.amostra_propostas - coalesce(am, 0), 0)),
    'admin', privado.e_admin(eu)
  );
end $$;
revoke all on function public.meu_plano() from public;
grant execute on function public.meu_plano() to anon, authenticated;

-- o aviso do RevenueCat: o produto vitalício (nome com "vitalicio" ou "lifetime") grava sem fim e marca vitalicio;
-- depois disso, nenhum aviso de assinatura (renovar, expirar) muda o fim nem tira o Plus.
create or replace function public.plus_da_loja(p_owner uuid, p_produto text, p_ate timestamptz, p_fundador boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare vit boolean := coalesce(p_produto, '') ~* '(vitalic|lifetime)';
begin
  if not exists (select 1 from auth.users where id = p_owner) then return; end if;
  insert into privado.plus as x (owner_id, origem, produto, ate, fundador, vitalicio)
  values (p_owner, 'loja', left(coalesce(p_produto, ''), 100), case when vit then null else p_ate end, coalesce(p_fundador, false), vit)
  on conflict (owner_id) do update set
    -- o Plus sem fim (dado pelo admin ou vitalício) não é trocado por uma assinatura que vence
    origem = case when x.origem = 'admin' and x.ate is null then x.origem else 'loja' end,
    produto = case when x.vitalicio and not vit then x.produto else excluded.produto end,
    ate = case when x.vitalicio or vit or (x.origem = 'admin' and x.ate is null) then null else excluded.ate end,
    fundador = x.fundador or excluded.fundador,
    vitalicio = x.vitalicio or vit,
    atualizado_em = now();
end $$;
revoke all on function public.plus_da_loja(uuid, text, timestamptz, boolean) from public, anon, authenticated;
grant execute on function public.plus_da_loja(uuid, text, timestamptz, boolean) to service_role;
