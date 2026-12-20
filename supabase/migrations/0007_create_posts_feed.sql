-- SPEC 12 — migración 0007: enum post_type + tablas del feed
-- (posts, post_children, post_photos, reactions, comments).
-- Schema de referencia: ../../07-DB-Schema/opendaycare-database-schema.md
-- Desvío registrado: el enum agrega 'mood' ("Ánimo" del modal) que no existe
-- en el schema de referencia (decisión del spec).

create type public.post_type as enum ('meal', 'nap', 'activity', 'achievement', 'mood', 'announcement', 'photo');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.users (id),
  room_id uuid references public.rooms (id),
  type public.post_type not null,
  title text,
  body text not null,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_children (
  post_id uuid not null references public.posts (id),
  child_id uuid not null references public.children (id),
  primary key (post_id, child_id)
);

create table public.post_photos (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id),
  url text not null,
  width int,
  height int,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id),
  user_id uuid not null references public.users (id),
  type text not null default 'love',
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id),
  author_id uuid not null references public.users (id),
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index posts_published_at_idx on public.posts (published_at desc);
create index posts_room_id_idx on public.posts (room_id);
create index post_children_child_id_idx on public.post_children (child_id);
create index post_photos_post_id_idx on public.post_photos (post_id, position);
create index reactions_post_id_idx on public.reactions (post_id);
create index comments_post_id_idx on public.comments (post_id, created_at);

-- RLS (misma filosofía de SPEC 10/11): select/insert para authenticated en
-- las 5 tablas; delete en reactions restringido al propio usuario (toggle).
alter table public.posts enable row level security;
alter table public.post_children enable row level security;
alter table public.post_photos enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;

create policy "posts_select_authenticated"
  on public.posts for select to authenticated
  using (true);
create policy "posts_insert_authenticated"
  on public.posts for insert to authenticated
  with check (true);

create policy "post_children_select_authenticated"
  on public.post_children for select to authenticated
  using (true);
create policy "post_children_insert_authenticated"
  on public.post_children for insert to authenticated
  with check (true);

create policy "post_photos_select_authenticated"
  on public.post_photos for select to authenticated
  using (true);
create policy "post_photos_insert_authenticated"
  on public.post_photos for insert to authenticated
  with check (true);

create policy "reactions_select_authenticated"
  on public.reactions for select to authenticated
  using (true);
create policy "reactions_insert_authenticated"
  on public.reactions for insert to authenticated
  with check (true);
create policy "reactions_delete_own"
  on public.reactions for delete to authenticated
  using (user_id = auth.uid());

create policy "comments_select_authenticated"
  on public.comments for select to authenticated
  using (true);
create policy "comments_insert_authenticated"
  on public.comments for insert to authenticated
  with check (true);
