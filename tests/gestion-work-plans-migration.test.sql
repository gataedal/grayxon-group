do $$
declare
  v_count integer;
  v_rpc regprocedure := to_regprocedure('public.gx_create_creator_work_plan_period(text,date,date,uuid,uuid[])');
begin
  if to_regclass('public.gx_creator_work_plan_periods') is null
     or to_regclass('public.gx_creator_work_plan_templates') is null then
    raise exception 'Faltan tablas de periodos o plantillas.';
  end if;

  select count(*) into v_count
  from information_schema.columns
  where table_schema='public' and table_name='gx_creator_action_plans'
    and column_name in ('period_id','template_id','reward');
  if v_count <> 3 then raise exception 'Faltan columnas en gx_creator_action_plans.'; end if;

  if (select count(*) from pg_policies
      where schemaname='public'
        and tablename in ('gx_creator_work_plan_periods','gx_creator_work_plan_templates')) <> 8 then
    raise exception 'El conjunto de políticas RLS no coincide con las 8 esperadas.';
  end if;

  if not (select relrowsecurity from pg_class where oid='public.gx_creator_work_plan_periods'::regclass)
     or not (select relrowsecurity from pg_class where oid='public.gx_creator_work_plan_templates'::regclass) then
    raise exception 'RLS no está habilitado en ambas tablas.';
  end if;

  select count(*) into v_count
  from pg_trigger t
  join pg_class c on c.oid=t.tgrelid
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and not t.tgisinternal
    and t.tgname in ('gx_validate_creator_work_plan_period','gx_validate_creator_action_plan_period');
  if v_count <> 2 then raise exception 'Faltan triggers de validación.'; end if;

  if v_rpc is null then raise exception 'No existe la función RPC de creación de periodos.'; end if;
  if (select prosecdef from pg_proc where oid=v_rpc) then
    raise exception 'La RPC no debe ejecutarse como SECURITY DEFINER.';
  end if;
  if not has_function_privilege('authenticated', v_rpc, 'EXECUTE')
     or has_function_privilege('anon', v_rpc, 'EXECUTE') then
    raise exception 'Los permisos de ejecución de la RPC no son correctos.';
  end if;

  if not exists (select 1 from pg_indexes
    where schemaname='public' and indexname='gx_creator_action_plans_period_creator_uidx') then
    raise exception 'Falta el índice único por periodo y creador.';
  end if;
end $$;

select 'Work plans migration checks passed.' as result;
