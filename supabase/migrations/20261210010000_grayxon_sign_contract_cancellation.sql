-- Grayxon Sign: cancel a contractor-pending contract without deleting audit evidence.
-- The RPC is admin-only and commits cancellation atomically.

alter table public.gx_contract_signing_events drop constraint if exists gx_contract_signing_events_event_type_check;
alter table public.gx_contract_signing_events add constraint gx_contract_signing_events_event_type_check check (event_type in (
  'invitation_created','invitation_sent','invitation_opened','otp_sent','otp_resent','otp_verified','otp_failed',
  'signature_submitted','acceptance_recorded','document_finalized','invitation_expired','invitation_revoked','contract_cancelled'
));

create or replace function public.gx_admin_cancel_contract(p_contract_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_invitation_id uuid;
  v_contract public.gx_contracts%rowtype;
  v_now timestamptz := now();
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Solo un administrador activo puede anular contratos.' using errcode = '42501';
  end if;
  -- Discover the active invitation, then follow the same advisory -> OTP -> invitation
  -- lock order used by the OTP RPCs to avoid deadlocks with concurrent verification/resends.
  select id into v_invitation_id from public.gx_contract_signing_invitations
   where contract_id = p_contract_id and status = 'pending'
   order by created_at desc limit 1;
  if v_invitation_id is null then
    raise exception 'No existe una invitación pendiente para este contrato.' using errcode = 'P0002';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_invitation_id::text, 0));
  perform 1 from public.gx_contract_signing_otps where invitation_id = v_invitation_id for update;
  perform 1 from public.gx_contract_signing_invitations
   where id = v_invitation_id and contract_id = p_contract_id and status = 'pending' for update;
  if not found then
    raise exception 'La invitación ya no está pendiente.' using errcode = 'P0002';
  end if;
  select * into v_contract from public.gx_contracts where id = p_contract_id for update;
  if not found then raise exception 'El contrato no existe.' using errcode = 'P0002'; end if;
  if v_contract.status not in ('admin_signed','sent') then
    raise exception 'Solo se pueden anular contratos firmados por Grayxon y pendientes de firma del contratista.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.gx_contract_admin_signatures where contract_id = p_contract_id) then
    raise exception 'No se encontró la firma verificada de Grayxon.' using errcode = '23514';
  end if;
  if exists (select 1 from public.gx_contract_signed_documents where contract_id = p_contract_id) then
    raise exception 'Un contrato firmado por ambas partes no puede anularse desde esta acción.' using errcode = '23514';
  end if;
  update public.gx_contract_signing_invitations set status = 'revoked', email_verified_at = null,
    email_verification_expires_at = null, updated_at = v_now where id = v_invitation_id and status = 'pending';
  update public.gx_contract_signing_otps set consumed_at = coalesce(consumed_at, v_now),
    attempts = greatest(attempts, max_attempts) where invitation_id = v_invitation_id;
  update public.gx_contracts set status = 'cancelled', updated_at = v_now where id = p_contract_id;
  insert into public.gx_contract_signing_events (invitation_id,contract_id,event_type,metadata,created_at) values
    (v_invitation_id,p_contract_id,'invitation_revoked',jsonb_build_object('reason','replaced_by_new_contract_version','cancelled_by',auth.uid()),v_now),
    (v_invitation_id,p_contract_id,'contract_cancelled',jsonb_build_object('reason','Reemplazado por nueva versión contractual','cancelled_by',auth.uid()),v_now);
  return jsonb_build_object('ok',true,'contract_id',p_contract_id,'invitation_id',v_invitation_id,'status','cancelled');
end; $$;

revoke all on function public.gx_admin_cancel_contract(uuid) from public, anon;
grant execute on function public.gx_admin_cancel_contract(uuid) to authenticated;
