-- Área da empresa: cadastro com CNPJ, vagas do Nivo (a empresa escolhe as competências ligadas aos cursos gratuitos)
-- e acesso aos candidatos. Decisões do Marcel (20/12/2026): a empresa vê o perfil completo só de quem se candidatou às
-- vagas dela; a busca de candidatos (empresa -> candidato) só mostra quem marcou aceita_ser_encontrado.
-- Vaga só fica pública com a empresa verificada (CNPJ e endereço conferidos pela equipe do Nivo).

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 160),
  cnpj text not null unique check (cnpj ~ '^[0-9]{14}$'),
  endereco text not null check (char_length(endereco) between 5 and 300),
  cidade text not null check (char_length(cidade) between 2 and 120),
  verificada boolean not null default false, -- só a equipe do Nivo muda (gatilho travar_verificacao)
  criada_por uuid not null default auth.uid() references auth.users (id) on delete cascade,
  criada_em timestamptz not null default now()
);

create table public.membros_empresa (
  empresa uuid not null references public.empresas (id) on delete cascade,
  usuario uuid not null references auth.users (id) on delete cascade,
  primary key (empresa, usuario)
);
create index membros_usuario_idx on public.membros_empresa (usuario);

create table public.vagas (
  id uuid primary key default gen_random_uuid(),
  empresa uuid not null references public.empresas (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 160),
  descricao text not null check (char_length(descricao) between 20 and 5000),
  endereco text not null,
  bairro text,
  cidade text not null,
  modelo text not null check (modelo in ('presencial', 'hibrido', 'remoto')),
  contrato text not null check (contrato in ('CLT', 'PJ', 'Estágio', 'Temporário', 'Aprendiz')),
  salario_min int not null check (salario_min > 0),
  salario_max int not null check (salario_max >= salario_min),
  exige text[] not null check (cardinality(exige) between 1 and 8), -- competências (ids de src/dados/exemplos.ts)
  aberta boolean not null default true,
  criada_em timestamptz not null default now()
);
create index vagas_empresa_idx on public.vagas (empresa);

-- ajudantes (security definer para as regras não se chamarem em círculo)
create function public.sou_membro(e uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros_empresa m where m.empresa = e and m.usuario = (select auth.uid()));
$$;
create function public.minhas_empresas() returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.empresa from public.membros_empresa m where m.usuario = (select auth.uid());
$$;
-- candidato que se candidatou a alguma vaga de uma empresa minha
create function public.candidato_meu(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.candidaturas c
    join public.vagas v on v.id::text = c.vaga_id
    join public.membros_empresa m on m.empresa = v.empresa and m.usuario = (select auth.uid())
    where c.usuario = u
  );
$$;
-- usuário que é membro de alguma empresa verificada (pode buscar quem aceita ser encontrado)
create function public.sou_empresa_verificada() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros_empresa m join public.empresas e on e.id = m.empresa
                 where m.usuario = (select auth.uid()) and e.verificada);
$$;
revoke execute on function public.sou_membro(uuid), public.minhas_empresas(), public.candidato_meu(uuid), public.sou_empresa_verificada() from public, anon;
grant execute on function public.sou_membro(uuid), public.minhas_empresas(), public.candidato_meu(uuid), public.sou_empresa_verificada() to authenticated;
grant execute on function public.sou_membro(uuid) to anon; -- usada nas regras públicas de empresas e vagas (para anon dá sempre falso)

-- quem cadastra a empresa vira membro
create function public.ao_criar_empresa() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.membros_empresa (empresa, usuario) values (new.id, new.criada_por);
  return new;
end $$;
revoke execute on function public.ao_criar_empresa() from public, anon, authenticated;
create trigger empresa_membro after insert on public.empresas for each row execute function public.ao_criar_empresa();

alter table public.empresas enable row level security;
alter table public.membros_empresa enable row level security;
alter table public.vagas enable row level security;

create policy "empresas: verificadas são públicas" on public.empresas for select using (verificada or public.sou_membro(id));
create policy "empresas: qualquer conta cadastra" on public.empresas for insert to authenticated
  with check (criada_por = (select auth.uid()) and verificada = false);
create policy "empresas: membro edita" on public.empresas for update to authenticated
  using (public.sou_membro(id)) with check (public.sou_membro(id));

-- só a equipe do Nivo (painel/serviço) verifica a empresa; o CNPJ não muda depois de verificada
create function public.travar_verificacao() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.verificada is distinct from old.verificada then raise exception 'Só a equipe do Nivo verifica a empresa'; end if;
    if old.verificada and new.cnpj is distinct from old.cnpj then raise exception 'O CNPJ de empresa verificada não muda'; end if;
  end if;
  return new;
end $$;
create trigger empresas_verificacao before update on public.empresas for each row execute function public.travar_verificacao();

create policy "membros: vê os da própria empresa" on public.membros_empresa for select to authenticated using (public.sou_membro(empresa));

create policy "vagas: abertas de empresa verificada são públicas" on public.vagas for select
  using ((aberta and exists (select 1 from public.empresas e where e.id = empresa and e.verificada)) or public.sou_membro(empresa));
create policy "vagas: membro cria" on public.vagas for insert to authenticated with check (public.sou_membro(empresa));
create policy "vagas: membro edita" on public.vagas for update to authenticated using (public.sou_membro(empresa)) with check (public.sou_membro(empresa));
create policy "vagas: membro apaga" on public.vagas for delete to authenticated using (public.sou_membro(empresa));

-- a empresa lê candidaturas das próprias vagas e o perfil completo de quem se candidatou
create policy "candidaturas: empresa da vaga lê" on public.candidaturas for select to authenticated
  using (exists (select 1 from public.vagas v where v.id::text = vaga_id and public.sou_membro(v.empresa)));
create policy "perfil: empresa lê candidato dela" on public.perfis for select to authenticated using (public.candidato_meu(id));
create policy "perfil: empresa verificada busca quem aceitou" on public.perfis for select to authenticated
  using (aceita_ser_encontrado and public.sou_empresa_verificada());
create policy "provas: empresa lê candidato dela" on public.provas for select to authenticated
  using (public.candidato_meu(usuario) or (public.sou_empresa_verificada() and exists (select 1 from public.perfis p where p.id = usuario and p.aceita_ser_encontrado)));
create policy "cursos: empresa lê candidato dela" on public.cursos_feitos for select to authenticated
  using (public.candidato_meu(usuario) or (public.sou_empresa_verificada() and exists (select 1 from public.perfis p where p.id = usuario and p.aceita_ser_encontrado)));
create policy "certificados: empresa lê candidato dela" on public.certificados for select to authenticated using (public.candidato_meu(usuario));
create policy "documentos: empresa lê candidato dela" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and exists (
    select 1 from public.perfis p where p.id::text = (storage.foldername(name))[1] and public.candidato_meu(p.id)));

-- resposta para todos: a empresa responde cada candidatura com situação e feedback; o candidato só lê
alter table public.candidaturas
  add column situacao text not null default 'enviada' check (situacao in ('enviada', 'em_analise', 'contratado', 'nao_selecionado')),
  add column feedback text check (char_length(feedback) <= 2000),
  add column respondida_em timestamptz;
revoke update on public.candidaturas from authenticated, anon;
grant update (situacao, feedback, respondida_em) on public.candidaturas to authenticated;
create policy "candidaturas: empresa da vaga responde" on public.candidaturas for update to authenticated
  using (exists (select 1 from public.vagas v where v.id::text = vaga_id and public.sou_membro(v.empresa)))
  with check (exists (select 1 from public.vagas v where v.id::text = vaga_id and public.sou_membro(v.empresa)));
drop policy "candidaturas: dono grava" on public.candidaturas;
create policy "candidaturas: dono grava" on public.candidaturas for insert to authenticated
  with check ((select auth.uid()) = usuario and situacao = 'enviada' and feedback is null and respondida_em is null);
