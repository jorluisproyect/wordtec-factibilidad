-- Wordtec · esquema inicial para solicitudes de factibilidad
-- Ejecutar en Supabase > SQL Editor después de crear el proyecto.

create extension if not exists pgcrypto;

create table if not exists public.staff_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'ceo')),
  created_at timestamptz not null default now()
);

create table if not exists public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique default ('WTC-' || lpad((floor(random() * 900000) + 100000)::int::text, 6, '0')),
  full_name text not null,
  id_number text not null,
  phone text not null,
  email text,
  state text not null,
  municipality text,
  parish text,
  address text not null,
  customer_type text not null check (customer_type in ('Hogar', 'Negocio')),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  id_document_path text,
  status text not null default 'Nueva solicitud' check (status in (
    'Nueva solicitud',
    'En revisión',
    'Factible',
    'No factible',
    'Cliente contactado',
    'Instalación programada',
    'Servicio instalado'
  )),
  admin_notes text,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status_updated_at timestamptz not null default now()
);

create table if not exists public.solicitude_status_history (
  id bigint generated always as identity primary key,
  solicitud_id uuid not null references public.solicitudes(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid references auth.users(id),
  changed_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.staff_users
    where user_id = auth.uid()
  );
$$;

create or replace function public.touch_solicitud()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  if new.status is distinct from old.status then
    new.status_updated_at = now();
  end if;
  return new;
end;
$$;

create or replace function public.record_solicitud_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.solicitude_status_history (solicitud_id, previous_status, new_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists solicitudes_touch_solicitud on public.solicitudes;
create trigger solicitudes_touch_solicitud
before update on public.solicitudes
for each row execute function public.touch_solicitud();

drop trigger if exists solicitudes_record_status on public.solicitudes;
create trigger solicitudes_record_status
after update on public.solicitudes
for each row execute function public.record_solicitud_status_change();

alter table public.staff_users enable row level security;
alter table public.solicitudes enable row level security;
alter table public.solicitude_status_history enable row level security;

revoke all on table public.staff_users from anon, authenticated;
revoke all on table public.solicitudes from anon, authenticated;
revoke all on table public.solicitude_status_history from anon, authenticated;

grant usage on schema public to anon, authenticated;
grant insert on table public.solicitudes to anon, authenticated;
grant select, update on table public.solicitudes to authenticated;
grant select on table public.solicitude_status_history to authenticated;
grant execute on function public.is_staff() to authenticated;

drop policy if exists "public can create a request" on public.solicitudes;
create policy "public can create a request"
on public.solicitudes
for insert
to anon, authenticated
with check (
  status = 'Nueva solicitud'
  and admin_notes is null
);

drop policy if exists "staff can view requests" on public.solicitudes;
create policy "staff can view requests"
on public.solicitudes
for select
to authenticated
using (public.is_staff());

drop policy if exists "staff can update requests" on public.solicitudes;
create policy "staff can update requests"
on public.solicitudes
for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

drop policy if exists "staff can view status history" on public.solicitude_status_history;
create policy "staff can view status history"
on public.solicitude_status_history
for select
to authenticated
using (public.is_staff());

-- La foto de cédula debe ir en un bucket privado llamado `cedulas`.
-- La carga pública se hará mediante una función segura, no con una política
-- abierta de Storage. Así evitamos que cualquier visitante pueda listar o
-- descargar documentos de identidad.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cedulas',
  'cedulas',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "staff can view identity documents" on storage.objects;
create policy "staff can view identity documents"
on storage.objects
for select
to authenticated
using (bucket_id = 'cedulas' and public.is_staff());

drop policy if exists "staff can remove identity documents" on storage.objects;
create policy "staff can remove identity documents"
on storage.objects
for delete
to authenticated
using (bucket_id = 'cedulas' and public.is_staff());

-- Después de crear el primer usuario administrador en Supabase Auth,
-- ejecuta, sustituyendo el UUID real:
-- insert into public.staff_users (user_id, role)
-- values ('UUID_DEL_ADMINISTRADOR', 'admin');
