-- Frente 05 (26/12/2026): "O que o Ivo sabe de você", a memória do Ivo. Cada item é um fato curto que a pessoa contou dela
-- (rotina, horário em que rende, gostos, o que já não funcionou, um limite de saúde). A pessoa vê, muda e apaga tudo no app;
-- o Ivo guarda e apaga pela função nivo-ia, com o login da pessoa (o RLS vale para os dois). Só da pessoa: owner_id e RLS.
create table public.memoria (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 200),
  assunto text not null default 'outro' check (assunto in ('rotina', 'preferencia', 'nao_funcionou', 'cuidado', 'outro')),
  -- quem escreveu: a pessoa, à mão, ou o Ivo, na conversa
  origem text not null default 'pessoa' check (origem in ('pessoa', 'ivo')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index memoria_dono on public.memoria(owner_id, criado_em);
alter table public.memoria enable row level security;
create policy "memoria: só o dono" on public.memoria for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- no máximo 80 itens por pessoa (o Ivo lê todos em cada conversa; mais que isso pesa no custo)
create or replace function privado.memoria_limite() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.memoria where owner_id = new.owner_id) >= 80 then
    raise exception 'memoria cheia' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger memoria_limite before insert on public.memoria for each row execute function privado.memoria_limite();
