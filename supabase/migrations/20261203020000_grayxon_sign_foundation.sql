-- Grayxon Sign foundation.
-- Isolated signing metadata; existing contract tables and policies remain unchanged.

create table if not exists public.gx_contract_signing_invitations (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.gx_contracts(id) on delete restrict,
  recipient_name text not null,
  recipient_email text not null,
  contract_snapshot jsonb not null default '{}'::jsonb
    check (jsonb_typeof(contract_snapshot) = 'object'),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  status text not null default 'pending'
    check (status in ('pending', 'signed', 'expired', 'revoked')),
  expires_at timestamptz not null,
  sent_at timestamptz,
  consumed_at timestamptz,
  email_verified_at timestamptz,
  email_verification_expires_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gx_contract_signing_invitation_consumed_state_check
    check ((status = 'signed' and consumed_at is not null) or status <> 'signed')
);

create index if not exists gx_contract_signing_invitations_contract_idx
  on public.gx_contract_signing_invitations(contract_id, created_at desc);
create index if not exists gx_contract_signing_invitations_expiry_idx
  on public.gx_contract_signing_invitations(expires_at)
  where status = 'pending';
create unique index if not exists gx_contract_signing_one_pending_per_contract_idx
  on public.gx_contract_signing_invitations(contract_id)
  where status = 'pending';

-- One current OTP challenge per invitation. Only trusted server-side code may read/write it.
create table if not exists public.gx_contract_signing_otps (
  invitation_id uuid primary key
    references public.gx_contract_signing_invitations(id) on delete restrict,
  code_hash text not null check (code_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null,
  sent_at timestamptz not null,
  resend_after timestamptz not null,
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 5 check (max_attempts between 1 and 10),
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.gx_contract_signing_events (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null
    references public.gx_contract_signing_invitations(id) on delete restrict,
  contract_id uuid not null
    references public.gx_contracts(id) on delete restrict,
  event_type text not null check (event_type in (
    'invitation_created',
    'invitation_sent',
    'invitation_opened',
    'otp_sent',
    'otp_resent',
    'otp_verified',
    'otp_failed',
    'signature_submitted',
    'acceptance_recorded',
    'document_finalized',
    'invitation_expired',
    'invitation_revoked'
  )),
  signer_name text,
  verified_email text,
  signature_method text check (
    signature_method is null or signature_method in ('upload', 'draw', 'typed')
  ),
  accepted_at timestamptz,
  ip_address inet,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists gx_contract_signing_events_invitation_idx
  on public.gx_contract_signing_events(invitation_id, created_at);
create index if not exists gx_contract_signing_events_contract_idx
  on public.gx_contract_signing_events(contract_id, created_at);

create table if not exists public.gx_contract_signed_documents (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null unique
    references public.gx_contracts(id) on delete restrict,
  invitation_id uuid not null unique
    references public.gx_contract_signing_invitations(id) on delete restrict,
  storage_path text not null unique,
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  verification_code text not null unique,
  signer_name text not null,
  verified_email text not null,
  signature_method text not null
    check (signature_method in ('upload', 'draw', 'typed')),
  acceptance_version text not null,
  acceptance_text_sha256 text not null
    check (acceptance_text_sha256 ~ '^[a-f0-9]{64}$'),
  accepted_at timestamptz not null,
  signed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists gx_contract_signed_documents_verification_idx
  on public.gx_contract_signed_documents(verification_code);

-- RLS: administrators may inspect invitation, audit and final-document metadata.
-- All writes are reserved for trusted Edge Functions using the service role.
alter table public.gx_contract_signing_invitations enable row level security;
alter table public.gx_contract_signing_otps enable row level security;
alter table public.gx_contract_signing_events enable row level security;
alter table public.gx_contract_signed_documents enable row level security;

revoke all on public.gx_contract_signing_invitations from anon, authenticated;
revoke all on public.gx_contract_signing_otps from anon, authenticated;
revoke all on public.gx_contract_signing_events from anon, authenticated;
revoke all on public.gx_contract_signed_documents from anon, authenticated;

grant select on public.gx_contract_signing_invitations to authenticated;
grant select on public.gx_contract_signing_events to authenticated;
grant select on public.gx_contract_signed_documents to authenticated;

drop policy if exists gx_contract_signing_invitations_admin_read
  on public.gx_contract_signing_invitations;
create policy gx_contract_signing_invitations_admin_read
  on public.gx_contract_signing_invitations
  for select to authenticated
  using (public.is_admin());

drop policy if exists gx_contract_signing_events_admin_read
  on public.gx_contract_signing_events;
create policy gx_contract_signing_events_admin_read
  on public.gx_contract_signing_events
  for select to authenticated
  using (public.is_admin());

drop policy if exists gx_contract_signed_documents_admin_read
  on public.gx_contract_signed_documents;
create policy gx_contract_signed_documents_admin_read
  on public.gx_contract_signed_documents
  for select to authenticated
  using (public.is_admin());

-- Private bucket for generated/final PDFs and signer-provided signature images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gx-contract-documents',
  'gx-contract-documents',
  false,
  20971520,
  array['application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists gx_contract_documents_admin_read on storage.objects;
create policy gx_contract_documents_admin_read
  on storage.objects
  for select to authenticated
  using (
    bucket_id = 'gx-contract-documents'
    and public.is_admin()
  );

-- No client-side INSERT/UPDATE/DELETE policies are intentionally created.
-- Edge Functions with the service role own all writes and public-link delivery.

-- Increment OTP attempts atomically so concurrent requests cannot bypass the limit.
create or replace function public.gx_increment_sign_otp_attempt(p_invitation_id uuid)
returns table(attempts integer, max_attempts integer)
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.gx_contract_signing_otps
     set attempts = gx_contract_signing_otps.attempts + 1
   where invitation_id = p_invitation_id
     and gx_contract_signing_otps.attempts < gx_contract_signing_otps.max_attempts
     and gx_contract_signing_otps.consumed_at is null
     and expires_at > now()
  returning gx_contract_signing_otps.attempts, gx_contract_signing_otps.max_attempts;
$$;

revoke all on function public.gx_increment_sign_otp_attempt(uuid) from public, anon, authenticated;
grant execute on function public.gx_increment_sign_otp_attempt(uuid) to service_role;

-- Atomically enforce the OTP resend cooldown across concurrent requests.
create or replace function public.gx_store_sign_otp(
  p_invitation_id uuid,
  p_code_hash text,
  p_expires_at timestamptz,
  p_sent_at timestamptz,
  p_resend_after timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  stored_id uuid;
begin
  insert into public.gx_contract_signing_otps (
    invitation_id, code_hash, expires_at, sent_at, resend_after, attempts, max_attempts, consumed_at
  ) values (
    p_invitation_id, p_code_hash, p_expires_at, p_sent_at, p_resend_after, 0, 5, null
  )
  on conflict (invitation_id) do update
    set code_hash = excluded.code_hash,
        expires_at = excluded.expires_at,
        sent_at = excluded.sent_at,
        resend_after = excluded.resend_after,
        attempts = 0,
        max_attempts = 5,
        consumed_at = null
    where public.gx_contract_signing_otps.resend_after <= p_sent_at
  returning invitation_id into stored_id;

  return stored_id is not null;
end;
$$;

revoke all on function public.gx_store_sign_otp(uuid, text, timestamptz, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.gx_store_sign_otp(uuid, text, timestamptz, timestamptz, timestamptz)
  to service_role;

-- Commit the signed record, consume the invitation, update contract status and append
-- evidence in one transaction. This prevents two concurrent finalization requests.
create or replace function public.gx_commit_signed_contract(
  p_contract_id uuid,
  p_invitation_id uuid,
  p_storage_path text,
  p_sha256 text,
  p_verification_code text,
  p_signer_name text,
  p_verified_email text,
  p_signature_method text,
  p_acceptance_version text,
  p_acceptance_text_sha256 text,
  p_signed_at timestamptz,
  p_ip_address inet,
  p_user_agent text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  invitation_row public.gx_contract_signing_invitations%rowtype;
  contract_row public.gx_contracts%rowtype;
begin
  select * into invitation_row
    from public.gx_contract_signing_invitations
   where id = p_invitation_id
     and contract_id = p_contract_id
   for update;

  if not found
     or invitation_row.status <> 'pending'
     or invitation_row.expires_at <= p_signed_at
     or invitation_row.email_verified_at is null
     or invitation_row.email_verification_expires_at <= p_signed_at then
    return false;
  end if;

  select * into contract_row
    from public.gx_contracts
   where id = p_contract_id
   for update;

  if not found
     or lower(coalesce(contract_row.party_email, '')) <> lower(invitation_row.recipient_email)
     or btrim(coalesce(contract_row.party_name, '')) <> btrim(invitation_row.recipient_name)
     or lower(coalesce(contract_row.status, '')) in ('signed', 'cancelled') then
    return false;
  end if;

  if exists (
    select 1 from public.gx_contract_signed_documents
     where contract_id = p_contract_id or invitation_id = p_invitation_id
  ) then
    return false;
  end if;

  insert into public.gx_contract_signed_documents (
    contract_id, invitation_id, storage_path, sha256, verification_code,
    signer_name, verified_email, signature_method, acceptance_version,
    acceptance_text_sha256, accepted_at, signed_at
  ) values (
    p_contract_id, p_invitation_id, p_storage_path, p_sha256, p_verification_code,
    p_signer_name, p_verified_email, p_signature_method, p_acceptance_version,
    p_acceptance_text_sha256, p_signed_at, p_signed_at
  );

  update public.gx_contract_signing_invitations
     set status = 'signed',
         consumed_at = p_signed_at,
         email_verification_expires_at = p_signed_at + interval '15 minutes',
         updated_at = p_signed_at
   where id = p_invitation_id and status = 'pending';

  update public.gx_contracts
     set status = 'signed', updated_at = p_signed_at
   where id = p_contract_id;

  insert into public.gx_contract_signing_events (
    invitation_id, contract_id, event_type, signer_name, verified_email,
    signature_method, accepted_at, ip_address, user_agent, metadata, created_at
  ) values
  (
    p_invitation_id, p_contract_id, 'signature_submitted', p_signer_name,
    p_verified_email, p_signature_method, p_signed_at, p_ip_address,
    p_user_agent, jsonb_build_object('sha256', p_sha256), p_signed_at
  ),
  (
    p_invitation_id, p_contract_id, 'acceptance_recorded', p_signer_name,
    p_verified_email, p_signature_method, p_signed_at, p_ip_address,
    p_user_agent, jsonb_build_object('acceptance_version', p_acceptance_version), p_signed_at
  ),
  (
    p_invitation_id, p_contract_id, 'document_finalized', p_signer_name,
    p_verified_email, p_signature_method, p_signed_at, p_ip_address,
    p_user_agent, jsonb_build_object(
      'sha256', p_sha256,
      'verification_code', p_verification_code,
      'storage_path', p_storage_path
    ), p_signed_at
  );

  return true;
end;
$$;

revoke all on function public.gx_commit_signed_contract(
  uuid, uuid, text, text, text, text, text, text, text, text, timestamptz, inet, text
) from public, anon, authenticated;
grant execute on function public.gx_commit_signed_contract(
  uuid, uuid, text, text, text, text, text, text, text, text, timestamptz, inet, text
) to service_role;
