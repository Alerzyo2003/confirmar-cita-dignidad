-- De qué página (y si desde un anuncio) llegó cada hora pedida por la web.
-- Valores: agendar, agendar_meta, fonasa_directo, fonasa_meta (ver lib/origenReserva.ts).
-- Vacío = la creó recepción o el bot, o es anterior a este cambio.
alter table public.citas add column if not exists origen text;
comment on column public.citas.origen is 'Página desde la que se pidió la hora online: agendar, agendar_meta, fonasa_directo, fonasa_meta. Vacío si no vino de la web.';

-- Resumen por origen: horas pedidas, asistencia y dinero que entró después.
-- Cada pago cuenta una sola vez, en la última solicitud web del paciente anterior a ese pago.
-- El saldo a favor no se suma: es dinero que ya se contó cuando entró.
create or replace function public.resumen_origen_web(p_desde date, p_hasta date)
returns table (origen text, solicitudes integer, por_aprobar integer, personas integer, asistieron integer, nuevos integer, pagaron integer, pagado numeric, pagado_nuevos numeric)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if public.get_my_rol() is distinct from 'ADMIN' then raise exception 'Solo administración'; end if;
  return query
  with s as (
    select c.id, c.paciente_id, c.origen as org, lower(c.estado) as est, c.estado_confirmacion as conf,
           (c.created_at at time zone 'America/Santiago')::date as dia,
           lead((c.created_at at time zone 'America/Santiago')::date) over (partition by c.paciente_id order by c.created_at, c.id) as dia_sig
      from citas c where c.origen is not null
  ), d as (
    select s.*,
      exists (select 1 from citas a where a.paciente_id = s.paciente_id and lower(a.estado) = 'atendido'
                and a.inicio::date >= s.dia and (s.dia_sig is null or a.inicio::date < s.dia_sig)) as asistio,
      not exists (select 1 from citas a where a.paciente_id = s.paciente_id and lower(a.estado) = 'atendido' and a.inicio::date < s.dia)
        and not exists (select 1 from pagos p where p.paciente_id = s.paciente_id and (p.estado is null or p.estado <> 'Anulado')
                          and (p.fecha_pago at time zone 'America/Santiago')::date < s.dia) as nuevo,
      coalesce((select sum(p.monto) from pagos p where p.paciente_id = s.paciente_id and (p.estado is null or p.estado <> 'Anulado')
                  and p.monto > 0 and lower(coalesce(p.metodo_pago, '')) not like '%saldo%'
                  and (p.fecha_pago at time zone 'America/Santiago')::date >= s.dia
                  and (s.dia_sig is null or (p.fecha_pago at time zone 'America/Santiago')::date < s.dia_sig)), 0) as plata
      from s where s.dia between p_desde and p_hasta
  )
  select d.org, count(*)::int,
         (count(*) filter (where d.conf = 'pendiente' and d.est = 'programada'))::int,
         count(distinct d.paciente_id)::int,
         (count(distinct d.paciente_id) filter (where d.asistio))::int,
         (count(distinct d.paciente_id) filter (where d.nuevo))::int,
         (count(distinct d.paciente_id) filter (where d.plata > 0))::int,
         coalesce(sum(d.plata), 0), coalesce(sum(d.plata) filter (where d.nuevo), 0)
    from d group by d.org;
end $$;
revoke all on function public.resumen_origen_web(date, date) from public, anon;
grant execute on function public.resumen_origen_web(date, date) to authenticated, service_role;

notify pgrst, 'reload schema';
