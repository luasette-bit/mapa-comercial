-- v192: números marcados como errados numa ficha (somem do Como falar; dá para desfazer)
create table if not exists public.numeros_errados (
  id uuid primary key default gen_random_uuid(),
  ficha_id uuid not null references public.fichas(id) on delete cascade,
  numero text not null check (numero ~ '^\d{10,11}$'),
  usuario_id uuid default auth.uid() references auth.users(id),
  usuario_nome text,
  criado_em timestamptz not null default now(),
  unique (ficha_id, numero)
);
alter table public.numeros_errados enable row level security;
-- ler, marcar e desfazer: dono da ficha ou gestão (eh_gestao)
