do $$
begin
  if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='gx_creator_work_plan_periods' and column_name='description') then
    raise exception 'Missing work plan period description';
  end if;
  if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='gx_creator_action_plans' and column_name='missions' and data_type='jsonb') then
    raise exception 'Missing custom missions JSONB';
  end if;
  if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='gx_creator_action_plans' and column_name='description') then
    raise exception 'Missing individual plan description';
  end if;
  if not exists(select 1 from storage.buckets where id='gx-creator-work-plan-files' and public=false) then
    raise exception 'Work plan files bucket must exist and be private';
  end if;
  if not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='gx_create_creator_work_plan_period_v2') then
    raise exception 'Missing v2 work plan creation RPC';
  end if;
  if not has_column_privilege('authenticated','public.gx_creator_action_plans','missions','UPDATE') then
    raise exception 'Authenticated users need scoped UPDATE permission for mission attachment metadata';
  end if;
  if not exists(select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='gx_work_plan_files_read') then
    raise exception 'Missing private work plan file read policy';
  end if;
  if not exists(
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='gx_create_creator_work_plan_period_v2'
      and position('sent_to_creator_at' in pg_get_functiondef(p.oid))>0
  ) then
    raise exception 'New work plans must be published to creator deliveries';
  end if;
  if not exists(
    select 1 from storage.buckets
    where id='gx-creator-work-plan-files'
      and allowed_mime_types @> array['image/jpeg','image/png','image/webp','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']::text[]
  ) then
    raise exception 'Work plan bucket MIME allowlist is incomplete';
  end if;
end $$;
