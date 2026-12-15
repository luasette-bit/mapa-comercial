-- v187: Anotações fixas na ficha da administradora (não viram contato)
alter table public.fichas
  add column if not exists nota_fixa text,
  add column if not exists nota_fixa_por uuid,
  add column if not exists nota_fixa_em timestamptz;
