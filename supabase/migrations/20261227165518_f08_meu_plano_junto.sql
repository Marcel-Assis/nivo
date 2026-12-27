-- meu_plano() com as duas mudanças de 27/12/2026 juntas: o vitalício (20261227165354_f08_vitalicio) e o grátis novo
-- (20261227165432_f08_gratis_novo), que foram aplicadas quase juntas e a segunda tinha tirado os campos do vitalício.
create or replace function public.meu_plano()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := auth.uid(); l privado.plus_limites; p privado.plus; u privado.uso_mes; plus boolean; liberada boolean; vit integer;
        g jsonb; ng jsonb;
begin
  select * into l from privado.plus_limites where id;
  select count(*) into vit from privado.plus where vitalicio;
  ng := jsonb_build_object('onboarding_planos', l.onboarding_planos, 'onboarding_ajustes', l.onboarding_ajustes,
                           'planos_mes', l.planos_gratis_mes, 'ajustes_por_plano', l.ajustes_por_plano, 'conversas_mes', l.conversas_amostra);
  if eu is null then
    return jsonb_build_object('plus', false, 'areas_max', l.areas_gratis, 'fundador_restam', 0,
                              'vitalicio_restam', greatest(l.vitalicios - vit, 0), 'no_gratis', ng);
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
    'vitalicio', coalesce(plus and p.vitalicio, false),
    'areas_max', case when plus or liberada then null else l.areas_gratis end,
    'conversas', jsonb_build_object('usadas', coalesce(u.conversas, 0), 'limite', privado.limite_conversas(eu)),
    'planos', jsonb_build_object('usadas', coalesce(u.planos, 0), 'limite', case when liberada then null when plus then l.planos_mes else l.planos_gratis_mes end),
    'refazer', jsonb_build_object('usadas', coalesce(u.refazer, 0), 'limite', case when liberada then null when plus then l.refazer_mes end),
    'no_plus', jsonb_build_object('conversas_primeiro_mes', l.conversas_primeiro_mes, 'conversas_mes', l.conversas_mes,
                                  'planos_mes', l.planos_mes, 'refazer_mes', l.refazer_mes),
    'no_gratis', ng,
    'gratis', case when plus or liberada then null else g end,
    'fundador_restam', 0,
    'vitalicio_restam', greatest(l.vitalicios - vit, 0),
    -- para o app antigo: total 1 e restam 1 enquanto o plano do onboarding não saiu
    'amostra', jsonb_build_object('total', 1, 'restam', case when (g->>'onboarding')::boolean then 1 else 0 end),
    'admin', privado.e_admin(eu)
  );
end $$;
revoke all on function public.meu_plano() from public;
grant execute on function public.meu_plano() to anon, authenticated;
