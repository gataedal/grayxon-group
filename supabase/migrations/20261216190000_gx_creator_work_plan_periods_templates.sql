begin;

create table if not exists public.gx_creator_work_plan_periods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 160),
  start_date date not null,
  end_date date not null,
  status text not null default 'scheduled'
    check (status in ('scheduled','active','completed','cancelled')),
  manager_id uuid references public.managers(id) on delete set null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists public.gx_creator_work_plan_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 120),
  description text,
  configuration jsonb not null default '{}'::jsonb
    check (jsonb_typeof(configuration) = 'object'),
  is_global boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.gx_creator_action_plans
  add column if not exists period_id uuid
    references public.gx_creator_work_plan_periods(id) on delete restrict,
  add column if not exists template_id uuid
    references public.gx_creator_work_plan_templates(id) on delete set null,
  add column if not exists reward jsonb not null default '{}'::jsonb
    check (jsonb_typeof(reward) = 'object');

create index if not exists gx_creator_work_plan_periods_dates_idx
  on public.gx_creator_work_plan_periods(start_date desc, end_date desc);
create index if not exists gx_creator_work_plan_periods_manager_idx
  on public.gx_creator_work_plan_periods(manager_id, created_at desc);
create index if not exists gx_creator_work_plan_templates_owner_idx
  on public.gx_creator_work_plan_templates(created_by, updated_at desc);
create index if not exists gx_creator_work_plan_templates_global_idx
  on public.gx_creator_work_plan_templates(is_global, updated_at desc);
create index if not exists gx_creator_action_plans_period_idx
  on public.gx_creator_action_plans(period_id, creator_user_id);

alter table public.gx_creator_work_plan_periods enable row level security;
alter table public.gx_creator_work_plan_templates enable row level security;

drop policy if exists gx_creator_work_plan_periods_read on public.gx_creator_work_plan_periods;
create policy gx_creator_work_plan_periods_read
on public.gx_creator_work_plan_periods
for select to authenticated
using (
  public.is_admin()
  or created_by = (select auth.uid())
  or manager_id = public.current_manager_id()
  or exists (
    select 1
    from public.gx_creator_action_plans p
    join public.profiles c on c.id = p.creator_user_id
    where p.period_id = gx_creator_work_plan_periods.id
      and c.role = 'creator'
      and c.manager_id = public.current_manager_id()
  )
);

drop policy if exists gx_creator_work_plan_periods_insert on public.gx_creator_work_plan_periods;
create policy gx_creator_work_plan_periods_insert
on public.gx_creator_work_plan_periods
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (
    public.is_admin()
    or manager_id = public.current_manager_id()
  )
);

drop policy if exists gx_creator_work_plan_periods_update on public.gx_creator_work_plan_periods;
create policy gx_creator_work_plan_periods_update
on public.gx_creator_work_plan_periods
for update to authenticated
using (
  public.is_admin()
  or created_by = (select auth.uid())
  or manager_id = public.current_manager_id()
)
with check (
  public.is_admin()
  or created_by = (select auth.uid())
  or manager_id = public.current_manager_id()
);

drop policy if exists gx_creator_work_plan_periods_delete on public.gx_creator_work_plan_periods;
create policy gx_creator_work_plan_periods_delete
on public.gx_creator_work_plan_periods
for delete to authenticated
using (public.is_admin() or created_by = (select auth.uid()));

drop policy if exists gx_creator_work_plan_templates_read on public.gx_creator_work_plan_templates;
create policy gx_creator_work_plan_templates_read
on public.gx_creator_work_plan_templates
for select to authenticated
using (
  public.is_admin()
  or created_by = (select auth.uid())
  or is_global = true
);

drop policy if exists gx_creator_work_plan_templates_insert on public.gx_creator_work_plan_templates;
create policy gx_creator_work_plan_templates_insert
on public.gx_creator_work_plan_templates
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and (public.is_admin() or is_global = false)
);

drop policy if exists gx_creator_work_plan_templates_update on public.gx_creator_work_plan_templates;
create policy gx_creator_work_plan_templates_update
on public.gx_creator_work_plan_templates
for update to authenticated
using (public.is_admin() or created_by = (select auth.uid()))
with check (
  public.is_admin()
  or (created_by = (select auth.uid()) and is_global = false)
);

drop policy if exists gx_creator_work_plan_templates_delete on public.gx_creator_work_plan_templates;
create policy gx_creator_work_plan_templates_delete
on public.gx_creator_work_plan_templates
for delete to authenticated
using (public.is_admin() or created_by = (select auth.uid()));

create or replace function public.gx_validate_creator_work_plan_period()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Bogota')::date;
begin
  if tg_op = 'INSERT' and new.start_date < v_today then
    raise exception 'No se pueden crear periodos con fecha inicial anterior a hoy (Colombia).';
  end if;
  if new.end_date < new.start_date then
    raise exception 'La fecha final debe ser igual o posterior a la fecha inicial.';
  end if;
  return new;
end;
$$;

drop trigger if exists gx_validate_creator_work_plan_period on public.gx_creator_work_plan_periods;
create trigger gx_validate_creator_work_plan_period
before insert or update of start_date, end_date
on public.gx_creator_work_plan_periods
for each row execute function public.gx_validate_creator_work_plan_period();

grant select, insert, update, delete
on public.gx_creator_work_plan_periods, public.gx_creator_work_plan_templates
to authenticated;


create or replace function public.gx_validate_creator_action_plan_period()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_period public.gx_creator_work_plan_periods%rowtype;
  v_today date := (now() at time zone 'America/Bogota')::date;
begin
  if new.period_id is null then
    return new;
  end if;
  select * into v_period
  from public.gx_creator_work_plan_periods
  where id = new.period_id;
  if not found then
    raise exception 'El periodo seleccionado no existe o no está disponible.';
  end if;
  if tg_op = 'INSERT' and v_period.start_date < v_today then
    raise exception 'No se pueden crear planes para un periodo cuya fecha inicial ya pasó (Colombia).';
  end if;
  if new.start_date is distinct from v_period.start_date
     or new.target_date is distinct from v_period.end_date then
    raise exception 'Las fechas del plan deben coincidir con las fechas del periodo.';
  end if;
  return new;
end;
$$;

drop trigger if exists gx_validate_creator_action_plan_period on public.gx_creator_action_plans;
create trigger gx_validate_creator_action_plan_period
before insert or update of period_id, start_date, target_date
on public.gx_creator_action_plans
for each row execute function public.gx_validate_creator_action_plan_period();

grant select, insert
on public.gx_creator_action_plans
to authenticated;

commit;
