-- Grayxon Sign: OTP-verified legal-representative signature.
create table if not exists public.gx_contract_admin_signing_otps (
  contract_id uuid not null references public.gx_contracts(id) on delete cascade,
  admin_user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null check (code_hash ~ '^[a-f0-9]{64}$'),
  recipient_email text not null,
  expires_at timestamptz not null,
  resend_after timestamptz not null,
  attempts integer not null default 0 check (attempts between 0 and 5),
  created_at timestamptz not null default now(),
  primary key (contract_id, admin_user_id)
);
create table if not exists public.gx_contract_admin_signatures (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null unique references public.gx_contracts(id) on delete restrict,
  admin_user_id uuid not null references auth.users(id) on delete restrict,
  signer_name text not null,
  verified_email text not null,
  storage_path text not null unique,
  signature_sha256 text not null check (signature_sha256 ~ '^[a-f0-9]{64}$'),
  signature_method text not null check (signature_method in ('draw','upload')),
  accepted_at timestamptz not null,
  otp_verified_at timestamptz not null,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.gx_contracts drop constraint if exists gx_contracts_status_check;
alter table public.gx_contracts add constraint gx_contracts_status_check
  check (status in ('generated','admin_signed','sent','signed','cancelled'));
alter table public.gx_contract_admin_signing_otps enable row level security;
alter table public.gx_contract_admin_signatures enable row level security;
revoke all on public.gx_contract_admin_signing_otps from anon, authenticated;
revoke all on public.gx_contract_admin_signatures from anon, authenticated;
grant select on public.gx_contract_admin_signatures to authenticated;
drop policy if exists gx_contract_admin_signatures_admin_read on public.gx_contract_admin_signatures;
create policy gx_contract_admin_signatures_admin_read on public.gx_contract_admin_signatures
  for select to authenticated using (public.is_admin());
