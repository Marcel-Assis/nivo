-- Frente 05 (27/12/2026, Marcel): monitorar o que a IA do Nivo não conseguiu fazer, para saber o que vale criar.
-- Guarda só a categoria e um resumo genérico da função que faltou (a IA escreve sem nada da pessoa), nunca a mensagem.
-- O painel do admin mostra o que mais se repete (vezes e quantas pessoas) e também os avisos de "Avisar sobre esta resposta".
create table privado.faltas_ia (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  categoria text not null check (categoria in ('habito', 'tarefa', 'agenda', 'lista', 'projeto', 'anotacao', 'plano', 'dinheiro', 'saude', 'casa', 'aviso', 'conectar', 'outro')),
  resumo text not null check (char_length(resumo) between 1 and 60),
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  criado_em timestamptz not null default now()
);
create index faltas_ia_dia on privado.faltas_ia(dia);
alter table privado.faltas_ia enable row level security;

-- a função nivo-ia chama com o cliente da pessoa; no máximo 30 por pessoa por dia
create or replace function public.anotar_falta_ia(p_categoria text, p_resumo text)
returns void language plpgsql security definer set search_path = '' as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from privado.faltas_ia where owner_id = auth.uid() and dia = hoje) >= 30 then return; end if;
  insert into privado.faltas_ia (owner_id, categoria, resumo)
  values (auth.uid(), case when p_categoria in ('habito', 'tarefa', 'agenda', 'lista', 'projeto', 'anotacao', 'plano', 'dinheiro', 'saude', 'casa', 'aviso', 'conectar') then p_categoria else 'outro' end,
          left(lower(btrim(coalesce(p_resumo, ''))), 60));
exception when check_violation then return;
end $$;
revoke all on function public.anotar_falta_ia(text, text) from public, anon;
grant execute on function public.anotar_falta_ia(text, text) to authenticated;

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
    'limites', (select to_jsonb(l) - 'id' from privado.plus_limites l where id),
    -- frente 05: o que a IA não conseguiu fazer (30 dias), o mais pedido primeiro
    'faltas_30d', (select count(*) from privado.faltas_ia where dia >= (now() at time zone 'America/Sao_Paulo')::date - 29),
    'faltas', (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'resumo', resumo, 'vezes', vezes, 'pessoas', pessoas, 'ultima', ultima) order by pessoas desc, vezes desc), '[]')
               from (select categoria, resumo, count(*) vezes, count(distinct owner_id) pessoas, max(dia) ultima from privado.faltas_ia
                     where dia >= (now() at time zone 'America/Sao_Paulo')::date - 29 group by categoria, resumo
                     order by count(distinct owner_id) desc, count(*) desc limit 20) f),
    -- os avisos de "Avisar sobre esta resposta" (sem quem avisou), os mais novos primeiro
    'avisos_por_motivo', (select coalesce(jsonb_object_agg(motivo, n), '{}') from (select motivo, count(*) n from public.avisos_ia where criado_em >= now() - interval '30 days' group by motivo) a),
    'avisos', (select coalesce(jsonb_agg(jsonb_build_object('motivo', motivo, 'quando', criado_em, 'resposta', left(resposta, 280)) order by criado_em desc), '[]')
               from (select motivo, criado_em, resposta from public.avisos_ia order by criado_em desc limit 20) a)
  ) into r;
  return r;
end $$;
