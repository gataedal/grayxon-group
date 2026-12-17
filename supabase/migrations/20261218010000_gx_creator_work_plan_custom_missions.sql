alter table public.gx_creator_work_plan_periods
  add column if not exists description text;

alter table public.gx_creator_action_plans
  add column if not exists description text,
  add column if not exists missions jsonb not null default '[]'::jsonb;

-- The upload flow writes attachment metadata after the private files are stored.
-- Keep this permission column-scoped; do not grant broad plan updates.
grant update (missions) on table public.gx_creator_action_plans to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('gx-creator-work-plan-files','gx-creator-work-plan-files',false,20971520,
  array['image/jpeg','image/png','image/webp','application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel'])
on conflict (id) do update set
  name=excluded.name,
  public=false,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists gx_work_plan_files_read on storage.objects;
create policy gx_work_plan_files_read on storage.objects
for select to authenticated
using (
  bucket_id='gx-creator-work-plan-files'
  and (storage.foldername(name))[1]='periods'
  and exists (
    select 1 from public.gx_creator_action_plans p
    join public.profiles c on c.id=p.creator_user_id
    where p.period_id=((storage.foldername(name))[2])::uuid
      and (c.id=auth.uid() or public.is_admin() or c.manager_id=public.current_manager_id())
  )
);

drop policy if exists gx_work_plan_files_insert on storage.objects;
create policy gx_work_plan_files_insert on storage.objects
for insert to authenticated
with check (
  bucket_id='gx-creator-work-plan-files'
  and (storage.foldername(name))[1]='periods'
  and exists (
    select 1 from public.gx_creator_work_plan_periods p
    where p.id=((storage.foldername(name))[2])::uuid
      and (public.is_admin() or (p.created_by=auth.uid() and p.manager_id=public.current_manager_id()))
  )
);

drop policy if exists gx_work_plan_files_delete on storage.objects;
create policy gx_work_plan_files_delete on storage.objects
for delete to authenticated
using (
  bucket_id='gx-creator-work-plan-files'
  and (storage.foldername(name))[1]='periods'
  and exists (
    select 1 from public.gx_creator_work_plan_periods p
    where p.id=((storage.foldername(name))[2])::uuid
      and (public.is_admin() or (p.created_by=auth.uid() and p.manager_id=public.current_manager_id()))
  )
);

create or replace function public.gx_create_creator_work_plan_period_v2(
  p_name text,
  p_description text,
  p_start_date date,
  p_end_date date,
  p_template_id uuid,
  p_creator_ids uuid[],
  p_objective text,
  p_targets jsonb,
  p_missions jsonb,
  p_reward jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_period_id uuid;
  v_manager_id uuid;
  v_template public.gx_creator_work_plan_templates%rowtype;
  v_creator_count integer;
  v_today date := (now() at time zone 'America/Bogota')::date;
  v_plan_title text;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión para crear un periodo.'; end if;
  if not public.is_admin() then
    v_manager_id := public.current_manager_id();
    if v_manager_id is null then raise exception 'Solo un administrador o manager activo puede crear periodos.'; end if;
  end if;
  if length(btrim(coalesce(p_name,''))) not between 2 and 160 then raise exception 'El nombre del periodo debe tener entre 2 y 160 caracteres.'; end if;
  if p_start_date is null or p_end_date is null or p_end_date<p_start_date or p_start_date<v_today then raise exception 'Define un rango de fechas válido desde hoy o una fecha futura.'; end if;
  if coalesce(cardinality(p_creator_ids),0)=0 then raise exception 'Selecciona al menos un creador.'; end if;
  if cardinality(p_creator_ids)<>(select count(distinct x)::integer from unnest(p_creator_ids) x) then raise exception 'La selección contiene creadores duplicados.'; end if;
  if p_template_id is not null then
    select * into v_template from public.gx_creator_work_plan_templates where id=p_template_id;
    if not found then raise exception 'La plantilla no existe o no está disponible para tu cuenta.'; end if;
  end if;
  if jsonb_typeof(coalesce(p_targets,'{}'::jsonb))<>'object' or jsonb_typeof(coalesce(p_missions,'[]'::jsonb))<>'array' then
    raise exception 'La configuración de objetivos o misiones no es válida.';
  end if;
  select count(*)::integer into v_creator_count from public.profiles c
  where c.id=any(p_creator_ids) and c.role='creator' and c.active is true
    and (public.is_admin() or c.manager_id=v_manager_id);
  if v_creator_count<>cardinality(p_creator_ids) then raise exception 'Uno o más creadores no están activos o no pertenecen a tu equipo.'; end if;

  v_plan_title:=coalesce(nullif(btrim(p_name),''),'Plan de trabajo');
  insert into public.gx_creator_work_plan_periods(name,description,start_date,end_date,status,manager_id,created_by)
  values(btrim(p_name),nullif(btrim(coalesce(p_description,'')),''),p_start_date,p_end_date,
    case when p_start_date=v_today then 'active' else 'scheduled' end,v_manager_id,auth.uid())
  returning id into v_period_id;

  insert into public.gx_creator_action_plans(
    creator_user_id,manager_id,created_by,title,objective,description,start_date,target_date,
    targets,missions,status,period_id,template_id,reward,sent_to_creator_at
  )
  select c.id,c.manager_id,auth.uid(),v_plan_title,
    coalesce(nullif(btrim(p_objective),''),'Plan de trabajo del periodo '||btrim(p_name)),
    nullif(btrim(coalesce(p_description,'')),''),
    p_start_date,p_end_date,coalesce(p_targets,'{}'::jsonb),coalesce(p_missions,'[]'::jsonb),
    'active',v_period_id,p_template_id,
    case when coalesce((p_reward->>'enabled')::boolean,false)
      then coalesce(p_reward,'{}'::jsonb) else jsonb_build_object('enabled',false) end,
    now()
  from public.profiles c
  where c.id=any(p_creator_ids) and c.role='creator' and c.active is true
    and (public.is_admin() or c.manager_id=v_manager_id);
  get diagnostics v_creator_count=row_count;
  if v_creator_count<>cardinality(p_creator_ids) then raise exception 'No fue posible asignar todos los planes. No se guardó ningún cambio.'; end if;
  return v_period_id;
end;
$function$;

revoke all on function public.gx_create_creator_work_plan_period_v2(text,text,date,date,uuid,uuid[],text,jsonb,jsonb,jsonb) from public, anon;
grant execute on function public.gx_create_creator_work_plan_period_v2(text,text,date,date,uuid,uuid[],text,jsonb,jsonb,jsonb) to authenticated;
