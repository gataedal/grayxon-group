-- Grayxon admin contract generator. Admin-only records and templates.
create table if not exists public.gx_contract_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  body text not null,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gx_contracts (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.gx_contract_templates(id) on delete set null,
  template_name text not null,
  contract_number text not null unique,
  party_name text not null,
  party_document text not null,
  party_email text,
  party_address text,
  start_date date,
  end_date date,
  variables jsonb not null default '{}'::jsonb,
  rendered_body text not null,
  status text not null default 'generated' check (status in ('generated','sent','signed','cancelled')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Registrar automáticamente al administrador autenticado que crea cada registro.
alter table public.gx_contract_templates alter column created_by set default auth.uid();
alter table public.gx_contracts alter column created_by set default auth.uid();

create index if not exists gx_contracts_created_at_idx on public.gx_contracts(created_at desc);
create index if not exists gx_contracts_party_name_idx on public.gx_contracts using gin (to_tsvector('simple', party_name));

alter table public.gx_contract_templates enable row level security;
alter table public.gx_contracts enable row level security;

drop policy if exists gx_contract_templates_admin_all on public.gx_contract_templates;
create policy gx_contract_templates_admin_all on public.gx_contract_templates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists gx_contracts_admin_all on public.gx_contracts;
create policy gx_contracts_admin_all on public.gx_contracts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.gx_contract_templates to authenticated;
grant select, insert, update, delete on public.gx_contracts to authenticated;
