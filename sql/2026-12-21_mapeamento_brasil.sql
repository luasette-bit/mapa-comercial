-- v225 · Mapeamento Brasil: fila de pedidos de mapeamento e lotes para conferir antes de entrar no sistema

-- de qual lote veio cada empresa (para revisar um lote inteiro depois, se precisar)
alter table public.empresas add column if not exists lote_id bigint;

create table if not exists public.pedidos_mapeamento (
  id bigserial primary key,
  uf text not null,
  titulo text not null,
  cidades jsonb not null default '[]'::jsonb,          -- [{ "c": "3106200", "n": "Belo Horizonte" }]
  profundidade text not null default 'A' check (profundidade in ('A', 'todas')),
  status text not null default 'pedido' check (status in ('pedido', 'mapeando', 'conferir', 'importado', 'cancelado')),
  observacao text,
  criado_por uuid default auth.uid() references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
comment on table public.pedidos_mapeamento is 'v225: o que a equipe pediu para mapear (estado e cidades). Status: pedido, mapeando, conferir (lote pronto), importado, cancelado.';

create table if not exists public.lotes_mapeamento (
  id bigserial primary key,
  pedido_id bigint references public.pedidos_mapeamento(id) on delete set null,
  uf text not null,
  titulo text not null,
  preparado_por text not null default 'Claude',
  linhas jsonb not null default '[]'::jsonb,           -- cada linha: dados da empresa, socios, fonte de cada dado
  status text not null default 'conferir' check (status in ('conferir', 'importado', 'descartado')),
  resumo jsonb,
  criado_em timestamptz not null default now(),
  importado_em timestamptz,
  importado_por uuid references auth.users(id)
);
comment on table public.lotes_mapeamento is 'v225: lote de administradoras mapeadas, conferido na página Mapeamento Brasil (Subir lote) antes de entrar em empresas.';

alter table public.pedidos_mapeamento enable row level security;
alter table public.lotes_mapeamento enable row level security;

drop policy if exists "pedidos: time lê" on public.pedidos_mapeamento;
create policy "pedidos: time lê" on public.pedidos_mapeamento for select to authenticated using ((select liberado()));
drop policy if exists "pedidos: time pede" on public.pedidos_mapeamento;
create policy "pedidos: time pede" on public.pedidos_mapeamento for insert to authenticated with check ((select liberado()) and criado_por = (select auth.uid()));
drop policy if exists "pedidos: quem pediu ou admin muda" on public.pedidos_mapeamento;
create policy "pedidos: quem pediu ou admin muda" on public.pedidos_mapeamento for update to authenticated
  using ((select liberado()) and (criado_por = (select auth.uid()) or (select eh_admin())));

drop policy if exists "lotes: time lê" on public.lotes_mapeamento;
create policy "lotes: time lê" on public.lotes_mapeamento for select to authenticated using ((select liberado()));
drop policy if exists "lotes: time sobe planilha" on public.lotes_mapeamento;
create policy "lotes: time sobe planilha" on public.lotes_mapeamento for insert to authenticated with check ((select liberado()) and status = 'conferir');

-- Importa as linhas aceitas de um lote. Empresa nova entra; empresa que já existe só ganha o que estiver vazio (nada é apagado nem trocado).
create or replace function public.importar_lote(p_lote bigint, p_linhas int[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  l record; x jsonb; i int; c text; novas int := 0; completadas int := 0; socios_novos int := 0; s jsonb; n int;
begin
  if not liberado() then raise exception 'sem permissão'; end if;
  select * into l from lotes_mapeamento where id = p_lote for update;
  if not found then raise exception 'lote não encontrado'; end if;
  if l.status <> 'conferir' then raise exception 'este lote já foi %', l.status; end if;

  foreach i in array coalesce(p_linhas, '{}') loop
    x := l.linhas -> i;
    if x is null then continue; end if;
    c := regexp_replace(coalesce(x->>'cnpj', ''), '\D', '', 'g');
    if length(c) <> 14 then continue; end if;

    if exists (select 1 from empresas where cnpj = c) then
      update empresas e set
        nome_fantasia = coalesce(e.nome_fantasia, nullif(x->>'nome_fantasia', '')),
        razao_social  = coalesce(e.razao_social, nullif(x->>'razao_social', '')),
        logradouro    = coalesce(e.logradouro, nullif(x->>'logradouro', '')),
        numero        = coalesce(e.numero, nullif(x->>'numero', '')),
        complemento   = coalesce(e.complemento, nullif(x->>'complemento', '')),
        bairro        = coalesce(e.bairro, nullif(x->>'bairro', '')),
        cep           = coalesce(e.cep, nullif(regexp_replace(coalesce(x->>'cep', ''), '\D', '', 'g'), '')),
        telefone1     = coalesce(e.telefone1, nullif(x->>'telefone1', '')),
        telefone2     = coalesce(e.telefone2, nullif(x->>'telefone2', '')),
        email         = coalesce(e.email, nullif(x->>'email', '')),
        whatsapp      = coalesce(e.whatsapp, nullif(x->>'whatsapp', '')),
        site          = coalesce(e.site, nullif(x->>'site', '')),
        sistema       = coalesce(e.sistema, nullif(x->>'sistema', '')),
        lat           = coalesce(e.lat, (x->>'lat')::double precision),
        lon           = coalesce(e.lon, (x->>'lon')::double precision),
        geo_precisao  = case when e.lat is null and x->>'lat' is not null then coalesce(nullif(x->>'geo_precisao', ''), 'endereco') else e.geo_precisao end,
        atualizado_em = now()
      where e.cnpj = c;
      completadas := completadas + 1;
    else
      insert into empresas (cnpj, cnpj_basico, razao_social, nome_fantasia, matriz, situacao, data_inicio, uf, municipio, municipio_ibge,
        logradouro, numero, complemento, bairro, cep, telefone1, telefone2, email, whatsapp, site, site_situacao, sistema,
        lat, lon, geo_precisao, geo_em, atividade_principal_condominio, lote_id)
      values (c, left(c, 8), nullif(x->>'razao_social', ''), nullif(x->>'nome_fantasia', ''), right(left(c, 12), 4) = '0001',
        coalesce(nullif(x->>'situacao', ''), 'ATIVA'), nullif(x->>'data_inicio', '')::date, upper(x->>'uf'), upper(nullif(x->>'municipio', '')), nullif(x->>'municipio_ibge', ''),
        nullif(x->>'logradouro', ''), nullif(x->>'numero', ''), nullif(x->>'complemento', ''), nullif(x->>'bairro', ''), nullif(regexp_replace(coalesce(x->>'cep', ''), '\D', '', 'g'), ''),
        nullif(x->>'telefone1', ''), nullif(x->>'telefone2', ''), nullif(x->>'email', ''), nullif(x->>'whatsapp', ''), nullif(x->>'site', ''),
        case when nullif(x->>'site', '') is null then 'sem_site' else null end, nullif(x->>'sistema', ''),
        (x->>'lat')::double precision, (x->>'lon')::double precision, nullif(x->>'geo_precisao', ''), case when x->>'lat' is not null then now() end,
        coalesce((x->>'atividade_condominio')::boolean, true), l.id);
      novas := novas + 1;
    end if;

    for s in select * from jsonb_array_elements(coalesce(x->'socios', '[]'::jsonb)) loop
      if coalesce(s->>'nome', '') = '' then continue; end if;
      if not exists (select 1 from socios where cnpj_basico = left(c, 8) and upper(nome) = upper(s->>'nome')) then
        insert into socios (cnpj_basico, nome, qualificacao) values (left(c, 8), upper(s->>'nome'), nullif(s->>'qualificacao', ''));
        socios_novos := socios_novos + 1;
      end if;
    end loop;
  end loop;

  n := jsonb_array_length(l.linhas);
  update lotes_mapeamento set status = 'importado', importado_em = now(), importado_por = auth.uid(),
    resumo = jsonb_build_object('linhas', n, 'aceitas', coalesce(array_length(p_linhas, 1), 0), 'novas', novas, 'completadas', completadas, 'socios', socios_novos)
  where id = p_lote;
  if l.pedido_id is not null then update pedidos_mapeamento set status = 'importado', atualizado_em = now() where id = l.pedido_id; end if;
  return jsonb_build_object('novas', novas, 'completadas', completadas, 'socios', socios_novos);
end $$;
revoke all on function public.importar_lote(bigint, int[]) from public, anon;
grant execute on function public.importar_lote(bigint, int[]) to authenticated;

-- descartar um lote (não entra nada)
create or replace function public.descartar_lote(p_lote bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not liberado() then raise exception 'sem permissão'; end if;
  update lotes_mapeamento set status = 'descartado' where id = p_lote and status = 'conferir';
end $$;
revoke all on function public.descartar_lote(bigint) from public, anon;
grant execute on function public.descartar_lote(bigint) to authenticated;


-- v225 · versão final do importar_lote (aplicada como migração importar_lote_telefones):
-- só completa campos vazios, encaixa telefones em telefone1/telefone2 sem duplicar e grava sócios novos.
CREATE OR REPLACE FUNCTION public.importar_lote(p_lote bigint, p_linhas integer[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  l record; x jsonb; i int; c text; novas int := 0; completadas int := 0; socios_novos int := 0; s jsonb; n int;
  t text; dig text; e record;
begin
  if not liberado() then raise exception 'sem permissão'; end if;
  select * into l from lotes_mapeamento where id = p_lote for update;
  if not found then raise exception 'lote não encontrado'; end if;
  if l.status <> 'conferir' then raise exception 'este lote já foi %', l.status; end if;

  foreach i in array coalesce(p_linhas, '{}') loop
    x := l.linhas -> i;
    if x is null then continue; end if;
    c := regexp_replace(coalesce(x->>'cnpj', ''), '\D', '', 'g');
    if length(c) <> 14 then continue; end if;

    if exists (select 1 from empresas where cnpj = c) then
      update empresas e set
        nome_fantasia = coalesce(e.nome_fantasia, nullif(x->>'nome_fantasia', '')),
        razao_social  = coalesce(e.razao_social, nullif(x->>'razao_social', '')),
        municipio_ibge = coalesce(e.municipio_ibge, nullif(x->>'municipio_ibge', '')),
        logradouro    = coalesce(e.logradouro, nullif(x->>'logradouro', '')),
        numero        = coalesce(e.numero, nullif(x->>'numero', '')),
        complemento   = coalesce(e.complemento, nullif(x->>'complemento', '')),
        bairro        = coalesce(e.bairro, nullif(x->>'bairro', '')),
        cep           = coalesce(e.cep, nullif(regexp_replace(coalesce(x->>'cep', ''), '\D', '', 'g'), '')),
        email         = coalesce(e.email, nullif(x->>'email', '')),
        whatsapp      = coalesce(e.whatsapp, nullif(x->>'whatsapp', '')),
        site          = coalesce(e.site, nullif(x->>'site', '')),
        site_situacao = case when e.site is null and nullif(x->>'site', '') is not null then null else e.site_situacao end,
        sistema       = coalesce(e.sistema, nullif(x->>'sistema', '')),
        lat           = coalesce(e.lat, (x->>'lat')::double precision),
        lon           = coalesce(e.lon, (x->>'lon')::double precision),
        geo_precisao  = case when e.lat is null and x->>'lat' is not null then coalesce(nullif(x->>'geo_precisao', ''), 'endereco') else e.geo_precisao end,
        lote_id       = coalesce(e.lote_id, l.id),
        atualizado_em = now()
      where e.cnpj = c;
      completadas := completadas + 1;
    else
      insert into empresas (cnpj, cnpj_basico, razao_social, nome_fantasia, matriz, situacao, data_inicio, uf, municipio, municipio_ibge,
        logradouro, numero, complemento, bairro, cep, email, whatsapp, site, site_situacao, sistema,
        lat, lon, geo_precisao, geo_em, atividade_principal_condominio, lote_id)
      values (c, left(c, 8), nullif(x->>'razao_social', ''), nullif(x->>'nome_fantasia', ''), right(left(c, 12), 4) = '0001',
        coalesce(nullif(x->>'situacao', ''), 'ATIVA'), nullif(x->>'data_inicio', '')::date, upper(x->>'uf'), upper(nullif(x->>'municipio', '')), nullif(x->>'municipio_ibge', ''),
        nullif(x->>'logradouro', ''), nullif(x->>'numero', ''), nullif(x->>'complemento', ''), nullif(x->>'bairro', ''), nullif(regexp_replace(coalesce(x->>'cep', ''), '\D', '', 'g'), ''),
        nullif(x->>'email', ''), nullif(x->>'whatsapp', ''), nullif(x->>'site', ''),
        case when nullif(x->>'site', '') is null then 'sem_site' else null end, nullif(x->>'sistema', ''),
        (x->>'lat')::double precision, (x->>'lon')::double precision, nullif(x->>'geo_precisao', ''), case when x->>'lat' is not null then now() end,
        coalesce((x->>'atividade_condominio')::boolean, true), l.id);
      novas := novas + 1;
    end if;

    -- telefones: cada número do lote entra numa vaga vazia (telefone1, depois telefone2), sem repetir e sem trocar o que já existe
    foreach t in array array[nullif(x->>'telefone1', ''), nullif(x->>'telefone2', '')] loop
      if t is null then continue; end if;
      dig := regexp_replace(t, '\D', '', 'g');
      select * into e from empresas where cnpj = c;
      if regexp_replace(coalesce(e.telefone1, ''), '\D', '', 'g') = dig or regexp_replace(coalesce(e.telefone2, ''), '\D', '', 'g') = dig then continue; end if;
      if e.telefone1 is null then update empresas set telefone1 = t where cnpj = c;
      elsif e.telefone2 is null then update empresas set telefone2 = t where cnpj = c;
      end if;
    end loop;

    for s in select * from jsonb_array_elements(coalesce(x->'socios', '[]'::jsonb)) loop
      if coalesce(s->>'nome', '') = '' then continue; end if;
      if not exists (select 1 from socios where cnpj_basico = left(c, 8) and upper(nome) = upper(s->>'nome')) then
        insert into socios (cnpj_basico, nome, qualificacao) values (left(c, 8), upper(s->>'nome'), nullif(s->>'qualificacao', ''));
        socios_novos := socios_novos + 1;
      end if;
    end loop;
  end loop;

  n := jsonb_array_length(l.linhas);
  update lotes_mapeamento set status = 'importado', importado_em = now(), importado_por = auth.uid(),
    resumo = jsonb_build_object('linhas', n, 'aceitas', coalesce(array_length(p_linhas, 1), 0), 'novas', novas, 'completadas', completadas, 'socios', socios_novos)
  where id = p_lote;
  if l.pedido_id is not null then update pedidos_mapeamento set status = 'importado', atualizado_em = now() where id = l.pedido_id; end if;
  return jsonb_build_object('novas', novas, 'completadas', completadas, 'socios', socios_novos);
end $function$;
