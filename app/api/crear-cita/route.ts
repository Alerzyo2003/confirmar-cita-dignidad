import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { buscarPacientePorRut, rutParaGuardar } from '@/lib/rutPacientes'


export async function POST(req: Request) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { pacienteId, pacienteNuevo, profesionalId, fecha, hora, esOtroDocumento } = await req.json()

    // Verificamos que envíen al menos un ID existente o los datos del paciente nuevo
    if ((!pacienteId && !pacienteNuevo) || !profesionalId || !fecha || !hora) {
      return NextResponse.json({ error: 'Faltan datos obligatorios' }, { status: 400 })
    }

    let finalPacienteId = pacienteId;

    // 🛑 1. SI ES PACIENTE NUEVO, LO CREAMOS PRIMERO
    if (!finalPacienteId && pacienteNuevo) {
       const emailNuevo = String(pacienteNuevo.email || '').trim().toLowerCase()
       if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailNuevo)) {
         return NextResponse.json({ error: 'Ingresa un correo electrónico válido.' }, { status: 400 })
       }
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
               email: emailNuevo,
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

    return NextResponse.json({ success: true, cita: data })

  } catch (error: any) {
    console.error("Error al agendar:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
