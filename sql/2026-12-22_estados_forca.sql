-- v234: resumo por estado para os botões de Prospecções (quantas empresas e quantas fortes). Atualizado pela tela quando alguém abre o estado.
create table if not exists public.estados_forca (
  uf text primary key check (uf ~ '^[A-Z]{2}$'),
  empresas integer not null default 0,
  fortes integer not null default 0,
  avaliar integer not null default 0,
  atualizado_em timestamptz not null default now()
);
comment on table public.estados_forca is 'v234: resumo por estado para os botões de Prospecções (empresas, fortes, para avaliar).';
alter table public.estados_forca enable row level security;
create policy "estados_forca: time lê" on public.estados_forca for select to authenticated using ((select liberado()));
create policy "estados_forca: registra" on public.estados_forca for insert to authenticated with check ((select liberado()));
create policy "estados_forca: atualiza" on public.estados_forca for update to authenticated using ((select liberado())) with check ((select liberado()));
