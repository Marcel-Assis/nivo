-- Roda da Vida (Marcel, 30/12/2026: "o coach guiará cada área com contexto e memória de cada uma"): o fato guardado pode ser de uma área (id da área do app); null = vale para tudo.
alter table public.memoria add column if not exists area text;
