-- Avoid recursive RLS evaluation between mailbox messages and recipients.
create or replace function public.gx_mailbox_is_recipient(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1 from public.gx_mailbox_recipients r
      where r.message_id = p_message_id
        and r.recipient_user_id = (select auth.uid())
    );
$$;
revoke all on function public.gx_mailbox_is_recipient(uuid) from public, anon;
grant execute on function public.gx_mailbox_is_recipient(uuid) to authenticated;

drop policy if exists gx_mailbox_messages_select_related on public.gx_mailbox_messages;
create policy gx_mailbox_messages_select_related
on public.gx_mailbox_messages for select to authenticated
using (
  sender_id = (select auth.uid())
  or (status = 'sent' and public.gx_mailbox_is_recipient(id))
);
