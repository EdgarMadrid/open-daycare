-- SPEC 14 — migración 0009: tabla activity_events (log inmutable de actividad),
-- triggers que la llenan desde comments/reactions/posts/invitations + backfill.
-- La tabla es read-only para usuarios: solo las funciones security definer insertan.

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  daycare_id uuid not null references public.daycares (id),
  actor_id uuid references public.users (id) on delete set null,
  actor_name text not null,
  type text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index activity_events_daycare_created_idx
  on public.activity_events (daycare_id, created_at desc);

-- Deduplicación idempotente (triggers + backfill comparten source_id).
create unique index activity_events_type_source_idx
  on public.activity_events (type, (payload ->> 'source_id'))
  where payload ? 'source_id';

-- RLS: select para authenticated filtrado por la guardería del usuario.
-- Sin políticas de insert/update/delete para authenticated.
alter table public.activity_events enable row level security;

create policy "activity_select_same_daycare"
  on public.activity_events for select to authenticated
  using (
    daycare_id = (
      select u.daycare_id from public.users u where u.id = auth.uid()
    )
  );

-- Helper de inserción (security definer: bypasea la falta de policies de escritura).
create or replace function public.insert_activity_event(
  p_daycare_id uuid,
  p_actor_id uuid,
  p_actor_name text,
  p_type text,
  p_payload jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.activity_events
    (daycare_id, actor_id, actor_name, type, payload)
  values
    (p_daycare_id, p_actor_id, p_actor_name, p_type, p_payload)
  on conflict (type, (payload ->> 'source_id')) where payload ? 'source_id'
  do nothing;
end;
$$;

-- Trigger comments INSERT → evento 'comment'.
create or replace function public.handle_comment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor record;
  v_post record;
begin
  select u.id, u.daycare_id, u.full_name
    into v_actor
    from public.users u
    where u.id = new.author_id;

  select u.full_name as author_name
    into v_post
    from public.posts p
    join public.users u on u.id = p.author_id
    where p.id = new.post_id;

  perform public.insert_activity_event(
    v_actor.daycare_id,
    v_actor.id,
    v_actor.full_name,
    'comment',
    jsonb_build_object(
      'source_id', new.id,
      'post_id', new.post_id,
      'post_author_name', v_post.author_name
    )
  );
  return new;
end;
$$;

create trigger on_comment_insert_activity
  after insert on public.comments
  for each row execute function public.handle_comment_activity();

-- Trigger reactions INSERT → evento 'reaction'.
create or replace function public.handle_reaction_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor record;
  v_post record;
begin
  select u.id, u.daycare_id, u.full_name
    into v_actor
    from public.users u
    where u.id = new.user_id;

  select u.full_name as author_name
    into v_post
    from public.posts p
    join public.users u on u.id = p.author_id
    where p.id = new.post_id;

  perform public.insert_activity_event(
    v_actor.daycare_id,
    v_actor.id,
    v_actor.full_name,
    'reaction',
    jsonb_build_object(
      'source_id', new.id,
      'post_id', new.post_id,
      'post_author_name', v_post.author_name
    )
  );
  return new;
end;
$$;

create trigger on_reaction_insert_activity
  after insert on public.reactions
  for each row execute function public.handle_reaction_activity();

-- Trigger posts INSERT → evento 'post'.
create or replace function public.handle_post_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor record;
begin
  select u.id, u.daycare_id, u.full_name
    into v_actor
    from public.users u
    where u.id = new.author_id;

  perform public.insert_activity_event(
    v_actor.daycare_id,
    v_actor.id,
    v_actor.full_name,
    'post',
    jsonb_build_object(
      'source_id', new.id,
      'post_type', new.type::text
    )
  );
  return new;
end;
$$;

create trigger on_post_insert_activity
  after insert on public.posts
  for each row execute function public.handle_post_activity();

-- Trigger invitations: transición a 'accepted' → evento 'activation'.
-- El actor es el padre (lookup por email en auth.users; fallback al nombre
-- de la invitación si el usuario aún no existe en public.users).
create or replace function public.handle_invitation_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent record;
  v_child record;
begin
  if old.status is distinct from 'accepted' and new.status = 'accepted' then
    select u.id, u.daycare_id, u.full_name
      into v_parent
      from auth.users au
      join public.users u on u.id = au.id
      where au.email = new.email;

    select c.full_name as child_name,
           r.daycare_id as daycare_id,
           c.id as child_id
      into v_child
      from public.children c
      join public.rooms r on r.id = c.room_id
      where c.id = new.child_id;

    perform public.insert_activity_event(
      v_child.daycare_id,
      v_parent.id,
      coalesce(v_parent.full_name, new.full_name),
      'activation',
      jsonb_build_object(
        'source_id', new.id,
        'child_id', v_child.child_id,
        'child_name', v_child.child_name
      )
    );
  end if;
  return new;
end;
$$;

create trigger on_invitation_accepted_activity
  after update on public.invitations
  for each row execute function public.handle_invitation_activity();

-- Backfill idempotente: eventos históricos desde las filas ya existentes.
-- El índice único (type, payload->>'source_id') hace cada corrida un no-op
-- si ya corrió (o si los triggers ya generaron el evento).

insert into public.activity_events (daycare_id, actor_id, actor_name, type, payload, created_at)
select u.daycare_id,
       u.id,
       u.full_name,
       'comment',
       jsonb_build_object(
         'source_id', c.id,
         'post_id', c.post_id,
         'post_author_name', pu.full_name
       ),
       c.created_at
  from public.comments c
  join public.users u on u.id = c.author_id
  join public.posts p on p.id = c.post_id
  join public.users pu on pu.id = p.author_id
where not exists (
  select 1 from public.activity_events ae
   where ae.type = 'comment' and ae.payload ->> 'source_id' = c.id::text
);

insert into public.activity_events (daycare_id, actor_id, actor_name, type, payload, created_at)
select u.daycare_id,
       u.id,
       u.full_name,
       'reaction',
       jsonb_build_object(
         'source_id', rx.id,
         'post_id', rx.post_id,
         'post_author_name', pu.full_name
       ),
       rx.created_at
  from public.reactions rx
  join public.users u on u.id = rx.user_id
  join public.posts p on p.id = rx.post_id
  join public.users pu on pu.id = p.author_id
where not exists (
  select 1 from public.activity_events ae
   where ae.type = 'reaction' and ae.payload ->> 'source_id' = rx.id::text
);

insert into public.activity_events (daycare_id, actor_id, actor_name, type, payload, created_at)
select u.daycare_id,
       u.id,
       u.full_name,
       'post',
       jsonb_build_object('source_id', p.id, 'post_type', p.type::text),
       p.created_at
  from public.posts p
  join public.users u on u.id = p.author_id
where not exists (
  select 1 from public.activity_events ae
   where ae.type = 'post' and ae.payload ->> 'source_id' = p.id::text
);

insert into public.activity_events (daycare_id, actor_id, actor_name, type, payload, created_at)
select r.daycare_id,
       u.id,
       coalesce(u.full_name, i.full_name),
       'activation',
       jsonb_build_object('source_id', i.id, 'child_id', c.id, 'child_name', c.full_name),
       coalesce(i.accepted_at, i.created_at)
  from public.invitations i
  join public.children c on c.id = i.child_id
  join public.rooms r on r.id = c.room_id
  left join auth.users au on au.email = i.email
  left join public.users u on u.id = au.id
where i.status = 'accepted'
  and not exists (
    select 1 from public.activity_events ae
     where ae.type = 'activation' and ae.payload ->> 'source_id' = i.id::text
  );
