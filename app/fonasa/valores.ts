// ──────────────────────────────────────────────────────────────────────────────
// VALORES DEL BONO PAD DE ENDODONCIA  (app/fonasa)
//
// Son valores establecidos por Fonasa, no precios de la clínica: por eso se
// pueden publicar. El paciente paga el copago; el resto lo paga Fonasa
// directamente a la clínica.
//
// Arancel Fonasa 2026 (verificado en fonasa.gob.cl):
//   2503004 unirradicular  · total $133.420 · copago $80.050
//   2503005 birradicular   · total $167.290 · copago $100.370
//   2503006 multirradicular· total $184.200 · copago $110.520
//
// Fonasa actualiza el arancel cada año: revisar estos montos en enero. Si se
// ponen todos los copagos en null, la sección de precios desaparece sola y la
// página vuelve a hablar solo del convenio.
// ──────────────────────────────────────────────────────────────────────────────

export type ValorFonasa = {
  /** Cómo lo entiende el paciente, no el código */
  etiqueta: string
  /** Qué dientes son, en palabras simples */
  detalle: string
  /** Código del arancel */
  codigo: string
  /** Lo que paga el paciente. null = no se publica */
  copago: number | null
  /** Valor total de la prestación (lo que cubre entre el paciente y Fonasa) */
  total: number | null
}

export const VALORES_FONASA: ValorFonasa[] = [
  { etiqueta: 'Dientes de adelante', detalle: 'Incisivos y caninos (una raíz)', codigo: '2503004', copago: 80050, total: 133420 },
  { etiqueta: 'Premolares', detalle: 'Los de la mitad (dos raíces)', codigo: '2503005', copago: 100370, total: 167290 },
  { etiqueta: 'Molares', detalle: 'Las muelas (varias raíces)', codigo: '2503006', copago: 110520, total: 184200 },
]

export const NOTA_VALORES =
  'Copagos del arancel Fonasa 2026. El bono incluye el examen, las 3 radiografías obligatorias, el tratamiento y la tapadura. Qué tipo de endodoncia necesitas lo determina la endodoncista en la evaluación, que es gratuita.'

export const HAY_VALORES = VALORES_FONASA.some((v) => v.copago !== null)

export const formatearPesos = (monto: number) => '$' + monto.toLocaleString('es-CL')

/** Rango de copagos, para el chat y los textos cortos */
export const RANGO_COPAGO = (() => {
  const montos = VALORES_FONASA.map((v) => v.copago).filter((m): m is number => m !== null)
  if (montos.length === 0) return null
  return { minimo: Math.min(...montos), maximo: Math.max(...montos) }
})()
