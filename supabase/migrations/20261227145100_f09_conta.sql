-- Frente 09 (conta H): aceite de dados de saúde, "Baixar o que é meu" e "Excluir conta".
-- 1) aceites: quando a pessoa aceitou guardar dados de saúde (LGPD art. 11). Uma linha por pessoa; só ela lê e grava.
create table if not exists public.aceites (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  saude_em timestamptz,
  atualizado_em timestamptz not null default now()
);
alter table public.aceites enable row level security;
create policy aceites_dono on public.aceites for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
grant select, insert, update, delete on public.aceites to authenticated;

-- 2) tudo o que o banco guarda de uma pessoa, de todas as tabelas com owner_id (públicas e privadas): tabela nova entra sozinha.
--    Só a função nivo-conta (chave de serviço) chama; a pessoa nunca chama direto.
create or replace function public.conta_baixar(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t record; linhas jsonb; saida jsonb := '{}'::jsonb;
begin
  for t in select c.table_schema s, c.table_name n from information_schema.columns c
           join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
           where c.column_name = 'owner_id' and c.table_schema in ('public', 'privado') order by 1, 2 loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from %I.%I x where owner_id = $1', t.s, t.n) into linhas using p_id;
    if jsonb_array_length(linhas) > 0 then
      saida := saida || jsonb_build_object(case when t.s = 'public' then t.n else t.s || '.' || t.n end, linhas);
    end if;
  end loop;
  return saida;
end $$;

create or replace function public.conta_apagar_dados(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  for t in select c.table_schema s, c.table_name n from information_schema.columns c
           join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
           where c.column_name = 'owner_id' and c.table_schema in ('public', 'privado') loop
    execute format('delete from %I.%I where owner_id = $1', t.s, t.n) using p_id;
  end loop;
end $$;

revoke all on function public.conta_baixar(uuid) from public, anon, authenticated;
revoke all on function public.conta_apagar_dados(uuid) from public, anon, authenticated;
grant execute on function public.conta_baixar(uuid) to service_role;
grant execute on function public.conta_apagar_dados(uuid) to service_role;
