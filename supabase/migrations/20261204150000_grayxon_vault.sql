-- Grayxon Vault: aislado del resto del portal y restringido al UID propietario.
-- Los valores se cifran en la Edge Function; el cliente nunca recibe la clave de cifrado.

create table if not exists public.gx_vault_config (
  id text primary key check (id = 'singleton'),
  pin_salt text not null,
  pin_hash text not null,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz,
  initialized_at timestamptz not null default now()
);
alter table public.gx_vault_config enable row level security;
revoke all on public.gx_vault_config from public, anon, authenticated;
grant all on public.gx_vault_config to service_role;

create table if not exists public.gx_vault_items (
  id uuid primary key default gen_random_uuid(),
  owner_uid uuid not null default 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid,
  payload_ciphertext text not null,
  payload_iv text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gx_vault_items_single_owner check (
    owner_uid = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
  )
);
create index if not exists gx_vault_items_owner_updated_idx
  on public.gx_vault_items (owner_uid, updated_at desc);

alter table public.gx_vault_items enable row level security;
revoke all on public.gx_vault_items from public, anon, authenticated;
grant all on public.gx_vault_items to service_role;

drop policy if exists gx_vault_owner_select on public.gx_vault_items;
drop policy if exists gx_vault_owner_insert on public.gx_vault_items;
drop policy if exists gx_vault_owner_update on public.gx_vault_items;
drop policy if exists gx_vault_owner_delete on public.gx_vault_items;

create policy gx_vault_owner_select on public.gx_vault_items
  for select to authenticated
  using (
    (select auth.uid()) = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
    and owner_uid = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
  );
create policy gx_vault_owner_insert on public.gx_vault_items
  for insert to authenticated
  with check (
    (select auth.uid()) = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
    and owner_uid = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
  );
create policy gx_vault_owner_update on public.gx_vault_items
  for update to authenticated
  using (
    (select auth.uid()) = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
    and owner_uid = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
  )
  with check (
    (select auth.uid()) = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
    and owner_uid = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
  );
create policy gx_vault_owner_delete on public.gx_vault_items
  for delete to authenticated
  using (
    (select auth.uid()) = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
    and owner_uid = 'ca2264d6-e7fc-41bc-b757-cbcd9a237dc2'::uuid
  );

comment on table public.gx_vault_items is
  'Grayxon Vault: solo ciphertext AES-GCM; lectura/escritura de aplicación mediante Edge Function autenticada.';

-- Incremento atómico de intentos fallidos para evitar que solicitudes concurrentes
-- puedan eludir el límite de cinco intentos.
create or replace function public.gx_vault_record_failed_pin(p_locked_until timestamptz)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempts integer;
begin
  update public.gx_vault_config
  set
    failed_attempts = failed_attempts + 1,
    locked_until = case
      when failed_attempts + 1 >= 5 then p_locked_until
      else null
    end
  where id = 'singleton'
  returning failed_attempts into v_attempts;

  return coalesce(v_attempts, 0);
end;
$$;

revoke all on function public.gx_vault_record_failed_pin(timestamptz) from public, anon, authenticated;
grant execute on function public.gx_vault_record_failed_pin(timestamptz) to service_role;
