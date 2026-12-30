// ──────────────────────────────────────────────────────────────────────────────
// VALORES DE LA LANDING DE FONASA  (app/fonasa)
//
// Mientras `valor` esté en null, la sección de precios NO se muestra: la página
// habla del convenio y de la evaluación gratuita, sin cifras. Apenas completes
// los montos, la sección aparece sola.
//
// Política de la clínica: solo se publican valores establecidos (como los del
// arancel Fonasa). Todo lo demás queda sujeto a la evaluación del profesional.
//
// Referencia de lo que HOY está cargado en el arancel de la clínica, categoría
// "ACCIONES DE ENDODONCIA O TRATAMIENTO DE CONDUCTO" (revisar antes de publicar):
//   Anterior / unirradicular (Fonasa 2503004) ... $122.920  ·  con 3 Rx $133.420
//   Premolar / birradicular  (Fonasa 2503005) ... $157.790  ·  con 3 Rx $167.290
//   Molar / multirradicular  (Fonasa 2503006) ... $173.700  ·  con 3 Rx $184.200
// ──────────────────────────────────────────────────────────────────────────────

export type ValorFonasa = {
  /** Cómo lo entiende el paciente, no el código */
  etiqueta: string
  /** Qué dientes son, en palabras simples */
  detalle: string
  /** Monto en pesos. null = no se publica todavía */
  valor: number | null
  /** Monto incluyendo las radiografías del tratamiento. null = no se publica */
  valorConRx?: number | null
}

export const VALORES_FONASA: ValorFonasa[] = [
  { etiqueta: 'Dientes de adelante', detalle: 'Incisivos y caninos (una raíz)', valor: null, valorConRx: null },
  { etiqueta: 'Premolares', detalle: 'Los de la mitad (dos raíces)', valor: null, valorConRx: null },
  { etiqueta: 'Molares', detalle: 'Las muelas (varias raíces)', valor: null, valorConRx: null },
]

/** Nota al pie de la tabla de valores. Cámbiala si el convenio cambia. */
export const NOTA_VALORES =
  'Valores del arancel Fonasa para tratamiento de conducto. El valor final de tu caso te lo confirma la endodoncista en la evaluación, que es gratuita.'

export const HAY_VALORES = VALORES_FONASA.some((v) => v.valor !== null)

export const formatearPesos = (monto: number) => '$' + monto.toLocaleString('es-CL')
