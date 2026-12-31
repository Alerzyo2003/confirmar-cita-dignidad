// Elementos de marca compartidos por la página de inicio y la 404 (mismos colores que /agendar)
import type { ReactNode } from 'react'

export const NAVY = '#071B3A'
export const AMBER = '#FDB92B'
export const TEAL = '#0A9BB8'
export const GREEN = '#6B9A2A'
export const MAGENTA = '#B01C48'

export const WHATSAPP_CLINICA = '56966467641'
export const WHATSAPP_CLINICA_LABEL = '+56 9 6646 7641'
export const DIRECCION = 'Av. Venancia Leiva 1871, La Pintana'
export const MAPA_URL = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Avenida Venancia Leiva 1871, La Pintana, Chile')

export const enlaceWhatsApp = (mensaje = 'Hola, quiero hacer una consulta en Clínica Dignidad') =>
  `https://wa.me/${WHATSAPP_CLINICA}?text=${encodeURIComponent(mensaje)}`

// El asistente que agenda solo vive en OTRO número, distinto al de recepción.
// Se mantienen separados a propósito: lo que es una consulta para una persona
// tiene que seguir llegando a recepción, no al asistente.
export const WHATSAPP_BOT = '56932715789'
export const WHATSAPP_BOT_LABEL = '+56 9 3271 5789'

export const enlaceBot = (mensaje = 'Hola, quiero agendar una hora') =>
  `https://wa.me/${WHATSAPP_BOT}?text=${encodeURIComponent(mensaje)}`

// Botón para agendar con el asistente. Se usa cuando el formulario no le sirve
// al paciente: no quedan horas, no encuentra a su profesional, o prefiere
// escribir. Verde de WhatsApp para que se lea como "otro camino" y no compita
// con el botón principal de la página.
export function BotonAgendarPorWhatsApp({
  mensaje,
  texto = 'Agendar por WhatsApp',
  className = '',
}: {
  mensaje?: string
  texto?: string
  className?: string
}) {
  return (
    <a
      href={enlaceBot(mensaje)}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center justify-center gap-2 rounded-[18px] bg-[#25D366] px-5 py-3.5 text-[14px] font-black text-white transition hover:brightness-95 ${className}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="currentColor">
        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.17 8.17 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.69 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.74 2.65 4.21 3.72.59.25 1.05.4 1.4.52.59.18 1.13.16 1.55.1.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.11-.22-.17-.47-.29Z" />
      </svg>
      {texto}
    </a>
  )
}

export function BrandBar() {
  return (
    <div className="flex h-[4px] w-full overflow-hidden" aria-hidden="true">
      {[GREEN, TEAL, AMBER, MAGENTA].map(color => <span key={color} className="flex-1" style={{ backgroundColor: color }} />)}
    </div>
  )
}

// Fondo con la imagen de la clínica, igual que en /agendar.
// `centrado` es para las páginas de tarjeta ancha (como /fonasa), donde dejar
// la tarjeta pegada a la derecha se ve desbalanceado en pantallas grandes.
export function FondoClinica({
  children,
  imagen = '/fondo-agendar.webp',
  centrado = false,
}: {
  children: ReactNode
  imagen?: string
  centrado?: boolean
}) {
  return (
    <main className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#071B3A]">
      <div aria-hidden="true" className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url('${imagen}')` }} />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[#071B3A]/[0.22]" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0"
        style={{ background: 'linear-gradient(90deg, rgba(7,27,58,0.35) 0%, rgba(7,27,58,0.06) 50%, rgba(7,27,58,0.2) 100%)' }} />
      <div
        className={`relative z-10 flex min-h-[100dvh] w-full items-center justify-center p-3 sm:p-5 lg:p-7 ${centrado ? '' : 'lg:justify-end'}`}
      >
        {children}
      </div>
    </main>
  )
}

export function Tarjeta({ children }: { children: ReactNode }) {
  return (
    <section className="w-full max-w-[540px] overflow-hidden rounded-[28px] bg-[#F6F9FD] shadow-[0_28px_90px_-25px_rgba(7,27,58,0.65)] ring-1 ring-white/50">
      <BrandBar />
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  )
}

export function Encabezado({ titulo, bajada, icono }: { titulo: string; bajada?: ReactNode; icono?: ReactNode }) {
  return (
    <div className="mb-5 rounded-[22px] bg-[#071B3A] px-5 py-5 shadow-[0_16px_35px_-22px_rgba(7,27,58,0.8)]">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#22B3CF]">DIGNIDAD · Centro Médico y Dental</p>
          <h1 className="mt-1 text-[25px] font-black leading-tight tracking-tight text-white">{titulo}</h1>
          {bajada && <div className="mt-2 text-[13px] font-semibold leading-relaxed text-white/75">{bajada}</div>}
        </div>
        {icono && <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 sm:flex">{icono}</div>}
      </div>
    </div>
  )
}

export function PieClinica() {
  return (
    <p className="mt-5 text-center text-[11px] font-semibold text-slate-400">
      Centro Médico y Dental Dignidad SpA · Que sonreír sea costumbre
      <br />
      <a href="/privacidad" className="underline underline-offset-2 hover:text-[#0A9BB8]">Aviso de privacidad</a>
    </p>
  )
}
