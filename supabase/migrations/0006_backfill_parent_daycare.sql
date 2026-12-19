-- Backfill: padres creados antes del fix no tienen daycare_id (activate route
-- no lo enviaba en raw_user_meta_data). Se deduce del room del niño vinculado.

update public.users u
set daycare_id = link.daycare_id
from (
  select pc.parent_id, r.daycare_id
  from public.parent_children pc
  join public.children c on c.id = pc.child_id
  join public.rooms r on r.id = c.room_id
  group by pc.parent_id, r.daycare_id
) link
where u.id = link.parent_id and u.daycare_id is null;
