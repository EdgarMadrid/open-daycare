-- SPEC 11 — migración 0004: enums relationship_type / invitation_status
-- + tablas invitations y parent_children.
-- Schema de referencia: ../07-DB-Schema/opendaycare-database-schema.md

create type public.relationship_type as enum ('father', 'mother', 'guardian');

create type public.invitation_status as enum ('pending', 'accepted', 'expired', 'cancelled');

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id),
  invited_by uuid not null references public.users (id),
  full_name text not null,
  email text not null,
  relationship public.relationship_type not null,
  code text not null unique,
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.parent_children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.users (id),
  child_id uuid not null references public.children (id),
  relationship public.relationship_type not null,
  created_at timestamptz not null default now(),
  unique (parent_id, child_id)
);

-- RLS simple (decisión del SPEC 11): lectura/escritura para cualquier usuario
-- autenticado; granularidad por rol/guardería en un spec futuro.
alter table public.invitations enable row level security;
alter table public.parent_children enable row level security;

create policy "invitations_select_authenticated"
  on public.invitations for select to authenticated using (true);
create policy "invitations_insert_authenticated"
  on public.invitations for insert to authenticated with check (true);

create policy "parent_children_select_authenticated"
  on public.parent_children for select to authenticated using (true);
create policy "parent_children_insert_authenticated"
  on public.parent_children for insert to authenticated with check (true);

-- El flujo de activación (SPEC 11) cierra la invitación (accepted/expired).
create policy "invitations_update_authenticated"
  on public.invitations for update to authenticated
  using (true)
  with check (true);

-- Expiración perezosa: marca como expired toda invitación pendiente vencida.
-- SECURITY DEFINER para evaluar now() del Postgres y bypasea RLS al actualizar.
create or replace function public.expire_stale_invitations()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.invitations
  set status = 'expired'
  where status = 'pending' and expires_at < now();
$$;
