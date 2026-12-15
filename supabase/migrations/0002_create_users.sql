-- SPEC 09 — migración 0002: enums user_role/user_status + tabla users (perfil de auth.users).
-- Schema de referencia: ../07-DB-Schema/opendaycare-database-schema.md

create type public.user_role as enum ('staff', 'parent', 'admin');
create type public.user_status as enum ('pending', 'active');

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  daycare_id uuid references public.daycares (id),
  role public.user_role not null,
  status public.user_status not null default 'active',
  full_name text not null,
  avatar_url text,
  notify_on_post boolean not null default true,
  daily_summary_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trigger de perfil: crea la fila en public.users al crear un usuario en auth.users.
-- SECURITY DEFINER para escribir desde el flujo de auth; search_path vacío
-- (recomendación de Supabase) para evitar hijacking de la función.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, daycare_id, role, full_name)
  values (
    new.id,
    (new.raw_user_meta_data ->> 'daycare_id')::uuid,
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'parent'),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS de fila propia. Lo granular por rol (staff vs parent) llega con rooms/children.
alter table public.users enable row level security;

create policy "users_select_own"
  on public.users for select to authenticated
  using (id = auth.uid());

create policy "users_update_own"
  on public.users for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
