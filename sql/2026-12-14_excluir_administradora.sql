-- v186: excluir administradora de vez (aplicada como migração "excluir_administradora")
create or replace function public.resumo_exclusao_ficha(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f fichas%rowtype;
begin
  select * into f from fichas where id = p_id;
  if not found then return null; end if;
  if not ((f.usuario_id = auth.uid() and liberado()) or eh_admin()) then raise exception 'sem permissão'; end if;
  return jsonb_build_object(
    'registros',    (select count(*) from registros where ficha_id = p_id),
    'demos',        (select count(*) from demos where ficha_id = p_id),
    'propostas',    (select count(*) from propostas where ficha_id = p_id),
    'termos',       (select count(*) from termos where ficha_id = p_id),
    'compromissos', (select count(*) from compromissos where ficha_id = p_id),
    'oportunidade', exists (select 1 from oportunidades where ficha_id = p_id),
    'contrato',     f.contrato_em is not null
  );
end $$;

create or replace function public.excluir_ficha(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare f fichas%rowtype; nome_u text;
begin
  select * into f from fichas where id = p_id;
  if not found then raise exception 'administradora não encontrada'; end if;
  if not ((f.usuario_id = auth.uid() and liberado()) or eh_admin()) then raise exception 'sem permissão'; end if;
  delete from atas where demo_id in (select id from demos where ficha_id = p_id)
                      or compromisso_id in (select id from compromissos where ficha_id = p_id);
  delete from atendimentos where ficha_id = p_id;
  delete from concorrencia_notas where ficha_id = p_id;
  delete from termos where ficha_id = p_id or proposta_id in (select id from propostas where ficha_id = p_id);
  delete from propostas where ficha_id = p_id;
  delete from compromissos where ficha_id = p_id;
  delete from fichas where id = p_id;
  if nullif(trim(f.cnpj), '') is not null then
    select coalesce(nome, '') into nome_u from perfis where id = auth.uid();
    insert into removidos (cnpj, motivo, usuario_id, usuario_nome)
    values (f.cnpj, 'administradora excluída', auth.uid(), nome_u)
    on conflict (cnpj) do nothing;
  end if;
  return jsonb_build_object('ok', true, 'nome', f.nome);
end $$;

revoke all on function public.resumo_exclusao_ficha(uuid) from public, anon;
revoke all on function public.excluir_ficha(uuid) from public, anon;
grant execute on function public.resumo_exclusao_ficha(uuid) to authenticated;
grant execute on function public.excluir_ficha(uuid) to authenticated;
