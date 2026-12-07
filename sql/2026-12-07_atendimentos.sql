-- v164: "Meu dia" do pós-vendas. Cada atendimento feito (presencial, ligação, WhatsApp, acesso remoto, e-mail).
create table if not exists public.atendimentos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ficha_id uuid references public.fichas(id) on delete set null,
  cliente text,
  quando timestamptz not null default now(),
  canal text not null check (canal in ('presencial','ligacao','whatsapp','remoto','email')),
  assuntos text[] not null default '{}',
  texto text check (char_length(texto) <= 3000),
  resolucao text not null default 'resolvido' check (resolucao in ('resolvido','andamento','tecnico')),
  resolvido_em timestamptz,
  situacao text check (situacao in ('Satisfeito','Acompanhamento','Insatisfeito')),
  oportunidades text[] not null default '{}',
  minutos int check (minutos between 1 and 1440),
  compromisso_id bigint references public.compromissos(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint atendimentos_cliente check (ficha_id is not null or nullif(trim(cliente), '') is not null)
);
create index if not exists atendimentos_usuario_quando on public.atendimentos (usuario_id, quando desc);
create index if not exists atendimentos_ficha on public.atendimentos (ficha_id);
create index if not exists atendimentos_compromisso on public.atendimentos (compromisso_id);

alter table public.atendimentos enable row level security;
drop policy if exists "atendimentos: time lê" on public.atendimentos;
create policy "atendimentos: time lê" on public.atendimentos for select to authenticated using ((select liberado()));
drop policy if exists "atendimentos: cada um registra o seu" on public.atendimentos;
create policy "atendimentos: cada um registra o seu" on public.atendimentos for insert to authenticated
  with check ((select liberado()) and (usuario_id = (select auth.uid()) or (select gestor_agenda())));
drop policy if exists "atendimentos: dono ou gestor muda" on public.atendimentos;
create policy "atendimentos: dono ou gestor muda" on public.atendimentos for update to authenticated
  using ((select liberado()) and (usuario_id = (select auth.uid()) or (select gestor_agenda())))
  with check ((select liberado()) and (usuario_id = (select auth.uid()) or (select gestor_agenda())));
drop policy if exists "atendimentos: dono ou gestor apaga" on public.atendimentos;
create policy "atendimentos: dono ou gestor apaga" on public.atendimentos for delete to authenticated
  using ((select liberado()) and (usuario_id = (select auth.uid()) or (select gestor_agenda())));

create or replace function public.atendimentos_atualizado() returns trigger language plpgsql set search_path = public as $$
begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists atendimentos_atualizado on public.atendimentos;
create trigger atendimentos_atualizado before update on public.atendimentos for each row execute function public.atendimentos_atualizado();

-- o último contato do cliente na carteira passa a contar os atendimentos também
create or replace function public.carteira_clientes()
 returns table(ficha_id uuid, negocio_id uuid, nome text, cidade text, uf text, endereco text, telefones text, whatsapp text, responsavel text, numero_responsavel text, email text, qtd_condominios integer, situacao text, situacao_desde timestamp with time zone, cliente_desde date, produtos text[], ultimo_contato date)
 language sql stable security definer set search_path to 'public'
as $function$
  with acomp as (select id from funis where nome = 'Funil de Acompanhamento'),
  n as (select distinct on (n.ficha_id) n.ficha_id, n.id, e.nome etapa, n.etapa_desde from negocios n join etapas e on e.id = n.etapa_id
        where n.funil_id = (select id from acomp) order by n.ficha_id, n.atualizado_em desc nulls last)
  select f.id, n.id, f.nome, f.cidade, f.uf, f.endereco, f.telefones, f.whatsapp, f.responsavel, f.numero_responsavel, f.email, f.qtd_condominios,
    n.etapa, n.etapa_desde,
    coalesce(f.contrato_em, (select min(coalesce(g.conclusao_em, g.inicio_em)) from negocios g where g.ficha_id = f.id and g.status = 'ganho')),
    coalesce((select array_agg(p.nome order by p.nome) from cliente_produtos cp join produtos p on p.id = cp.produto_id where cp.ficha_id = f.id), '{}'),
    greatest((select max(r.data) from registros r where r.ficha_id = f.id),
             (select max((v.feita_em at time zone 'America/Sao_Paulo')::date) from visitas v where v.ficha_id = f.id and v.status = 'feita'),
             (select max((a.quando at time zone 'America/Sao_Paulo')::date) from atendimentos a where a.ficha_id = f.id))
  from n join fichas f on f.id = n.ficha_id
  where (select liberado());
$function$;
