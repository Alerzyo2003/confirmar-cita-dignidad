import { NextResponse, after } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { buscarPacientePorDocumento, rutParaGuardar } from '@/lib/rutPacientes'
import { DEMASIADOS_INTENTOS, dentroDelLimite } from '@/lib/limiteIntentos'
import { EMAIL_VALIDO, enviarAvisoSolicitudPendiente } from '@/lib/correo/solicitudWeb'
import { VERSION_PRIVACIDAD } from '@/lib/privacidad'
import { motivoReserva, origenReserva } from '@/lib/origenReserva'

export const maxDuration = 60

// Estados en que una cita futura sigue en pie (cancelada o "no asistió" permiten volver a pedir la hora)
const ESTADOS_VIGENTES = ['programada', 'confirmado_tel', 'reprogramada', 'en_espera']

export async function POST(req: Request) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { documento, pacienteNuevo, profesionalId, fecha, hora, esOtroDocumento, email, aceptaPrivacidad, pagina, desdeMeta } = await req.json()
    const origen = origenReserva(pagina, desdeMeta)

    if (aceptaPrivacidad !== true) {
      return NextResponse.json({ error: 'Para agendar debes aceptar el aviso de privacidad. Recarga la página e intenta de nuevo.' }, { status: 400 })
    }

    // Correo opcional: si viene, debe tener formato válido
    const emailIngresado = String(email ?? pacienteNuevo?.email ?? '').trim().toLowerCase()
    if (emailIngresado && !EMAIL_VALIDO.test(emailIngresado)) {
      return NextResponse.json({ error: 'Revisa tu correo: debe tener el formato nombre@dominio.cl' }, { status: 400 })
    }

    // El paciente se identifica con su documento; la página nunca recibe el id de una ficha
    const docIngresado = String(pacienteNuevo?.rut ?? documento ?? '').trim()
    if (!docIngresado || !profesionalId || !fecha || !hora) {
      return NextResponse.json({ error: 'Faltan datos obligatorios. Recarga la página e intenta de nuevo.' }, { status: 400 })
    }
    if (!(await dentroDelLimite(supabaseAdmin, req, 'agendar', [{ max: 10, segundos: 3600 }]))) {
      return NextResponse.json({ error: DEMASIADOS_INTENTOS }, { status: 429 })
    }

    const existente = await buscarPacientePorDocumento<{ id: string; activo: boolean | null }>(supabaseAdmin, docIngresado, !!esOtroDocumento, 'id, activo')
    if (existente?.activo === false) {
      return NextResponse.json({ error: 'No pudimos agendar en línea. Escríbenos por WhatsApp y te ayudamos.' }, { status: 403 })
    }
    let finalPacienteId = existente?.id

    // Paciente nuevo: se crea su ficha
    if (!finalPacienteId) {
      if (!pacienteNuevo) {
        return NextResponse.json({ error: 'No encontramos tu ficha. Recarga la página e intenta de nuevo.' }, { status: 400 })
      }
      const { data: pData, error: pError } = await supabaseAdmin.from('pacientes').insert([{
        nombre: pacienteNuevo.nombre.toUpperCase().trim(),
        apellido: pacienteNuevo.apellido.toUpperCase().trim(),
        rut: esOtroDocumento ? docIngresado : rutParaGuardar(docIngresado),
        telefono: pacienteNuevo.telefono,
        email: emailIngresado || null,
        extranjero: esOtroDocumento,
        activo: true
      }]).select('id').single();

      if (pError) {
        console.error("Error BD al insertar paciente:", pError);
        throw new Error("No se pudo registrar al paciente en la base de datos.");
      }
      finalPacienteId = pData.id as string;
    }

    // El correo que escribe alguien con ficha NO se guarda en ella: podría ser otra persona usando su RUT.
    // Queda en la cita (correo_web) y pasa a la ficha solo cuando recepción aprueba la hora en AureoDent.
    const { data: ficha } = await supabaseAdmin.from('pacientes').select('nombre, email').eq('id', finalPacienteId).maybeSingle()
    const emailFicha = String(ficha?.email || '').trim().toLowerCase()
    const correoWeb = existente && emailIngresado && emailIngresado !== emailFicha ? emailIngresado : null
    const emailAviso = emailIngresado || (EMAIL_VALIDO.test(emailFicha) ? emailFicha : '')

    // 2. Armar la hora de inicio exacta
    const inicioTimestamp = `${fecha}T${hora}:00`

    // 3. Calcular la hora de fin (15 minutos para agendamiento online)
    const [h, m] = hora.split(':').map(Number)
    const finDate = new Date(0, 0, 0, h, m + 15)
    const finHora = `${String(finDate.getHours()).padStart(2, '0')}:${String(finDate.getMinutes()).padStart(2, '0')}:00`
    const finTimestamp = `${fecha}T${finHora}`

    // Las solicitudes pendientes no ocupan la hora (la página la sigue ofreciendo), así que el paciente puede
    // volver a pedir la misma. Si ya la tiene, se responde igual que siempre pero no se crea otra cita.
    if (existente) {
      const { data: iguales, error: errIguales } = await supabaseAdmin
        .from('citas')
        .select('id, estado_confirmacion, correo_web')
        .eq('paciente_id', finalPacienteId)
        .eq('profesional_id', profesionalId)
        .eq('inicio', inicioTimestamp)
        .in('estado', ESTADOS_VIGENTES)
        .order('created_at')
        .limit(1)
      if (errIguales) console.error('No se pudo revisar si la cita ya existía:', errIguales.message)
      const yaPedida = iguales?.[0]
      if (yaPedida) {
        if (yaPedida.estado_confirmacion === 'pendiente') {
          // Si ahora sí escribió su correo, se guarda en la solicitud que ya estaba
          if (correoWeb && !yaPedida.correo_web) {
            const { error: errCorreo } = await supabaseAdmin.from('citas').update({ correo_web: correoWeb }).eq('id', yaPedida.id).is('correo_web', null)
            if (errCorreo) console.error('No se guardó el correo en la solicitud existente:', errCorreo.message)
          }
          if (emailIngresado) {
            after(async () => {
              const { data: enviados } = await supabaseAdmin.from('correos_enviados').select('id')
                .eq('cita_id', yaPedida.id).eq('para', emailIngresado).eq('tipo', 'solicitud_web').eq('estado', 'enviado').limit(1)
              if (enviados?.length) return
              await enviarAvisoSolicitudPendiente({
                citaId: yaPedida.id, pacienteId: finalPacienteId, email: emailIngresado,
                nombre: ficha?.nombre || '', fecha, hora, profesionalId,
              })
            })
          }
        }
        return NextResponse.json({ success: true, correo: emailAviso ? true : false })
      }
    }

    // 4. Insertar la cita asignada al paciente final (nuevo o existente)
    const { data, error } = await supabaseAdmin
      .from('citas')
      .insert({
        paciente_id: finalPacienteId,
        profesional_id: profesionalId,
        inicio: inicioTimestamp,
        fin: finTimestamp,
        motivo: motivoReserva(origen),
        origen,
        estado: 'programada',
        estado_confirmacion: 'pendiente',
        correo_web: correoWeb
      })
      .select('id')
      .single()

    if (error) {
        console.error("Error BD al insertar cita:", error);
        throw new Error("Ocurrió un error al intentar crear la cita en la agenda.");
    }

    // Respaldo de que aceptó el aviso de privacidad, y qué versión (si falla, no afecta la reserva)
    after(async () => {
      const { error: errAceptacion } = await supabaseAdmin.from('auditoria_clinica').insert({
        accion: 'ACEPTA / AVISO DE PRIVACIDAD',
        tabla: 'citas',
        detalles: `Aceptó el aviso de privacidad (versión ${VERSION_PRIVACIDAD}) al solicitar una hora en la agenda online.`,
        paciente_id: finalPacienteId,
        registro_afectado_id: data.id,
        nombre_usuario: 'Paciente (agenda online)',
      })
      if (errAceptacion) console.error('No se registró la aceptación de privacidad:', errAceptacion.message)
    })

    // Aviso por correo "pendiente de confirmación" (después de responder, no retrasa al paciente)
    if (emailAviso) {
      after(() => enviarAvisoSolicitudPendiente({
        citaId: data.id, pacienteId: finalPacienteId, email: emailAviso,
        nombre: ficha?.nombre || pacienteNuevo?.nombre || '', fecha, hora, profesionalId,
      }))
    }

    // No se devuelve la cita: traía el enlace personal para confirmarla
    return NextResponse.json({ success: true, correo: emailAviso ? true : false })

  } catch (error: any) {
    console.error("Error al agendar:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
