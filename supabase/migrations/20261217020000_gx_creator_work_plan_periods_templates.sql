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
create unique index if not exists gx_creator_action_plans_period_creator_uidx
  on public.gx_creator_action_plans(period_id, creator_user_id)
  where period_id is not null;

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
  or (
    created_by = (select auth.uid())
    and manager_id = public.current_manager_id()
  )
)
with check (
  public.is_admin()
  or (
    created_by = (select auth.uid())
    and manager_id = public.current_manager_id()
  )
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


-- Crea el periodo y todos sus planes dentro de una única transacción RPC.
-- SECURITY INVOKER conserva las políticas RLS existentes: no eleva privilegios.
create or replace function public.gx_create_creator_work_plan_period(
  p_name text,
  p_start_date date,
  p_end_date date,
  p_template_id uuid,
  p_creator_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_period_id uuid;
  v_manager_id uuid;
  v_template public.gx_creator_work_plan_templates%rowtype;
  v_creator_count integer;
  v_today date := (now() at time zone 'America/Bogota')::date;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para crear un periodo.';
  end if;

  if not public.is_admin() then
    v_manager_id := public.current_manager_id();
    if v_manager_id is null then
      raise exception 'Solo un administrador o manager activo puede crear periodos.';
    end if;
  end if;

  if length(btrim(coalesce(p_name, ''))) not between 2 and 160 then
    raise exception 'El nombre del periodo debe tener entre 2 y 160 caracteres.';
  end if;
  if p_start_date is null or p_end_date is null
     or p_end_date < p_start_date or p_start_date < v_today then
    raise exception 'Define un rango de fechas válido desde hoy o una fecha futura.';
  end if;
  if p_template_id is null then
    raise exception 'Selecciona una plantilla.';
  end if;
  if coalesce(cardinality(p_creator_ids), 0) = 0 then
    raise exception 'Selecciona al menos un creador.';
  end if;
  if cardinality(p_creator_ids) <> (
    select count(distinct creator_id)::integer
    from unnest(p_creator_ids) as ids(creator_id)
  ) then
    raise exception 'La selección contiene creadores duplicados.';
  end if;

  select * into v_template
  from public.gx_creator_work_plan_templates
  where id = p_template_id;
  if not found then
    raise exception 'La plantilla no existe o no está disponible para tu cuenta.';
  end if;

  select count(*)::integer into v_creator_count
  from public.profiles c
  where c.id = any(p_creator_ids)
    and c.role = 'creator'
    and c.active is true
    and (public.is_admin() or c.manager_id = v_manager_id);

  if v_creator_count <> cardinality(p_creator_ids) then
    raise exception 'Uno o más creadores no están activos o no pertenecen a tu equipo.';
  end if;

  insert into public.gx_creator_work_plan_periods (
    name, start_date, end_date, status, manager_id, created_by
  ) values (
    btrim(p_name), p_start_date, p_end_date,
    case when p_start_date = v_today then 'active' else 'scheduled' end,
    v_manager_id, auth.uid()
  )
  returning id into v_period_id;

  insert into public.gx_creator_action_plans (
    creator_user_id, manager_id, created_by, title, objective,
    start_date, target_date, targets, status, period_id, template_id, reward
  )
  select
    c.id, c.manager_id, auth.uid(), v_template.name,
    coalesce(v_template.description, 'Plan aplicado desde la plantilla ' || v_template.name),
    p_start_date, p_end_date,
    coalesce(v_template.configuration->'targets', '{}'::jsonb),
    'active', v_period_id, v_template.id,
    coalesce(v_template.configuration->'reward', '{}'::jsonb)
  from public.profiles c
  where c.id = any(p_creator_ids)
    and c.role = 'creator'
    and c.active is true
    and (public.is_admin() or c.manager_id = v_manager_id);

  get diagnostics v_creator_count = row_count;
  if v_creator_count <> cardinality(p_creator_ids) then
    raise exception 'No fue posible asignar todos los planes. No se guardó ningún cambio.';
  end if;

  return v_period_id;
end;
$$;

revoke all on function public.gx_create_creator_work_plan_period(text,date,date,uuid,uuid[]) from public;
grant execute on function public.gx_create_creator_work_plan_period(text,date,date,uuid,uuid[]) to authenticated;

commit;
