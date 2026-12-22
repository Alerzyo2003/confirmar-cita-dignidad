import { NextResponse, after } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { buscarPacientePorRut, rutParaGuardar } from '@/lib/rutPacientes'
import { EMAIL_VALIDO, enviarAvisoSolicitudPendiente } from '@/lib/correo/solicitudWeb'
import { VERSION_PRIVACIDAD } from '@/lib/privacidad'

export const maxDuration = 60


export async function POST(req: Request) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { pacienteId, pacienteNuevo, profesionalId, fecha, hora, esOtroDocumento, email, aceptaPrivacidad } = await req.json()

    if (aceptaPrivacidad !== true) {
      return NextResponse.json({ error: 'Para agendar debes aceptar el aviso de privacidad. Recarga la página e intenta de nuevo.' }, { status: 400 })
    }

    // Correo opcional: si viene, debe tener formato válido
    const emailIngresado = String(email ?? pacienteNuevo?.email ?? '').trim().toLowerCase()
    if (emailIngresado && !EMAIL_VALIDO.test(emailIngresado)) {
      return NextResponse.json({ error: 'Revisa tu correo: debe tener el formato nombre@dominio.cl' }, { status: 400 })
    }

    // Verificamos que envíen al menos un ID existente o los datos del paciente nuevo
    if ((!pacienteId && !pacienteNuevo) || !profesionalId || !fecha || !hora) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 })
    }

    let finalPacienteId = pacienteId;

    // 🛑 1. SI ES PACIENTE NUEVO, LO CREAMOS PRIMERO
    if (!finalPacienteId && pacienteNuevo) {
       const rutFinal = esOtroDocumento ? pacienteNuevo.rut.trim() : rutParaGuardar(pacienteNuevo.rut.trim());

       // Buscar si el paciente ya existe, aunque su RUT esté guardado con o sin puntos/guion
       const pacienteExistente = esOtroDocumento
         ? (await supabaseAdmin.from('pacientes').select('id').eq('rut', rutFinal).maybeSingle()).data
         : await buscarPacientePorRut<{ id: string }>(supabaseAdmin, rutFinal, 'id');

       if (pacienteExistente) {
           finalPacienteId = pacienteExistente.id;
       } else {
           // Insertar paciente nuevo usando Service Role para ignorar RLS
           const { data: pData, error: pError } = await supabaseAdmin.from('pacientes').insert([{
               nombre: pacienteNuevo.nombre.toUpperCase().trim(),
               apellido: pacienteNuevo.apellido.toUpperCase().trim(),
               rut: rutFinal,
               telefono: pacienteNuevo.telefono,
               email: emailIngresado || null,
               extranjero: esOtroDocumento,
               activo: true
           }]).select('id').single();

           if (pError) {
              console.error("Error BD al insertar paciente:", pError);
              throw new Error("No se pudo registrar al paciente en la base de datos.");
           }
           finalPacienteId = pData.id;
       }
    }

    // Si escribió un correo y su ficha no tenía uno, se guarda (nunca se reemplaza uno existente)
    const { data: ficha } = await supabaseAdmin.from('pacientes').select('nombre, email').eq('id', finalPacienteId).maybeSingle()
    const emailFicha = String(ficha?.email || '').trim().toLowerCase()
    if (emailIngresado && !EMAIL_VALIDO.test(emailFicha)) {
      await supabaseAdmin.from('pacientes').update({ email: emailIngresado }).eq('id', finalPacienteId)
    }
    const emailAviso = emailIngresado || (EMAIL_VALIDO.test(emailFicha) ? emailFicha : '')

    // 2. Armar la hora de inicio exacta
    const inicioTimestamp = `${fecha}T${hora}:00`

    // 3. Calcular la hora de fin (15 minutos para agendamiento online)
    const [h, m] = hora.split(':').map(Number)
    const finDate = new Date(0, 0, 0, h, m + 15)
    const finHora = `${String(finDate.getHours()).padStart(2, '0')}:${String(finDate.getMinutes()).padStart(2, '0')}:00`
    const finTimestamp = `${fecha}T${finHora}`

    // 4. Insertar la cita asignada al paciente final (nuevo o existente)
    const { data, error } = await supabaseAdmin
      .from('citas')
      .insert({
        paciente_id: finalPacienteId,
        profesional_id: profesionalId,
        inicio: inicioTimestamp,
        fin: finTimestamp,
        motivo: 'Evaluación (Agendamiento Online)',
        estado: 'programada',
        estado_confirmacion: 'pendiente' 
      })
      .select()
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

    return NextResponse.json({ success: true, cita: data, correo: emailAviso ? true : false })

  } catch (error: any) {
    console.error("Error al agendar:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
