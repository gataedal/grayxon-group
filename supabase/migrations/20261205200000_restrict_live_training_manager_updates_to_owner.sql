-- Only the training owner (or an active administrator) may reschedule or cancel LIVE trainings.
-- Audience membership remains a visibility/participation rule, never an ownership grant.
drop policy if exists live_trainings_update_v8 on public.live_trainings;

create policy live_trainings_update_v9
on public.live_trainings
for update
to authenticated
using (
  public.live_training_is_admin(auth.uid())
  or (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'manager'
        and p.active = true
    )
    and created_by = auth.uid()
  )
)
with check (
  public.live_training_is_admin(auth.uid())
  or (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'manager'
        and p.active = true
    )
    and created_by = auth.uid()
  )
);
