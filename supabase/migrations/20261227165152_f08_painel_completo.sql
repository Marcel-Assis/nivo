-- Frente 08 (27/12/2026, thread "Completar painel do admin"): o painel do admin mais completo, numa chamada só.
-- Acrescenta contas novas, pessoas ativas (dia, semana, mês), o funil das contas novas, a volta (D1, D7, D30), onde e em que versão
-- usam, quanto cada coisa foi criada, o uso da IA por dia e a amostra, e a ligação com o Homya. Mantém tudo o que já devolvia,
-- inclusive as chaves da frente 05 (faltas, faltas_30d, avisos, avisos_por_motivo).
-- Só contagens, dias e tipos: nada do que a pessoa escreveu. E-mail só na lista do Plus e de quem mais usa, como antes.
-- O onboarding ainda não existe: os eventos que começarem com "onb_" aparecem sozinhos no funil das contas novas, na ordem do primeiro dia.
create or replace function public.admin_painel()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not privado.e_admin(auth.uid()) then raise exception 'só admin' using errcode = '42501'; end if;
  with custo as (
    select c.dia, c.owner_id, c.modelo,
           (c.entrada * p.entrada + c.saida * p.saida + c.cache_lido * p.cache_lido + c.cache_escrito * p.cache_escrito) / 1e6 as usd
    from privado.custo_ia c left join privado.precos_ia p on p.modelo = c.modelo
    where c.dia >= hoje - 29
  ),
  contas as (select id, (created_at at time zone 'America/Sao_Paulo')::date as dia from auth.users),
  ev as (select owner_id, nome, dia, versao, plataforma from public.eventos where dia >= hoje - 89),
  ativo as (select distinct owner_id, dia from ev)
  select jsonb_build_object(
    'hoje', hoje,
    'contas', (select count(*) from contas),
    'novos_7d', (select count(*) from contas where dia >= hoje - 6),
    'novos_30d', (select count(*) from contas where dia >= hoje - 29),
    'ativos', jsonb_build_object(
      'dia', (select count(distinct owner_id) from ativo where dia = hoje),
      'semana', (select count(distinct owner_id) from ativo where dia >= hoje - 6),
      'mes', (select count(distinct owner_id) from ativo where dia >= hoje - 29)),
    -- 30 dias, um por dia: contas novas, pessoas ativas, mensagens à IA e custo
    'por_dia', (select coalesce(jsonb_agg(jsonb_build_object(
                  'dia', d.dia,
                  'novos', (select count(*) from contas c where c.dia = d.dia),
                  'ativos', (select count(*) from ativo a where a.dia = d.dia),
                  'mensagens', (select coalesce(sum(mensagens), 0) from privado.uso_ia u where u.dia = d.dia),
                  'usd', (select coalesce(round(sum(usd)::numeric, 4), 0) from custo c where c.dia = d.dia)) order by d.dia), '[]')
                from (select generate_series(hoje - 29, hoje, interval '1 day')::date dia) d),
    -- funil das contas novas (30 dias): de quem entrou, quantos já fizeram cada coisa alguma vez
    'funil_novos', (select coalesce(jsonb_object_agg(nome, n), '{}') from (
                      select e.nome, count(distinct e.owner_id) n from public.eventos e join contas c on c.id = e.owner_id
                      where c.dia >= hoje - 29 group by e.nome) f),
    'onboarding', (select coalesce(jsonb_agg(nome order by primeiro, nome), '[]') from (
                     select nome, min(dia) primeiro from public.eventos where nome like 'onb\_%' group by nome) o),
    'funil_7d', (select coalesce(jsonb_object_agg(nome, n), '{}') from (select nome, count(distinct owner_id) n from ev where dia >= hoje - 6 group by nome) f),
    'funil_30d', (select coalesce(jsonb_object_agg(nome, n), '{}') from (select nome, count(distinct owner_id) n from ev where dia >= hoje - 29 group by nome) f),
    -- volta: das contas que já tiveram tempo, quantas usaram de novo no dia seguinte, na 2ª semana e no 2º mês (contas dos últimos 90 dias)
    'volta', (select jsonb_build_object(
                'd1', jsonb_build_object('base', count(*) filter (where c.dia <= hoje - 1),
                        'voltou', count(*) filter (where c.dia <= hoje - 1 and exists (select 1 from ativo a where a.owner_id = c.id and a.dia = c.dia + 1))),
                'd7', jsonb_build_object('base', count(*) filter (where c.dia <= hoje - 13),
                        'voltou', count(*) filter (where c.dia <= hoje - 13 and exists (select 1 from ativo a where a.owner_id = c.id and a.dia between c.dia + 7 and c.dia + 13))),
                'd30', jsonb_build_object('base', count(*) filter (where c.dia <= hoje - 34),
                        'voltou', count(*) filter (where c.dia <= hoje - 34 and exists (select 1 from ativo a where a.owner_id = c.id and a.dia between c.dia + 28 and c.dia + 34))))
              from contas c where c.dia >= hoje - 89),
    'plataformas', (select coalesce(jsonb_object_agg(p, n), '{}') from (
                      select coalesce(nullif(plataforma, ''), 'outro') p, count(distinct owner_id) n from ev where dia >= hoje - 6 group by 1) x),
    'versoes', (select coalesce(jsonb_agg(jsonb_build_object('versao', v, 'pessoas', n) order by n desc, v desc), '[]') from (
                  select coalesce(nullif(versao, ''), '?') v, count(distinct owner_id) n from ev where dia >= hoje - 6 group by 1 order by 2 desc limit 6) x),
    -- o que existe no app (contagem; nada do conteúdo)
    'criado', jsonb_build_object(
      'areas', (select count(*) from public.areas),
      'pessoas_com_area', (select count(distinct owner_id) from public.areas),
      'planos', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from public.planos group by status) x),
      'pessoas_com_plano', (select count(distinct owner_id) from public.planos),
      'itens', (select coalesce(jsonb_object_agg(tipo, n), '{}') from (select tipo, count(*) n from public.itens where not apagado group by tipo) x),
      'memorias', (select count(*) from public.memoria),
      'feitos_30d', (select count(*) from public.feitos where feito_em >= now() - interval '30 days'),
      'registros_30d', (select count(*) from public.registros where atualizado_em >= now() - interval '30 days')),
    'ia', jsonb_build_object(
      'so_plus', (select so_plus from privado.ia_config where id),
      'liberadas', (select count(*) from privado.ia_liberada),
      'amostra_pessoas', (select count(*) from privado.ia_amostra where propostas > 0),
      'amostra_acabou', (select count(*) from privado.ia_amostra a where a.propostas >= (select amostra_propostas from privado.ia_config where id)),
      'pessoas_30d', (select count(distinct owner_id) from privado.uso_ia where dia >= hoje - 29),
      'mensagens_30d', (select coalesce(sum(mensagens), 0) from privado.uso_ia where dia >= hoje - 29)),
    'homya', jsonb_build_object(
      'ligados', (select count(*) from privado.homya_ligacao),
      'trouxeram', (select count(distinct owner_id) from public.homya_trazido)),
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
    'limites', (select to_jsonb(l) - 'id' from privado.plus_limites l where id),
    -- frente 05: o que a IA não conseguiu fazer (30 dias), o mais pedido primeiro
    'faltas_30d', (select count(*) from privado.faltas_ia where dia >= hoje - 29),
    'faltas', (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'resumo', resumo, 'vezes', vezes, 'pessoas', pessoas, 'ultima', ultima) order by pessoas desc, vezes desc), '[]')
               from (select categoria, resumo, count(*) vezes, count(distinct owner_id) pessoas, max(dia) ultima from privado.faltas_ia
                     where dia >= hoje - 29 group by categoria, resumo
                     order by count(distinct owner_id) desc, count(*) desc limit 20) f),
    'faltas_por_categoria', (select coalesce(jsonb_object_agg(categoria, n), '{}') from (
                               select categoria, count(distinct owner_id) n from privado.faltas_ia where dia >= hoje - 29 group by categoria) x),
    -- os avisos de "Avisar sobre esta resposta" (sem quem avisou), os mais novos primeiro
    'avisos_por_motivo', (select coalesce(jsonb_object_agg(motivo, n), '{}') from (select motivo, count(*) n from public.avisos_ia where criado_em >= now() - interval '30 days' group by motivo) a),
    'avisos', (select coalesce(jsonb_agg(jsonb_build_object('motivo', motivo, 'quando', criado_em, 'resposta', left(resposta, 280)) order by criado_em desc), '[]')
               from (select motivo, criado_em, resposta from public.avisos_ia order by criado_em desc limit 20) a)
  ) into r;
  return r;
end $$;

revoke all on function public.admin_painel() from public, anon;
grant execute on function public.admin_painel() to authenticated;
