-- Consulta pública limitada: devuelve únicamente el estado de una solicitud.
create or replace function public.get_public_solicitud_status(p_request_code text)
returns table (
  request_code text,
  status text,
  status_updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select s.request_code, s.status, s.status_updated_at
  from public.solicitudes as s
  where s.request_code = upper(trim(p_request_code))
  limit 1;
$$;

revoke all on function public.get_public_solicitud_status(text) from public;
grant execute on function public.get_public_solicitud_status(text) to anon, authenticated;
