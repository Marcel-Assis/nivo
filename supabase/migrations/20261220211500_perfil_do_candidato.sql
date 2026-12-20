-- Perfil do candidato: currículo em PDF, provas com nota, cursos feitos, certificados e candidaturas.
-- Decisão do Marcel (20/12/2026): a empresa só vê o perfil de quem se candidatou às vagas dela. A área da empresa
-- ainda não existe, então por enquanto cada pessoa vê e altera só os próprios dados (RLS) e nenhuma empresa lê nada.

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text check (char_length(nome) <= 120),
  cidade text check (char_length(cidade) <= 120),
  resumo text check (char_length(resumo) <= 2000),
  curriculo_caminho text, -- arquivo no bucket documentos: {id}/curriculo.pdf
  curriculo_nome text,
  -- Marcel 20/12/2026: empresa também busca candidatos (fluxo empresa -> candidato), só de quem aceitou. Desligado por padrão.
  aceita_ser_encontrado boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.provas (
  id bigint generated always as identity primary key,
  usuario uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  competencia text not null,
  acertos int not null check (acertos >= 0),
  total int not null check (total > 0 and acertos <= total),
  aprovado boolean not null,
  feita_em timestamptz not null default now()
);
create index provas_usuario_idx on public.provas (usuario, competencia);

create table public.cursos_feitos (
  usuario uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  curso_id text not null,
  feito_em timestamptz not null default now(),
  primary key (usuario, curso_id)
);

create table public.certificados (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 200),
  emissor text check (char_length(emissor) <= 200),
  emitido_em date,
  arquivo_caminho text, -- {usuario}/certificados/{id}.pdf
  criado_em timestamptz not null default now()
);
create index certificados_usuario_idx on public.certificados (usuario);

create table public.candidaturas (
  usuario uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  vaga_id text not null,
  criada_em timestamptz not null default now(),
  primary key (usuario, vaga_id)
);

-- perfil criado junto com a conta
create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id) values (new.id) on conflict do nothing;
  return new;
end $$;
revoke execute on function public.criar_perfil() from public, anon, authenticated;
create trigger ao_criar_usuario after insert on auth.users for each row execute function public.criar_perfil();

create function public.tocar_atualizado() returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
create trigger perfis_atualizado before update on public.perfis for each row execute function public.tocar_atualizado();

-- RLS: só o dono
alter table public.perfis enable row level security;
alter table public.provas enable row level security;
alter table public.cursos_feitos enable row level security;
alter table public.certificados enable row level security;
alter table public.candidaturas enable row level security;

create policy "perfil: dono lê" on public.perfis for select to authenticated using ((select auth.uid()) = id);
create policy "perfil: dono altera" on public.perfis for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "provas: dono lê" on public.provas for select to authenticated using ((select auth.uid()) = usuario);
create policy "provas: dono grava" on public.provas for insert to authenticated with check ((select auth.uid()) = usuario);

create policy "cursos: dono lê" on public.cursos_feitos for select to authenticated using ((select auth.uid()) = usuario);
create policy "cursos: dono grava" on public.cursos_feitos for insert to authenticated with check ((select auth.uid()) = usuario);
create policy "cursos: dono apaga" on public.cursos_feitos for delete to authenticated using ((select auth.uid()) = usuario);

create policy "certificados: dono lê" on public.certificados for select to authenticated using ((select auth.uid()) = usuario);
create policy "certificados: dono grava" on public.certificados for insert to authenticated with check ((select auth.uid()) = usuario);
create policy "certificados: dono altera" on public.certificados for update to authenticated using ((select auth.uid()) = usuario) with check ((select auth.uid()) = usuario);
create policy "certificados: dono apaga" on public.certificados for delete to authenticated using ((select auth.uid()) = usuario);

create policy "candidaturas: dono lê" on public.candidaturas for select to authenticated using ((select auth.uid()) = usuario);
create policy "candidaturas: dono grava" on public.candidaturas for insert to authenticated with check ((select auth.uid()) = usuario);

-- arquivos (currículo e certificados): bucket privado, até 10 MB, PDF ou imagem; cada pessoa só na própria pasta
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760, array['application/pdf', 'image/png', 'image/jpeg']);

create policy "documentos: dono lê" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dono envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dono troca" on storage.objects for update to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "documentos: dono apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text);
