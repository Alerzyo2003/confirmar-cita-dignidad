// Límite de intentos por persona (IP) en las rutas públicas, para que no se puedan probar muchos RUT seguidos.
// Se cuenta en la base de datos (función agenda_permitir) porque en Vercel cada servidor tiene su propia memoria.
// La IP no se guarda: solo un código que no permite recuperarla.
import { createHmac } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

type Limite = { max: number; segundos: number }

export async function dentroDelLimite(supabaseAdmin: SupabaseClient, req: Request, accion: string, limites: Limite[]): Promise<boolean> {
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'sin-ip'
  const codigo = createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY || '').update(ip).digest('hex').slice(0, 32)
  const respuestas = await Promise.all(limites.map(l =>
    supabaseAdmin.rpc('agenda_permitir', { p_clave: `${accion}:${l.segundos}:${codigo}`, p_max: l.max, p_segundos: l.segundos })
  ))
  // Si el contador falla no se impide agendar: queda el error en los registros
  for (const r of respuestas) if (r.error) console.error('Límite de intentos:', r.error.message)
  return respuestas.every(r => r.error || r.data !== false)
}

export const DEMASIADOS_INTENTOS = 'Hiciste muchas búsquedas seguidas. Espera unos minutos e intenta de nuevo, o escríbenos por WhatsApp.'
