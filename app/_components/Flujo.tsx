// Piezas visuales de los flujos de agendar (/agendar y /fonasa): encabezado azul con
// degradado y curva, pastillas blancas con sombra y botón lima.
import type { ReactNode } from 'react'
import Image from 'next/image'
import { Check, MessageCircle, TriangleAlert } from 'lucide-react'
import { AMBER, NAVY, TEAL } from './Marca'

export const BORDER = '#E3EAF2'
export const LIMA_OSCURO = '#7FBF2E'
export const CIAN = '#22B3CF'
export const CLARO = '#F1F7FD'
export const EASE = [0.22, 1, 0.36, 1] as const

export const AZUL_DEGRADADO = 'linear-gradient(130deg, #061730 0%, #0A2347 42%, #0E3464 72%, #10457F 100%)'
export const SOMBRA_PASTILLA = '0 14px 30px -18px rgba(7,27,58,0.5)'
const BOTON_LIMA = `linear-gradient(135deg, #A3E635 0%, ${LIMA_OSCURO} 100%)`

/** Curva de transición entre el azul y el cuerpo claro */
export function Curva({ color = CLARO, invertida = false }: { color?: string; invertida?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`absolute left-0 h-7 w-full sm:h-11 ${invertida ? 'top-[-1px] rotate-180' : 'bottom-[-1px]'}`}
      viewBox="0 0 1440 72"
      preserveAspectRatio="none"
      fill={color}
    >
      <path d="M0 40 C 240 90, 480 -10, 720 30 S 1200 80, 1440 24 V72 H0 Z" />
    </svg>
  )
}

/** Resplandor y curva de luz del encabezado */
export function LucesEncabezado() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-[480px] w-[480px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(34,179,207,0.35) 0%, rgba(7,27,58,0) 68%)' }}
      />
      <svg aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-full w-[60%]" viewBox="0 0 600 400" preserveAspectRatio="none">
        <path d="M600 0 C 420 60, 330 150, 600 250 V0 Z" fill="rgba(34,179,207,0.10)" />
        <path d="M600 40 C 440 110, 380 190, 600 300" stroke="rgba(34,179,207,0.45)" strokeWidth="2" fill="none" />
      </svg>
    </>
  )
}

export function LogoDignidad() {
  return (
    <div className="flex items-center gap-2.5 sm:gap-3">
      <Image src="/logo-dignidad-simbolo.webp" alt="" aria-hidden="true" width={157} height={120} className="h-8 w-auto sm:h-12" />
      <span>
        <span className="block text-[15px] font-black leading-none tracking-tight text-white sm:text-[23px]">DIGNIDAD</span>
        <span className="mt-0.5 block whitespace-nowrap text-[7px] font-extrabold uppercase tracking-[0.1em] text-white/70 sm:mt-1 sm:text-[10px] sm:tracking-[0.18em]">
          Centro Médico y Dental
        </span>
      </span>
    </div>
  )
}

export function IndicadorPasos({ pasos, actual }: { pasos: string[]; actual: number }) {
  return (
    <ol className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      {pasos.map((texto, i) => {
        const hecho = i < actual
        const activo = i === actual
        return (
          <li key={texto} className="flex items-center gap-1.5 sm:gap-2" aria-current={activo ? 'step' : undefined}>
            <span className="flex flex-col items-center gap-1">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-black transition"
                style={
                  hecho
                    ? { backgroundColor: CIAN, color: '#06243A' }
                    : activo
                      ? { backgroundColor: '#fff', color: NAVY, boxShadow: '0 0 0 4px rgba(34,179,207,0.25)' }
                      : { backgroundColor: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.5)' }
                }
              >
                {hecho ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className="hidden whitespace-nowrap text-[9.5px] font-extrabold uppercase tracking-wide sm:block"
                style={{ color: activo ? '#fff' : hecho ? '#8BE0F2' : 'rgba(255,255,255,0.4)' }}
              >
                {texto}
              </span>
            </span>
            {i < pasos.length - 1 && <span className="h-px w-3 bg-white/25 sm:mb-4 sm:w-10" />}
          </li>
        )
      })}
    </ol>
  )
}

export function Aviso({ children, tono = 'info' }: { children: ReactNode; tono?: 'info' | 'alerta' }) {
  const color = tono === 'alerta' ? AMBER : TEAL
  return (
    <p
      className="flex items-start gap-2 rounded-[16px] border px-4 py-3.5 text-[13px] font-semibold leading-relaxed text-[#071B3A]"
      style={{ borderColor: `${color}55`, backgroundColor: `${color}12` }}
    >
      {tono === 'alerta' ? (
        <TriangleAlert size={17} className="mt-0.5 shrink-0" style={{ color }} />
      ) : (
        <MessageCircle size={17} className="mt-0.5 shrink-0" style={{ color }} />
      )}
      <span>{children}</span>
    </p>
  )
}

export function BotonLima({
  children,
  onClick,
  disabled,
  grande = false,
  className = '',
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  grande?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center gap-2.5 rounded-full font-black text-[#0C2000] transition hover:brightness-[1.06] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:brightness-100 ${
        grande ? 'py-3.5 text-[16.5px] sm:py-[18px] sm:text-[20px]' : 'py-3.5 text-[15.5px]'
      } ${className}`}
      style={{ background: BOTON_LIMA, boxShadow: '0 16px 34px -16px rgba(127,191,46,0.95)' }}
    >
      {children}
    </button>
  )
}
