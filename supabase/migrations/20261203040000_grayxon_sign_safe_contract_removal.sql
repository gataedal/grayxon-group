-- Grayxon Sign: administrator-controlled permanent deletion of test contracts.
-- All related invitation, OTP, audit, signature and document rows are removed transactionally.
create or replace function public.gx_admin_delete_contract(p_contract_id uuid)
returns text[]
language plpgsql
security definer
set search_path = public, auth, storage, pg_temp
as $$
declare
  v_paths text[] := array[]::text[];
  v_invitation_ids uuid[];
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Solo un administrador activo puede eliminar contratos.'
      using errcode = '42501';
  end if;

  perform 1 from public.gx_contracts where id = p_contract_id for update;
  if not found then
    raise exception 'El contrato no existe.'
      using errcode = 'P0002';
  end if;

  select coalesce(array_agg(id), array[]::uuid[])
    into v_invitation_ids
    from public.gx_contract_signing_invitations
   where contract_id = p_contract_id;

  select coalesce(array_agg(storage_path), array[]::text[])
    into v_paths
    from (
      select storage_path from public.gx_contract_signed_documents
       where contract_id = p_contract_id
      union
      select storage_path from public.gx_contract_admin_signatures
       where contract_id = p_contract_id
    ) paths
   where storage_path is not null and storage_path <> '';

  delete from public.gx_contract_signing_otps
   where invitation_id = any(v_invitation_ids);

  delete from public.gx_contract_admin_signing_otps
   where contract_id = p_contract_id;

  delete from public.gx_contract_signing_events
   where contract_id = p_contract_id;

  delete from public.gx_contract_signed_documents
   where contract_id = p_contract_id;

  delete from public.gx_contract_admin_signatures
   where contract_id = p_contract_id;

  delete from public.gx_contract_signing_invitations
   where contract_id = p_contract_id;

  delete from public.gx_contracts
   where id = p_contract_id;

  return v_paths;
end;
$$;

revoke all on function public.gx_admin_delete_contract(uuid) from public, anon;
grant execute on function public.gx_admin_delete_contract(uuid) to authenticated;
