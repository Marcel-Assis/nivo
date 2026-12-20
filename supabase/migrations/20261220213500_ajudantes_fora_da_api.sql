-- As funções ajudantes das regras (RLS) saem do esquema public para não virarem /rest/v1/rpc. As regras continuam
-- apontando para elas (o Postgres guarda a referência, não o nome).
create schema if not exists privado;
grant usage on schema privado to authenticated, anon;
alter function public.sou_membro(uuid) set schema privado;
alter function public.minhas_empresas() set schema privado;
alter function public.candidato_meu(uuid) set schema privado;
alter function public.sou_empresa_verificada() set schema privado;
