-- Actualización de destinatarios del Buzón:
-- Admin puede enviar a cualquier perfil activo (admin, manager o creator).
-- Manager conserva el alcance limitado a sus creadores asignados.
drop policy if exists gx_mailbox_recipients_insert_authorized on public.gx_mailbox_recipients;
create policy gx_mailbox_recipients_insert_authorized
on public.gx_mailbox_recipients
for insert
to authenticated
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
      and p.active is true
      and (
        public.is_admin()
        or (
          public.is_manager()
          and p.role = 'creator'
          and p.manager_id = public.current_manager_id()
        )
      )
  )
);
