-- SPEC 13 (mejora): publicaciones para una o más salas.
-- posts.room_id queda para posts de una sola sala (back-compat); los posts
-- multi-sala van aquí (room_id null + filas post_rooms).
create table public.post_rooms (
  post_id uuid not null references public.posts (id),
  room_id uuid not null references public.rooms (id),
  primary key (post_id, room_id)
);

alter table public.post_rooms enable row level security;

create policy "post_rooms_select_authenticated" on public.post_rooms for select to authenticated using (true);
create policy "post_rooms_insert_authenticated" on public.post_rooms for insert to authenticated with check (true);
