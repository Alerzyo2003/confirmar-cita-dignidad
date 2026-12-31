import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { fotoPublica, nombrePublico } from '@/lib/equipo'
import { especialidadesExtraDe } from '@/lib/especialidadesExtra'
import { esProfesionalPublico } from '@/lib/profesionalesOcultos'

// La landing de Fonasa carga las endodoncistas en el servidor, no en el navegador:
// el paciente llega desde un anuncio y ve la lista de inmediato, sin esperar un fetch.
// La disponibilidad sí se pide después, porque cambia a cada rato.

export type Endodoncista = {
  id: string
  user_id: string
  nombre: string
  apellido: string
  /** "Dra. Natalia Álvarez", ver lib/equipo.ts */
  nombrePublico: string
  foto: string | null
}

type FilaProfesional = {
  id: string
  user_id: string
  nombre: string
  apellido: string
  especialidad_id: string | null
}

const sinTildes = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Si algo falla (sin variables de entorno, base caída), devuelve lista vacía y la
// landing muestra el camino por WhatsApp en vez de romperse.
export async function obtenerEndodoncistas(): Promise<Endodoncista[]> {
  try {
    return await consultarEndodoncistas()
  } catch (err) {
    console.error('No se pudieron cargar las endodoncistas:', err)
    return []
  }
}

async function consultarEndodoncistas(): Promise<Endodoncista[]> {
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const [espRes, profRes] = await Promise.all([
    supabaseAdmin.from('especialidades').select('id, nombre'),
    supabaseAdmin.from('profesionales').select('id, user_id, nombre, apellido, especialidad_id').eq('activo', true),
  ])

  if (espRes.error || profRes.error) {
    console.error('No se pudieron cargar las endodoncistas:', espRes.error?.message || profRes.error?.message)
    return []
  }

  const catalogo = espRes.data || []
  // Se busca por nombre y no por un id fijo: si cambia el id en la base, la landing sigue andando
  const endodoncia = catalogo.find((e) => sinTildes(e.nombre).includes('endodon'))
  if (!endodoncia) return []

  return ((profRes.data || []) as FilaProfesional[])
    .filter((p) => {
      if (p.especialidad_id === endodoncia.id) return true
      // Profesionales que atienden endodoncia como área adicional (lib/especialidadesExtra.ts)
      return especialidadesExtraDe(p.nombre, p.apellido, catalogo).some((e) => e.id === endodoncia.id)
    })
    .filter(esProfesionalPublico)
    .map((p) => ({
      id: p.id,
      user_id: p.user_id,
      nombre: p.nombre,
      apellido: p.apellido,
      nombrePublico: nombrePublico(p),
      foto: fotoPublica(p),
    }))
}
