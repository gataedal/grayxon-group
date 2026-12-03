-- Grayxon Sign: safe contract removal without deleting audit evidence.
alter table public.gx_contracts
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid references auth.users(id) on delete set null;

create or replace function public.gx_soft_delete_contract(p_contract_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  contract_row public.gx_contracts%rowtype;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Solo un administrador activo puede retirar contratos.'
      using errcode = '42501';
  end if;

  select * into contract_row
    from public.gx_contracts
   where id = p_contract_id
     and deleted_at is null
   for update;

  if not found then
    raise exception 'El contrato no existe o ya fue retirado.'
      using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.gx_contract_signed_documents
     where contract_id = p_contract_id
  ) or exists (
    select 1 from public.gx_contract_admin_signatures
     where contract_id = p_contract_id
  ) then
    raise exception 'Este contrato ya contiene una firma o documento firmado y no puede eliminarse.'
      using errcode = '23503';
  end if;

  -- Invalidate active signing links and remove only disposable OTP challenges.
  update public.gx_contract_signing_invitations
     set status = 'revoked', updated_at = now()
   where contract_id = p_contract_id
     and status = 'pending';

  delete from public.gx_contract_signing_otps
   where invitation_id in (
     select id from public.gx_contract_signing_invitations
      where contract_id = p_contract_id
   );

  delete from public.gx_contract_admin_signing_otps
   where contract_id = p_contract_id;

  -- Keep invitation and event rows as an audit trail; hide the contract from
  -- the active history instead of physically deleting contractual evidence.
  update public.gx_contracts
     set status = 'cancelled',
         deleted_at = now(),
         deleted_by = auth.uid(),
         updated_at = now()
   where id = p_contract_id;
end;
$$;

revoke all on function public.gx_soft_delete_contract(uuid) from public, anon;
grant execute on function public.gx_soft_delete_contract(uuid) to authenticated;
