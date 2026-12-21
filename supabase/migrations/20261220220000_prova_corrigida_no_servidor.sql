-- A prova passa a ser sorteada e corrigida no servidor: a nota que a empresa vê não pode ser inventada no navegador.
-- O banco de questões com as respostas fica no esquema privado (fora da API). Limites no servidor: até 3 provas
-- começadas por competência em 24 h e 10 minutos entre uma e outra; 30 minutos para entregar.
-- Sem login, o site continua com a prova local (src/dados/exemplos.ts), que só vale no aparelho.

create table privado.questoes (
  id text primary key,
  competencia text not null,
  enunciado text not null,
  opcoes text[] not null check (cardinality(opcoes) between 2 and 6),
  certa int not null check (certa >= 0)
);
create index questoes_competencia_idx on privado.questoes (competencia);

create table privado.provas_abertas (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null references auth.users (id) on delete cascade,
  competencia text not null,
  questoes text[] not null,
  aberta_em timestamptz not null default now(),
  entregue_em timestamptz
);
create index provas_abertas_usuario_idx on privado.provas_abertas (usuario, competencia, aberta_em);
revoke all on privado.questoes, privado.provas_abertas from public, anon, authenticated;

-- a prova gravada agora só entra pela correção do servidor
drop policy "provas: dono grava" on public.provas;

create function public.sortear_prova(p_competencia text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  n_dia int;
  ultima timestamptz;
  ids text[];
  nova uuid;
begin
  if eu is null then raise exception 'entre na conta para fazer a prova valendo'; end if;
  select count(*), max(aberta_em) into n_dia, ultima from privado.provas_abertas
    where usuario = eu and competencia = p_competencia and aberta_em > now() - interval '24 hours';
  if n_dia >= 3 then raise exception 'limite: % tentativas em 24 horas', n_dia; end if;
  if ultima > now() - interval '10 minutes' then raise exception 'espera: próxima tentativa às %', to_char((ultima + interval '10 minutes') at time zone 'America/Sao_Paulo', 'HH24:MI'); end if;
  select array_agg(id) into ids from (select id from privado.questoes where competencia = p_competencia order by random() limit 5) s;
  if ids is null or cardinality(ids) < 5 then raise exception 'prova não encontrada'; end if;
  insert into privado.provas_abertas (usuario, competencia, questoes) values (eu, p_competencia, ids) returning id into nova;
  return jsonb_build_object('id', nova, 'questoes', (
    select jsonb_agg(jsonb_build_object('id', q.id, 'enunciado', q.enunciado, 'opcoes', to_jsonb(q.opcoes)) order by array_position(ids, q.id))
    from privado.questoes q where q.id = any (ids)));
end $$;

-- p_respostas: { "id_da_questao": índice da opção escolhida (na ordem original) }
create function public.entregar_prova(p_prova uuid, p_respostas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  eu uuid := auth.uid();
  p privado.provas_abertas;
  certos int;
  total int;
  passou boolean;
begin
  select * into p from privado.provas_abertas where id = p_prova and usuario = eu for update;
  if not found then raise exception 'prova não encontrada'; end if;
  if p.entregue_em is not null then raise exception 'prova já entregue'; end if;
  if p.aberta_em < now() - interval '30 minutes' then raise exception 'tempo esgotado'; end if;
  total := cardinality(p.questoes);
  select count(*) into certos from privado.questoes q
    where q.id = any (p.questoes) and (p_respostas ->> q.id) ~ '^[0-9]+$' and (p_respostas ->> q.id)::int = q.certa;
  passou := certos::numeric / total >= 0.7;
  update privado.provas_abertas set entregue_em = now() where id = p.id;
  insert into public.provas (usuario, competencia, acertos, total, aprovado) values (eu, p.competencia, certos, total, passou);
  return jsonb_build_object('acertos', certos, 'total', total, 'aprovado', passou, 'feita_em', now());
end $$;

revoke execute on function public.sortear_prova(text), public.entregar_prova(uuid, jsonb) from public, anon;
grant execute on function public.sortear_prova(text), public.entregar_prova(uuid, jsonb) to authenticated;
-- O banco de questões valendo NÃO fica no repositório (que é público): ele é carregado direto no Supabase,
-- em privado.questoes, fora daqui. As questões de src/dados/exemplos.ts são só de treino e não valem no servidor.
