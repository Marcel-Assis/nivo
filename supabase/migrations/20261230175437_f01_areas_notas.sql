-- Roda da Vida (Marcel, 30/12/2026): a nota que a pessoa dá a cada área, de 0 a 10, com o dia ([{dia, nota}], da mais antiga para a mais nova).
alter table public.areas add column if not exists notas jsonb not null default '[]'::jsonb;
