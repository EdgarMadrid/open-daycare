-- SPEC 13 — migración 0011 correctiva: arregla la tautología en
-- daily_summaries_select_same_daycare. `pc.child_id = child_id` resolvía al
-- scope interno (pc) y dejaba a cualquier parent con hijo vinculado leer los
-- resúmenes de todos los niños de su guardería. Se califican las columnas
-- contra la tabla target (lección: calificar SIEMPRE en subqueries de policies).
drop policy if exists "daily_summaries_select_same_daycare" on public.daily_summaries;

create policy "daily_summaries_select_same_daycare"
  on public.daily_summaries for select to authenticated
  using (
    exists (
      select 1
      from public.children c
      join public.rooms r on r.id = c.room_id
      where c.id = daily_summaries.child_id
        and r.daycare_id = (select private.current_daycare_id())
        and (
          (select private.is_staff())
          or exists (
            select 1 from public.parent_children pc
            where pc.child_id = daily_summaries.child_id
              and pc.parent_id = (select auth.uid())
          )
        )
    )
  );
