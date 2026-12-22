import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { buscarPacientePorDocumento } from '@/lib/rutPacientes'
import { DEMASIADOS_INTENTOS, dentroDelLimite } from '@/lib/limiteIntentos'
import { nombreParcial } from '@/lib/nombreParcial'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Ruta pública: cualquiera puede escribir el RUT de otra persona. Por eso solo responde si hay ficha y un nombre parcial;
// nunca el nombre completo, teléfono, id, si tiene tratamientos ni por qué está deshabilitada.
export async function POST(req: Request) {
  try {
    const { valor, esOtroDocumento } = await req.json()

    if (typeof valor !== 'string' || !valor.trim()) {
      return NextResponse.json({ error: 'Debes ingresar tu documento' }, { status: 400 })
    }
    if (!(await dentroDelLimite(supabaseAdmin, req, 'buscar', [{ max: 15, segundos: 600 }, { max: 60, segundos: 86400 }]))) {
      return NextResponse.json({ error: DEMASIADOS_INTENTOS }, { status: 429 })
    }

    const ficha = await buscarPacientePorDocumento<{ nombre: string; apellido: string; activo: boolean | null }>(
      supabaseAdmin, valor, !!esOtroDocumento, 'nombre, apellido, activo')

    if (!ficha) return NextResponse.json({ paciente: null })
    return NextResponse.json({ paciente: { nombre: nombreParcial(ficha.nombre, ficha.apellido), activo: ficha.activo !== false } })
  } catch (error) {
    console.error("Error al buscar paciente:", error)
    return NextResponse.json({ error: 'No pudimos buscar tu ficha. Intenta de nuevo.' }, { status: 500 })
  }
}
