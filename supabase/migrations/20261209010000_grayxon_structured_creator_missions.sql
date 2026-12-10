-- Grayxon Missions: structured plans, independent creator assignments, progress history,
-- and mission delivery through the existing mailbox.
-- This migration is additive: legacy missions and progress remain readable.

alter table public.missions
  add column if not exists mission_group_id uuid,
  add column if not exists mission_data jsonb not null default '{}'::jsonb;

alter table public.missions
  drop constraint if exists missions_mission_data_object_check;
alter table public.missions
  add constraint missions_mission_data_object_check
  check (jsonb_typeof(mission_data) = 'object');

create index if not exists missions_mission_group_id_idx
  on public.missions (mission_group_id)
  where mission_group_id is not null;

alter table public.mission_progress
  add column if not exists metric_values jsonb not null default '{}'::jsonb,
  add column if not exists checklist_values jsonb not null default '{}'::jsonb;

alter table public.mission_progress
  drop constraint if exists mission_progress_metric_values_object_check;
alter table public.mission_progress
  add constraint mission_progress_metric_values_object_check
  check (jsonb_typeof(metric_values) = 'object');

alter table public.mission_progress
  drop constraint if exists mission_progress_checklist_values_object_check;
alter table public.mission_progress
  add constraint mission_progress_checklist_values_object_check
  check (jsonb_typeof(checklist_values) = 'object');

create table if not exists public.mission_progress_history (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  changed_by uuid not null references auth.users(id),
  old_value numeric,
  new_value numeric not null default 0,
  old_completed boolean,
  new_completed boolean not null default false,
  old_metric_values jsonb not null default '{}'::jsonb,
  new_metric_values jsonb not null default '{}'::jsonb,
  old_checklist_values jsonb not null default '{}'::jsonb,
  new_checklist_values jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists mission_progress_history_creator_mission_idx
  on public.mission_progress_history (user_id, mission_id, created_at desc);

alter table public.mission_progress_history enable row level security;
revoke all on public.mission_progress_history from anon, public;
grant select, insert on public.mission_progress_history to authenticated;

drop policy if exists mission_progress_history_select_related
  on public.mission_progress_history;
create policy mission_progress_history_select_related
  on public.mission_progress_history
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or exists (
      select 1
      from public.profiles p
      join public.missions m on m.assigned_to = p.id
      where p.id = mission_progress_history.user_id
        and p.role = 'creator'
        and p.manager_id = public.current_manager_id()
        and m.id = mission_progress_history.mission_id
    )
  );

drop policy if exists mission_progress_history_insert_related
  on public.mission_progress_history;
create policy mission_progress_history_insert_related
  on public.mission_progress_history
  for insert to authenticated
  with check (
    changed_by = (select auth.uid())
    and (
      user_id = (select auth.uid())
      or public.is_admin()
      or exists (
        select 1
        from public.profiles p
        join public.missions m on m.assigned_to = p.id
        where p.id = mission_progress_history.user_id
          and p.role = 'creator'
          and p.manager_id = public.current_manager_id()
          and m.id = mission_progress_history.mission_id
      )
    )
  );

drop policy if exists managers_insert_creator_mission_progress
  on public.mission_progress;
create policy managers_insert_creator_mission_progress
  on public.mission_progress
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.profiles p
      join public.missions m on m.assigned_to = p.id
      where p.id = mission_progress.user_id
        and p.role = 'creator'
        and p.manager_id = public.current_manager_id()
        and m.id = mission_progress.mission_id
    )
  );

drop policy if exists managers_update_creator_mission_progress
  on public.mission_progress;
create policy managers_update_creator_mission_progress
  on public.mission_progress
  for update to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      join public.missions m on m.assigned_to = p.id
      where p.id = mission_progress.user_id
        and p.role = 'creator'
        and p.manager_id = public.current_manager_id()
        and m.id = mission_progress.mission_id
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      join public.missions m on m.assigned_to = p.id
      where p.id = mission_progress.user_id
        and p.role = 'creator'
        and p.manager_id = public.current_manager_id()
        and m.id = mission_progress.mission_id
    )
  );

-- Every meaningful progress change is recorded by the same transaction.
-- The function runs as the caller so the history table's RLS remains enforced.
create or replace function public.gx_record_mission_progress_history()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $function$
begin
  if tg_op = 'INSERT' then
    insert into public.mission_progress_history (
      mission_id, user_id, changed_by,
      old_value, new_value, old_completed, new_completed,
      old_metric_values, new_metric_values,
      old_checklist_values, new_checklist_values
    ) values (
      new.mission_id, new.user_id, (select auth.uid()),
      null, new.value, null, new.completed,
      '{}'::jsonb, coalesce(new.metric_values, '{}'::jsonb),
      '{}'::jsonb, coalesce(new.checklist_values, '{}'::jsonb)
    );
    return new;
  end if;

  if row(new.value, new.completed, new.metric_values, new.checklist_values)
     is distinct from
     row(old.value, old.completed, old.metric_values, old.checklist_values) then
    insert into public.mission_progress_history (
      mission_id, user_id, changed_by,
      old_value, new_value, old_completed, new_completed,
      old_metric_values, new_metric_values,
      old_checklist_values, new_checklist_values
    ) values (
      new.mission_id, new.user_id, (select auth.uid()),
      old.value, new.value, old.completed, new.completed,
      coalesce(old.metric_values, '{}'::jsonb),
      coalesce(new.metric_values, '{}'::jsonb),
      coalesce(old.checklist_values, '{}'::jsonb),
      coalesce(new.checklist_values, '{}'::jsonb)
    );
  end if;
  return new;
end;
$function$;

revoke all on function public.gx_record_mission_progress_history()
  from public, anon, authenticated;

drop trigger if exists trg_gx_record_mission_progress_history
  on public.mission_progress;
create trigger trg_gx_record_mission_progress_history
  after insert or update on public.mission_progress
  for each row execute function public.gx_record_mission_progress_history();

-- Reuse the current mailbox for mission delivery without changing file messages.
alter table public.gx_mailbox_messages
  add column if not exists message_type text not null default 'files',
  add column if not exists body text,
  add column if not exists related_mission_id uuid
    references public.missions(id) on delete set null;

alter table public.gx_mailbox_messages
  drop constraint if exists gx_mailbox_messages_message_type_check;
alter table public.gx_mailbox_messages
  add constraint gx_mailbox_messages_message_type_check
  check (message_type in ('files', 'mission'));

create index if not exists gx_mailbox_messages_related_mission_idx
  on public.gx_mailbox_messages (related_mission_id)
  where related_mission_id is not null;

-- A creator may still open a mission that was delivered and later archived.
-- The creator sees it only when following its mailbox deep link; normal lists
-- continue to filter out unpublished missions.
drop policy if exists creators_select_delivered_missions on public.missions;
create policy creators_select_delivered_missions
  on public.missions
  for select to authenticated
  using (
    assigned_to = (select auth.uid())
    and exists (
      select 1
      from public.gx_mailbox_messages mm
      join public.gx_mailbox_recipients mr on mr.message_id = mm.id
      where mm.related_mission_id = missions.id
        and mm.status = 'sent'
        and mm.message_type = 'mission'
        and mr.recipient_user_id = (select auth.uid())
    )
  );

-- Preserve the existing mailbox notification trigger while giving mission
-- deliveries an accurate title and message instead of calling them files.
create or replace function public.gx_mailbox_notify_recipients_on_send()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
begin
  if new.status = 'sent' and old.status is distinct from 'sent' then
    insert into public.notifications (user_id, type, title, message, link_page, link_target)
    select
      r.recipient_user_id,
      'mailbox',
      case when new.message_type = 'mission'
        then 'Nueva misión en Mi bandeja'
        else 'Nuevo archivo en el Buzón'
      end,
      case when new.message_type = 'mission'
        then 'Te han asignado: ' || new.title
        else 'Te han enviado: ' || new.title
      end,
      'mailbox',
      new.id::text
    from public.gx_mailbox_recipients r
    where r.message_id = new.id
      and r.recipient_user_id <> new.sender_id;
  end if;
  return new;
end;
$function$;

revoke all on function public.gx_mailbox_notify_recipients_on_send()
  from public, anon, authenticated;
