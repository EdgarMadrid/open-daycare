-- SPEC 08 — migración 0001: tabla daycares (entidad raíz).
-- Schema de referencia: ../07-DB-Schema/opendaycare-database-schema.md

create table public.daycares (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- RLS desde el día 1. Política mínima temporal de lectura para usuarios
-- autenticados; se afinará cuando exista la tabla users (specs futuros).
alter table public.daycares enable row level security;

create policy "daycares_read_authenticated"
  on public.daycares
  for select
  to authenticated
  using (true);
