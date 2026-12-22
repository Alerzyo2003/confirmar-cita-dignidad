-- Límite de intentos de la agenda online (para que no se puedan probar muchos RUT seguidos). Solo la usa el servidor.
create table public.agenda_intentos (
  clave text primary key,          -- código de la IP (no permite recuperarla), acción y período
  desde timestamptz not null default now(),
  intentos integer not null default 1
);
create index agenda_intentos_desde_idx on public.agenda_intentos (desde);
alter table public.agenda_intentos enable row level security;
revoke all on public.agenda_intentos from anon, authenticated;

create or replace function public.agenda_permitir(p_clave text, p_max integer, p_segundos integer) returns boolean
language plpgsql security definer set search_path = public as $f$
declare v_intentos integer;
begin
  insert into agenda_intentos as a (clave) values (left(p_clave, 200))
  on conflict (clave) do update
    set intentos = case when a.desde < now() - make_interval(secs => p_segundos) then 1 else a.intentos + 1 end,
        desde    = case when a.desde < now() - make_interval(secs => p_segundos) then now() else a.desde end
  returning intentos into v_intentos;
  if random() < 0.02 then delete from agenda_intentos where desde < now() - interval '2 days'; end if;
  return v_intentos <= p_max;
end $f$;
revoke all on function public.agenda_permitir(text, integer, integer) from public, anon, authenticated;
grant execute on function public.agenda_permitir(text, integer, integer) to service_role;
