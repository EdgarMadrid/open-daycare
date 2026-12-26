-- SPEC 13 — migración 0010: duración de siesta en posts + tabla daily_summaries.
-- La duración vive en posts (decisión del spec): la siesta es un post más con
-- dato extra. daily_summaries guarda ánimo + highlights (jsonb) por niño/día,
-- upsert editable vía unique (child_id, summary_date).

alter table public.posts add column duration_minutes int;

alter table public.posts add constraint posts_duration_check
  check (duration_minutes is null or (type = 'nap' and duration_minutes between 0 and 1440));

create table public.daily_summaries (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id),
  summary_date date not null,
  mood text,
  highlights jsonb not null default '[]',
  created_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (child_id, summary_date)
);

create index daily_summaries_child_id_idx on public.daily_summaries (child_id, summary_date);

-- Helpers (patrón de 0005: security definer para evitar recursión en users).
create schema if not exists private;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users
    where id = (select auth.uid()) and role in ('staff', 'admin')
  )
$$;

revoke execute on function private.is_staff() from PUBLIC, anon, service_role;
grant execute on function private.is_staff() to authenticated;

-- RLS: el resumen es dato sensible del niño. Lectura: usuarios de la guardería,
-- pero los padres solo los hijos de parent_children. Escritura: solo staff/admin.
alter table public.daily_summaries enable row level security;

create policy "daily_summaries_select_same_daycare"
  on public.daily_summaries for select to authenticated
  using (
    exists (
      select 1
      from public.children c
      join public.rooms r on r.id = c.room_id
      where c.id = child_id
        and r.daycare_id = (select private.current_daycare_id())
        and (
          (select private.is_staff())
          or exists (
            select 1 from public.parent_children pc
            where pc.child_id = child_id and pc.parent_id = (select auth.uid())
          )
        )
    )
  );

create policy "daily_summaries_insert_staff"
  on public.daily_summaries for insert to authenticated
  with check (
    (select private.is_staff())
    and exists (
      select 1
      from public.children c
      join public.rooms r on r.id = c.room_id
      where c.id = child_id
        and r.daycare_id = (select private.current_daycare_id())
    )
  );

create policy "daily_summaries_update_staff"
  on public.daily_summaries for update to authenticated
  using (
    (select private.is_staff())
    and exists (
      select 1
      from public.children c
      join public.rooms r on r.id = c.room_id
      where c.id = child_id
        and r.daycare_id = (select private.current_daycare_id())
    )
  )
  with check (
    (select private.is_staff())
    and exists (
      select 1
      from public.children c
      join public.rooms r on r.id = c.room_id
      where c.id = child_id
        and r.daycare_id = (select private.current_daycare_id())
    )
  );

create policy "daily_summaries_delete_staff"
  on public.daily_summaries for delete to authenticated
  using (
    (select private.is_staff())
    and exists (
      select 1
      from public.children c
      join public.rooms r on r.id = c.room_id
      where c.id = child_id
        and r.daycare_id = (select private.current_daycare_id())
    )
  );

-- updated_at automático (mismo patrón que el resto de tablas).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists daily_summaries_updated_at on public.daily_summaries;
create trigger daily_summaries_updated_at
  before update on public.daily_summaries
  for each row execute function public.set_updated_at();
