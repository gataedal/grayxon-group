-- Buzón independiente de Grayxon Trabajo.
-- Referencia de la migración aplicada en Supabase el 2026-12-05.
-- No ejecutar manualmente: ya existe en el historial de migraciones del proyecto.
create table public.gx_mailbox_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  status text not null default 'draft' check (status in ('draft','sent')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  unique(id, sender_id)
);

create table public.gx_mailbox_recipients (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  sender_id uuid not null references auth.users(id) on delete restrict,
  recipient_user_id uuid not null references auth.users(id) on delete restrict,
  delivered_at timestamptz not null default now(),
  read_at timestamptz,
  unique(message_id, recipient_user_id),
  foreign key (message_id, sender_id) references public.gx_mailbox_messages(id, sender_id) on delete cascade
);

create table public.gx_mailbox_files (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.gx_mailbox_messages(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 104857600),
  created_at timestamptz not null default now()
);

create index gx_mailbox_recipients_user_unread_idx
  on public.gx_mailbox_recipients(recipient_user_id, read_at, delivered_at desc);
create index gx_mailbox_messages_sender_created_idx
  on public.gx_mailbox_messages(sender_id, created_at desc);
create index gx_mailbox_files_message_idx
  on public.gx_mailbox_files(message_id);

alter table public.gx_mailbox_messages enable row level security;
alter table public.gx_mailbox_recipients enable row level security;
alter table public.gx_mailbox_files enable row level security;

revoke all on public.gx_mailbox_messages from public, anon, authenticated;
revoke all on public.gx_mailbox_recipients from public, anon, authenticated;
revoke all on public.gx_mailbox_files from public, anon, authenticated;
grant select, insert on public.gx_mailbox_messages to authenticated;
grant update(status, sent_at) on public.gx_mailbox_messages to authenticated;
grant delete on public.gx_mailbox_messages to authenticated;
grant select, insert on public.gx_mailbox_recipients to authenticated;
grant update(read_at) on public.gx_mailbox_recipients to authenticated;
grant select, insert on public.gx_mailbox_files to authenticated;

create policy gx_mailbox_messages_select_related
on public.gx_mailbox_messages for select to authenticated
using (
  sender_id = (select auth.uid())
  or (status = 'sent' and exists (
    select 1 from public.gx_mailbox_recipients r
    where r.message_id = public.gx_mailbox_messages.id
      and r.recipient_user_id = (select auth.uid())
  ))
);

create policy gx_mailbox_messages_insert_authorized
on public.gx_mailbox_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and (public.is_admin() or public.is_manager())
);

create policy gx_mailbox_messages_update_sender_status
on public.gx_mailbox_messages for update to authenticated
using (sender_id = (select auth.uid()) and (public.is_admin() or public.is_manager()))
with check (sender_id = (select auth.uid()) and status = 'sent' and sent_at is not null);

create policy gx_mailbox_messages_delete_own_draft
on public.gx_mailbox_messages for delete to authenticated
using (sender_id = (select auth.uid()) and status = 'draft');

create policy gx_mailbox_recipients_select_related
on public.gx_mailbox_recipients for select to authenticated
using (recipient_user_id = (select auth.uid()) or sender_id = (select auth.uid()));

create policy gx_mailbox_recipients_insert_authorized
on public.gx_mailbox_recipients for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.gx_mailbox_messages m
    where m.id = message_id
      and m.sender_id = (select auth.uid())
      and m.status = 'draft'
  )
  and exists (
    select 1 from public.profiles p
    where p.id = recipient_user_id
      and p.role = 'creator'
      and p.active is true
      and (
        public.is_admin()
        or (public.is_manager() and p.manager_id = public.current_manager_id())
      )
  )
);

create policy gx_mailbox_recipients_update_own_read
on public.gx_mailbox_recipients for update to authenticated
using (recipient_user_id = (select auth.uid()))
with check (recipient_user_id = (select auth.uid()));

create policy gx_mailbox_files_select_related
on public.gx_mailbox_files for select to authenticated
using (
  uploaded_by = (select auth.uid())
  or exists (
    select 1 from public.gx_mailbox_recipients r
    join public.gx_mailbox_messages m on m.id = r.message_id
    where r.message_id = gx_mailbox_files.message_id
      and r.recipient_user_id = (select auth.uid())
      and m.status = 'sent'
  )
);

create policy gx_mailbox_files_insert_sender_draft
on public.gx_mailbox_files for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and exists (
    select 1 from public.gx_mailbox_messages m
    where m.id = message_id and m.sender_id = (select auth.uid()) and m.status = 'draft'
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gx-mailbox-files',
  'gx-mailbox-files',
  false,
  104857600,
  null
);

create policy gx_mailbox_storage_select_related
on storage.objects for select to authenticated
using (
  bucket_id = 'gx-mailbox-files'
  and exists (
    select 1 from public.gx_mailbox_files f
    join public.gx_mailbox_messages m on m.id = f.message_id
    where f.storage_path = name
      and (
        m.sender_id = (select auth.uid())
        or (m.status = 'sent' and exists (
          select 1 from public.gx_mailbox_recipients r
          where r.message_id = m.id and r.recipient_user_id = (select auth.uid())
        ))
      )
  )
);

create policy gx_mailbox_storage_insert_sender_draft
on storage.objects for insert to authenticated
with check (
  bucket_id = 'gx-mailbox-files'
  and exists (
    select 1 from public.gx_mailbox_messages m
    where m.id = ((storage.foldername(name))[1])::uuid
      and m.sender_id = (select auth.uid())
      and m.status = 'draft'
  )
);

-- No se crean políticas UPDATE/DELETE para creadores ni se modifican
-- profiles, managers, teams, notifications, gx_tasks o gx_creator_deliveries.


-- Limpieza limitada: el remitente solo puede borrar objetos de su propio
-- borrador, usando la Storage API (nunca DELETE directo sobre storage.objects).
create policy gx_mailbox_storage_delete_own_draft
on storage.objects for delete to authenticated
using (
  bucket_id = 'gx-mailbox-files'
  and exists (
    select 1 from public.gx_mailbox_messages m
    where m.id = ((storage.foldername(name))[1])::uuid
      and m.sender_id = (select auth.uid())
      and m.status = 'draft'
  )
);
