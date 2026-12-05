-- Buzón: crear notificaciones internas y push al confirmar un envío.
-- Se dispara únicamente en la transición draft/otro estado -> sent.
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
      'Nuevo archivo en el Buzón',
      'Te han enviado: ' || new.title,
      'mailbox',
      new.id::text
    from public.gx_mailbox_recipients r
    where r.message_id = new.id
      and r.recipient_user_id <> new.sender_id;
  end if;
  return new;
end;
$function$;

revoke all on function public.gx_mailbox_notify_recipients_on_send() from public, anon, authenticated;

drop trigger if exists trg_gx_mailbox_notify_recipients_on_send on public.gx_mailbox_messages;
create trigger trg_gx_mailbox_notify_recipients_on_send
after update of status on public.gx_mailbox_messages
for each row
when (new.status = 'sent' and old.status is distinct from 'sent')
execute function public.gx_mailbox_notify_recipients_on_send();
