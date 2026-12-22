// "ANA MARÍA", "PÉREZ SOTO" → "Ana P.": le basta al paciente para reconocerse, sin entregar su nombre a quien solo tiene su RUT
export function nombreParcial(nombre?: string | null, apellido?: string | null) {
  const n = (nombre || '').trim().split(/\s+/)[0] || ''
  const a = (apellido || '').trim()[0] || ''
  const bonito = n ? n.charAt(0).toUpperCase() + n.slice(1).toLowerCase() : 'Paciente'
  return a ? `${bonito} ${a.toUpperCase()}.` : bonito
}
