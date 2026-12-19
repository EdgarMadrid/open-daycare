-- Users RLS: staff/parents pueden leer perfiles básicos de usuarios de la
-- misma guardería (join `parent:users(...)` en perfil del niño).
--
-- Nota: la primera versión usaba una subquery sobre users dentro de la
-- policy → ERROR 42P17 infinite recursion. Se reemplaza por helper
-- SECURITY DEFINER (patrón recomendado por Supabase).

create schema if not exists private;

create or replace function private.current_daycare_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select daycare_id from public.users where id = (select auth.uid())
$$;

revoke execute on function private.current_daycare_id() from PUBLIC, anon, service_role;
grant execute on function private.current_daycare_id() to authenticated;

drop policy if exists "users_select_same_daycare" on public.users;

create policy "users_select_same_daycare"
  on public.users for select to authenticated
  using (daycare_id = (select private.current_daycare_id()));
