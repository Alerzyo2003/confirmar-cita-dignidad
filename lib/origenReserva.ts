// De qué página, y si desde un anuncio de Meta, llega cada hora pedida por la web.
// Se guarda en citas.origen y AureoDent lo usa para medir la publicidad (Reportes → Publicidad).

export type PaginaReserva = 'agendar' | 'fonasa'

const REDES_META = ['meta', 'facebook', 'instagram', 'fb', 'ig']

// Solo cuenta como anuncio si el link trae nuestra marca (?utm_source=meta).
// El fbclid no sirve: Facebook también lo agrega a los links que no son pagados.
export function vieneDeMeta(busqueda: string): boolean {
  return REDES_META.includes((new URLSearchParams(busqueda).get('utm_source') || '').trim().toLowerCase())
}

// Lo que llega del navegador se reduce a estos cuatro valores; cualquier otra cosa es /agendar normal
export function origenReserva(pagina: unknown, desdeMeta: unknown): string {
  if (pagina === 'fonasa') return desdeMeta === true ? 'fonasa_meta' : 'fonasa_directo'
  return desdeMeta === true ? 'agendar_meta' : 'agendar'
}

// Cuidado al cambiar estos textos: AureoDent y /confirmar reconocen las horas web por "Online" y
// "Agendamiento Online", y el bot clasifica por palabras: con "endodoncia" dejaría de ser una evaluación.
export function motivoReserva(origen: string): string {
  return origen.startsWith('fonasa') ? 'Evaluación Fonasa (Agendamiento Online)' : 'Evaluación (Agendamiento Online)'
}
