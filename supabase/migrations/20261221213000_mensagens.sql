-- Contato da empresa com o candidato por mensagem, dentro do Nivo (Marcel, 20/12/2026: "fluxo empresa -> candidato").
-- Regras:
-- - Só empresa VERIFICADA começa uma conversa, e só com quem se candidatou a uma vaga dela ou marcou "Aceito ser encontrado".
-- - O e-mail e o telefone do candidato nunca aparecem: ele só passa um contato se quiser, escrevendo na conversa.
-- - O candidato pode bloquear a empresa; aí ela não manda mais nada naquela conversa.
-- - Contra spam: cada empresa começa no máximo 30 conversas por dia.

create table public.conversas (
  id uuid primary key default gen_random_uuid(),
  empresa uuid not null references public.empresas (id) on delete cascade,
  candidato uuid not null references auth.users (id) on delete cascade,
  vaga uuid references public.vagas (id) on delete set null, -- a vaga que motivou o contato, se houver
  bloqueada boolean not null default false, -- o candidato bloqueou a empresa
  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now(),
  unique (empresa, candidato)
);
create index conversas_candidato_idx on public.conversas (candidato);

create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  conversa uuid not null references public.conversas (id) on delete cascade,
  autor uuid not null default auth.uid() references auth.users (id) on delete cascade,
  da_empresa boolean not null,
  texto text not null check (char_length(btrim(texto)) between 1 and 2000),
  criada_em timestamptz not null default now(),
  lida_em timestamptz
);
create index mensagens_conversa_idx on public.mensagens (conversa, criada_em);

alter table public.conversas enable row level security;
alter table public.mensagens enable row level security;

-- ajudantes (fora da API, como os outros)
create function privado.pode_chamar(e uuid, u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.sou_membro(e)
     and exists (select 1 from public.empresas x where x.id = e and x.verificada)
     and (
       exists (select 1 from public.candidaturas c join public.vagas v on v.id::text = c.vaga_id
               where c.usuario = u and v.empresa = e)
       or exists (select 1 from public.perfis p where p.id = u and p.aceita_ser_encontrado)
     );
$$;
create function privado.na_conversa(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversas x where x.id = c and (x.candidato = (select auth.uid()) or privado.sou_membro(x.empresa)));
$$;
revoke execute on function privado.pode_chamar(uuid, uuid), privado.na_conversa(uuid) from public, anon;
grant execute on function privado.pode_chamar(uuid, uuid), privado.na_conversa(uuid) to authenticated;

-- conversas
create policy "conversas: participantes leem" on public.conversas for select to authenticated
  using (candidato = (select auth.uid()) or privado.sou_membro(empresa));
create policy "conversas: empresa começa" on public.conversas for insert to authenticated
  with check (privado.pode_chamar(empresa, candidato) and not bloqueada);
-- só o candidato muda a conversa, e só a coluna bloqueada (grant abaixo)
create policy "conversas: candidato bloqueia" on public.conversas for update to authenticated
  using (candidato = (select auth.uid())) with check (candidato = (select auth.uid()));
revoke update on public.conversas from authenticated, anon;
grant update (bloqueada) on public.conversas to authenticated;

create function public.limitar_conversas() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.conversas c where c.empresa = new.empresa and c.criada_em > now() - interval '1 day') >= 30 then
    raise exception 'limite de conversas por dia';
  end if;
  return new;
end $$;
create trigger ao_criar_conversa before insert on public.conversas for each row execute function public.limitar_conversas();

-- mensagens
create policy "mensagens: participantes leem" on public.mensagens for select to authenticated
  using (privado.na_conversa(conversa));
create policy "mensagens: participante escreve" on public.mensagens for insert to authenticated
  with check (
    autor = (select auth.uid()) and lida_em is null and exists (
      select 1 from public.conversas c where c.id = conversa and (
        (da_empresa and privado.sou_membro(c.empresa) and not c.bloqueada)
        or (not da_empresa and c.candidato = (select auth.uid()))
      )
    )
  );
-- marcar como lida: só quem recebeu, e só a coluna lida_em
create policy "mensagens: quem recebeu marca lida" on public.mensagens for update to authenticated
  using (privado.na_conversa(conversa) and autor <> (select auth.uid()))
  with check (privado.na_conversa(conversa) and autor <> (select auth.uid()));
revoke update on public.mensagens from authenticated, anon;
grant update (lida_em) on public.mensagens to authenticated;

create function public.ao_mandar_mensagem() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.conversas set atualizada_em = now() where id = new.conversa;
  return new;
end $$;
create trigger ao_mandar_mensagem after insert on public.mensagens for each row execute function public.ao_mandar_mensagem();
revoke execute on function public.limitar_conversas(), public.ao_mandar_mensagem() from public, anon, authenticated;

-- a empresa continua vendo o nome de quem já conversa com ela (mesmo se a pessoa desmarcar "Aceito ser encontrado")
create policy "perfis: empresa com conversa lê" on public.perfis for select to authenticated
  using (exists (select 1 from public.conversas c where c.candidato = perfis.id and privado.sou_membro(c.empresa)));
