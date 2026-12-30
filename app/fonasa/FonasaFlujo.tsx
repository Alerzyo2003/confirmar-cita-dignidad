'use client'

// Flujo completo de la página de Fonasa, pantalla por pantalla:
// información → doctora → datos → fecha y hora → listo.
// Se hace así, y no todo a la vista, porque el paciente llega desde un anuncio:
// primero entiende de qué se trata y recién cuando decide aparecen las opciones.
//
// El aspecto sigue los avisos que hizo la clínica: encabezado azul con degradado
// y curva, pastillas blancas con sombra y botón lima.
//
// El agendamiento usa las mismas APIs que /agendar, así que una hora pedida desde
// acá llega a la agenda igual que cualquier otra: pendiente de validación.

import { useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CalendarCheck2,
  Check,
  Clock,
  Hourglass,
  IdCard,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCcw,
  Scan,
  Stethoscope,
  TriangleAlert,
  Users,
} from 'lucide-react'
import {
  AMBER,
  BotonAgendarPorWhatsApp,
  DIRECCION,
  GREEN,
  MAPA_URL,
  NAVY,
  TEAL,
  WHATSAPP_CLINICA,
  WHATSAPP_CLINICA_LABEL,
  enlaceWhatsApp,
} from '../_components/Marca'
import type { Endodoncista } from './endodoncistas'
import { HAY_VALORES, NOTA_VALORES, VALORES_FONASA, formatearPesos } from './valores'

const BORDER = '#E3EAF2'
const LIMA = '#A3E635'
const LIMA_OSCURO = '#7FBF2E'
const CIAN = '#22B3CF'
const CLARO = '#F1F7FD'
const EASE = [0.22, 1, 0.36, 1] as const

const AZUL_DEGRADADO = 'linear-gradient(130deg, #061730 0%, #0A2347 42%, #0E3464 72%, #10457F 100%)'
const BOTON_LIMA = `linear-gradient(135deg, ${LIMA} 0%, ${LIMA_OSCURO} 100%)`
const SOMBRA_PASTILLA = '0 14px 30px -18px rgba(7,27,58,0.5)'

const DURACION_EVALUACION_MIN = 15
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

type Profesional = Endodoncista
type Paciente = { esNuevo: boolean; nombre: string; apellido: string; rut: string; telefono: string | null; email?: string }
type DiaDisponible = { fecha: string; diaNombre: string; diaNumero: number; slots: string[] }
type Paso = 'info' | 'profesional' | 'documento' | 'fecha_hora' | 'exito'

const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** "2027-01-08" → "jueves 8 de enero" (sin pasar por Date, que mueve el día por la zona horaria) */
function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number)
  const diaSemana = new Date(Date.UTC(a, m - 1, d)).getUTCDay()
  return `${DIAS_LARGOS[diaSemana]} ${d} de ${MESES[m - 1]}`
}

const capitalizar = (texto: string) =>
  texto.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|\s|-)([a-záéíóúñ])/g, (_, sep, letra) => sep + letra.toUpperCase())

/** Las fichas traen nombres largos ("NATALIA PAZ   ÁLVAREZ MONTECINOS"): en las
 *  tarjetas se usa el nombre con que la conocen los pacientes. */
const nombreCorto = (p: Profesional) => `${capitalizar(p.nombre.split(' ')[0])} ${capitalizar(p.apellido.trim().split(/\s+/)[0])}`

// Requisitos del Bono PAD dental definidos por Fonasa (tramos B, C y D, de 12 a
// 34 años 11 meses 29 días, un bono por beneficiario al año calendario).
const REQUISITOS = [
  { icono: Users, titulo: 'Para beneficiarios', destacado: 'Fonasa B, C y D' },
  { icono: CalendarCheck2, titulo: 'Entre', destacado: '12 y 34 años' },
  { icono: RefreshCcw, titulo: '1 tratamiento', destacado: 'al año' },
]

const BENEFICIOS = [
  { icono: Stethoscope, titulo: 'Atención por endodoncista', texto: 'Una especialista, no odontología general.' },
  { icono: Scan, titulo: 'Radiografía en el mismo lugar', texto: 'No tienes que ir a otro lado a tomártela.' },
  { icono: BadgeCheck, titulo: 'Evaluación gratuita', texto: 'Dura 15 minutos y sales con tu presupuesto.' },
]

const SENALES = [
  'Dolor que no se pasa con remedios',
  'Molestia fuerte al frío o al calor',
  'La encía hinchada o un "tacho"',
  'Un diente que se puso oscuro',
]

const PROCESO = [
  { n: '1', t: 'Agendas tu evaluación', d: 'Eliges endodoncista, día y hora acá mismo.' },
  { n: '2', t: 'Te confirmamos por WhatsApp', d: 'La clínica te escribe para aprobar la hora.' },
  { n: '3', t: 'Vienes y sabes todo', d: 'Revisión, radiografía y presupuesto, sin costo.' },
]

const PASOS: { clave: Paso; texto: string }[] = [
  { clave: 'profesional', texto: 'Doctora' },
  { clave: 'documento', texto: 'Tus datos' },
  { clave: 'fecha_hora', texto: 'Fecha y hora' },
]

const inputClass =
  'w-full rounded-[16px] border bg-white px-4 py-3.5 text-[15px] font-bold text-[#071B3A] outline-none transition placeholder:font-semibold placeholder:text-slate-400 focus:border-[#0A9BB8]'

/** Curva de transición entre el azul del encabezado y el cuerpo claro */
function Curva({ color = CLARO, invertida = false }: { color?: string; invertida?: boolean }) {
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

function Logos() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Image src="/logo-dignidad-simbolo.webp" alt="" aria-hidden="true" width={157} height={120} className="h-9 w-auto sm:h-10" />
      <span>
        <span className="block text-[14px] font-black leading-none tracking-tight text-white sm:text-[15px]">DIGNIDAD</span>
        <span className="mt-1 block text-[8.5px] font-extrabold uppercase tracking-[0.18em] text-white/55">Centro Médico y Dental</span>
      </span>

      <span className="mx-0.5 h-8 w-px bg-white/20" aria-hidden="true" />

      {/* El logo de Fonasa es a color sobre blanco: sobre el azul necesita su pastilla,
          igual que en la web de la clínica. */}
      <span className="flex items-center rounded-[12px] bg-white px-3 py-[7px] shadow-[0_6px_16px_-8px_rgba(0,0,0,0.6)]">
        <Image src="/logo-fonasa-horizontal.webp" alt="Fonasa" width={279} height={96} className="h-[22px] w-auto sm:h-[25px]" />
      </span>
    </div>
  )
}

function Diente({ ancho = 'w-[160px] sm:w-[220px]' }: { ancho?: string }) {
  return (
    <div className="relative shrink-0">
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 scale-[1.35] rounded-full blur-2xl"
        style={{ background: 'radial-gradient(circle, rgba(34,179,207,0.45) 0%, rgba(7,27,58,0) 70%)' }}
      />
      <Image
        src="/diente-endodoncia.webp"
        alt=""
        aria-hidden="true"
        width={700}
        height={701}
        priority
        className={`h-auto ${ancho} drop-shadow-[0_20px_34px_rgba(0,0,0,0.4)]`}
      />
    </div>
  )
}

function Aviso({ children, tono = 'info' }: { children: React.ReactNode; tono?: 'info' | 'alerta' }) {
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

function BotonLima({
  children,
  onClick,
  disabled,
  grande = false,
  className = '',
}: {
  children: React.ReactNode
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
      className={`flex items-center justify-center gap-2.5 rounded-full font-black text-[#0C2000] transition hover:brightness-[1.06] disabled:opacity-45 disabled:hover:brightness-100 ${
        grande ? 'py-[18px] text-[18px] sm:py-5 sm:text-[21px]' : 'py-4 text-[16px]'
      } ${className}`}
      style={{ background: BOTON_LIMA, boxShadow: '0 16px 34px -16px rgba(127,191,46,0.95)' }}
    >
      {children}
    </button>
  )
}

export default function FonasaFlujo({ endodoncistas }: { endodoncistas: Endodoncista[] }) {
  const [paso, setPaso] = useState<Paso>('info')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const profesionales = endodoncistas
  const [profesional, setProfesional] = useState<Profesional | null>(null)
  // La doctora se marca y recién al continuar se fija, para poder comparar a las dos
  const [marcada, setMarcada] = useState<Profesional | null>(null)

  const [esOtroDocumento, setEsOtroDocumento] = useState(false)
  const [documento, setDocumento] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [paciente, setPaciente] = useState<Paciente | null | 'no_encontrado'>(null)
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(false)
  const [aceptaSoloEvaluacion, setAceptaSoloEvaluacion] = useState(false)
  const [nuevo, setNuevo] = useState({ nombre: '', apellido: '', telefono: '', email: '' })
  const [correoAviso, setCorreoAviso] = useState('')

  const [dias, setDias] = useState<DiaDisponible[]>([])
  const [dia, setDia] = useState<DiaDisponible | null>(null)
  const [hora, setHora] = useState<string | null>(null)
  const [agendando, setAgendando] = useState(false)

  const irAAgendar = () => {
    setError('')
    setPaso('profesional')
    // En el teléfono la tarjeta es larga: sin esto el paso nuevo queda fuera de la vista
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 60)
  }

  const continuarConLaDoctora = () => {
    if (!marcada) return setError('Elige con qué endodoncista quieres atenderte.')
    setError('')
    setProfesional(marcada)
    setPaso('documento')
  }

  const buscarPaciente = async () => {
    setError('')
    if (!documento.trim()) return setError('Escribe tu documento')
    if (!aceptaPrivacidad) return setError('Para continuar, marca que leíste el aviso de privacidad.')
    setBuscando(true)
    setAceptaSoloEvaluacion(false)
    try {
      const res = await fetch('/api/buscar-paciente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ valor: documento, esOtroDocumento }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error de conexión')
      if (!data.paciente) {
        setPaciente('no_encontrado')
      } else if (!data.paciente.activo) {
        setPaciente(null)
        setError('No pudimos continuar en línea. Escríbenos por WhatsApp y te ayudamos a agendar.')
      } else {
        setPaciente({ esNuevo: false, nombre: data.paciente.nombre, apellido: '', rut: documento.trim(), telefono: null })
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Ocurrió un error al buscar tu ficha.')
    } finally {
      setBuscando(false)
    }
  }

  const confirmarPacienteNuevo = () => {
    setError('')
    if (!nuevo.nombre.trim() || !nuevo.apellido.trim()) return setError('Escribe tu nombre y tu apellido')
    if (nuevo.telefono.replace(/\D/g, '').length < 8) return setError('Escribe un teléfono de contacto válido')
    if (nuevo.email.trim() && !EMAIL_VALIDO.test(nuevo.email.trim())) return setError('Revisa tu correo: debe ser del tipo nombre@dominio.cl')
    setPaciente({
      esNuevo: true,
      nombre: nuevo.nombre.trim(),
      apellido: nuevo.apellido.trim(),
      rut: documento.trim(),
      telefono: nuevo.telefono.trim(),
      email: nuevo.email.trim().toLowerCase(),
    })
  }

  const cargarHorarios = async () => {
    if (!profesional) return
    if (!aceptaSoloEvaluacion) return setError('Marca que entiendes que esta hora es solo para la evaluación.')
    setError('')
    setPaso('fecha_hora')
    setCargando(true)
    setHora(null)
    try {
      const res = await fetch(`/api/disponibilidad?userId=${profesional.user_id}&profId=${profesional.id}`)
      if (!res.ok) throw new Error()
      const data: DiaDisponible[] = await res.json()
      setDias(data)
      setDia(data[0] ?? null)
    } catch {
      setError('No pudimos cargar los horarios.')
    } finally {
      setCargando(false)
    }
  }

  const confirmarCita = async () => {
    if (!paciente || paciente === 'no_encontrado' || !profesional || !dia || !hora) return
    setAgendando(true)
    setError('')
    try {
      const res = await fetch('/api/crear-cita', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documento: paciente.rut,
          pacienteNuevo: paciente.esNuevo ? paciente : null,
          profesionalId: profesional.user_id,
          fecha: dia.fecha,
          hora,
          esOtroDocumento,
          aceptaPrivacidad,
          email: paciente.esNuevo ? paciente.email || '' : correoAviso.trim().toLowerCase(),
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Error al agendar')
      }
      setPaso('exito')
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Ocurrió un error al agendar. Esa hora podría estar ocupada: recarga e intenta de nuevo.'
      )
    } finally {
      setAgendando(false)
    }
  }

  const volver = () => {
    setError('')
    if (paso === 'fecha_hora') setPaso('documento')
    else if (paso === 'documento') {
      setPaciente(null)
      setAceptaSoloEvaluacion(false)
      setPaso('profesional')
    } else if (paso === 'profesional') setPaso('info')
  }

  const nombreProfesional = profesional ? `Dra. ${nombreCorto(profesional)}` : ''
  const esInfo = paso === 'info'
  const indiceActual = PASOS.findIndex((p) => p.clave === paso)

  const tituloPaso =
    paso === 'profesional'
      ? 'Elige la doctora que te atenderá'
      : paso === 'documento'
        ? '¿Quién viene a la evaluación?'
        : paso === 'fecha_hora'
          ? 'Elige el día y la hora'
          : 'Tu solicitud quedó enviada'

  return (
    <>
      {/* ── Encabezado azul ────────────────────────────────────────── */}
      <div className="relative overflow-hidden" style={{ background: AZUL_DEGRADADO }}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[480px] w-[480px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(34,179,207,0.35) 0%, rgba(7,27,58,0) 68%)' }}
        />
        <svg aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-full w-[60%]" viewBox="0 0 600 400" preserveAspectRatio="none">
          <path d="M600 0 C 420 60, 330 150, 600 250 V0 Z" fill="rgba(34,179,207,0.10)" />
          <path d="M600 40 C 440 110, 380 190, 600 300" stroke="rgba(34,179,207,0.45)" strokeWidth="2" fill="none" />
        </svg>

        <div className={`relative px-5 sm:px-8 ${esInfo ? 'pb-14 pt-6 sm:pb-20 sm:pt-8' : 'pb-12 pt-5 sm:pb-16 sm:pt-6'}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Logos />

            {!esInfo && paso !== 'exito' && (
              <ol className="flex items-center gap-2">
                {PASOS.map((p, i) => {
                  const hecho = i < indiceActual
                  const activo = i === indiceActual
                  return (
                    <li key={p.clave} className="flex items-center gap-2">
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
                          {p.texto}
                        </span>
                      </span>
                      {i < PASOS.length - 1 && <span className="mb-4 h-px w-6 bg-white/25 sm:w-10" />}
                    </li>
                  )
                })}
              </ol>
            )}
          </div>

          {esInfo ? (
            <div className="mt-6 grid items-center gap-6 lg:grid-cols-[1.25fr_0.75fr]">
              <div>
                <span className="inline-block rounded-full px-4 py-1.5 text-[13px] font-black text-[#0C2000]" style={{ background: BOTON_LIMA }}>
                  Fonasa
                </span>
                <h1 className="mt-3 text-[42px] font-black leading-[0.9] tracking-tight text-white sm:text-[62px]">Endodoncia</h1>
                <p className="mt-1 text-[18px] font-bold text-white/60 sm:text-[24px]">(Tratamiento de conducto)</p>
                <p className="mt-5 border-l-[4px] pl-4 text-[16px] font-semibold leading-relaxed text-white/85 sm:text-[19px]" style={{ borderColor: CIAN }}>
                  Salva tu diente, <b className="text-white">alivia el dolor</b> y evita su extracción.
                </p>
              </div>

              <div className="flex justify-center lg:justify-end">
                <Diente />
              </div>
            </div>
          ) : (
            <div className="mt-5 flex items-center justify-between gap-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-[26px] font-black leading-none tracking-tight text-white sm:text-[34px]">Endodoncia</h2>
                  <span
                    className="rounded-full px-3.5 py-1.5 text-[12px] font-black uppercase tracking-wide text-[#06243A]"
                    style={{ background: 'linear-gradient(135deg, #8BE0F2 0%, #22B3CF 100%)' }}
                  >
                    Fonasa
                  </span>
                </div>
                <p className="mt-3 border-l-[4px] pl-3.5 text-[14.5px] font-semibold leading-snug text-white/80 sm:text-[17px]" style={{ borderColor: CIAN }}>
                  {tituloPaso}
                </p>
              </div>
              <div className="hidden sm:block">
                <Diente ancho="w-[112px]" />
              </div>
            </div>
          )}
        </div>

        <Curva />
      </div>

      {/* ── Cuerpo claro ───────────────────────────────────────────── */}
      <div style={{ background: `linear-gradient(180deg, ${CLARO} 0%, #F7FAFD 55%)` }}>
        <div className="px-4 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-6">
          <AnimatePresence mode="wait">
            {/* Pantalla 1: de qué se trata */}
            {paso === 'info' && (
              <motion.div key="info" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
                <div className="grid gap-3 sm:grid-cols-3">
                  {REQUISITOS.map(({ icono: Icono, titulo, destacado }) => (
                    <div key={destacado} className="flex items-center gap-3.5 rounded-[20px] bg-white px-4 py-4" style={{ boxShadow: SOMBRA_PASTILLA }}>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ backgroundColor: `${CIAN}1A` }}>
                        <Icono className="h-[22px] w-[22px]" style={{ color: TEAL }} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12.5px] font-bold leading-tight text-slate-500">{titulo}</span>
                        <span className="block text-[15.5px] font-black leading-tight text-[#071B3A]">{destacado}</span>
                      </span>
                    </div>
                  ))}
                </div>

                <BotonLima onClick={irAAgendar} grande className="mt-5 w-full">
                  <CalendarCheck2 className="h-6 w-6" />
                  Agenda tu evaluación gratuita
                  <ArrowRight className="h-5 w-5" />
                </BotonLima>

                <p className="mt-3 text-center text-[11.5px] font-semibold leading-relaxed text-slate-400">
                  Requisitos definidos por Fonasa. El tratamiento lo indica el dentista y en la evaluación te confirmamos si
                  calificas.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {BENEFICIOS.map(({ icono: Icono, titulo, texto }) => (
                    <div key={titulo} className="rounded-[20px] bg-white p-4" style={{ boxShadow: SOMBRA_PASTILLA }}>
                      <span className="flex h-10 w-10 items-center justify-center rounded-[13px]" style={{ backgroundColor: `${CIAN}1A` }}>
                        <Icono className="h-5 w-5" style={{ color: TEAL }} />
                      </span>
                      <p className="mt-3 text-[14px] font-black leading-tight text-[#071B3A]">{titulo}</p>
                      <p className="mt-1 text-[12.5px] font-semibold leading-relaxed text-slate-500">{texto}</p>
                    </div>
                  ))}
                </div>

                {HAY_VALORES && (
                  <div className="mt-3 rounded-[22px] bg-white p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                    <p className="text-[16px] font-black text-[#071B3A]">Valores con convenio Fonasa</p>
                    <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                      {VALORES_FONASA.filter((v) => v.valor !== null).map((v) => (
                        <div key={v.etiqueta} className="rounded-[16px] px-4 py-3.5" style={{ backgroundColor: CLARO }}>
                          <span className="block text-[13px] font-black text-[#071B3A]">{v.etiqueta}</span>
                          <span className="block text-[11.5px] font-bold text-slate-500">{v.detalle}</span>
                          <span className="mt-2 block text-[20px] font-black leading-none" style={{ color: GREEN }}>
                            {formatearPesos(v.valor as number)}
                          </span>
                          {v.valorConRx != null && (
                            <span className="mt-1 block text-[11px] font-bold text-slate-400">
                              {formatearPesos(v.valorConRx)} con radiografías
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-[11.5px] font-semibold leading-relaxed text-slate-400">{NOTA_VALORES}</p>
                  </div>
                )}

                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  <div className="rounded-[22px] bg-white p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]" style={{ backgroundColor: `${CIAN}1A` }}>
                        <Stethoscope className="h-[22px] w-[22px]" style={{ color: TEAL }} />
                      </span>
                      <p className="text-[17px] font-black leading-tight tracking-tight text-[#071B3A]">¿Cómo sé si necesito una endodoncia?</p>
                    </div>
                    <ul className="mt-4 space-y-2.5">
                      {SENALES.map((s) => (
                        <li key={s} className="flex items-start gap-2.5 text-[13.5px] font-bold leading-relaxed text-slate-600">
                          <BadgeCheck size={17} className="mt-0.5 shrink-0" style={{ color: LIMA_OSCURO }} />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-[22px] bg-white p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                    <p className="text-[17px] font-black leading-tight tracking-tight text-[#071B3A]">Cómo es el proceso</p>
                    <ol className="mt-4 space-y-3.5">
                      {PROCESO.map((p) => (
                        <li key={p.n} className="flex items-start gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-black text-white" style={{ background: AZUL_DEGRADADO }}>
                            {p.n}
                          </span>
                          <span>
                            <span className="block text-[14px] font-black leading-tight text-[#071B3A]">{p.t}</span>
                            <span className="mt-0.5 block text-[12.5px] font-semibold leading-relaxed text-slate-500">{p.d}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Pantalla 2: elegir doctora */}
            {paso === 'profesional' && (
              <motion.div key="profesional" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
                <p className="text-[14px] font-semibold leading-relaxed text-slate-500">
                  Las dos son endodoncistas y atienden con convenio Fonasa. Después eliges el día y la hora.
                </p>

                {profesionales.length === 0 ? (
                  <div className="mt-5 space-y-2.5">
                    <Aviso tono="alerta">En este momento no podemos mostrar las horas en línea.</Aviso>
                    <BotonAgendarPorWhatsApp mensaje="Hola, quiero agendar una evaluación de endodoncia con Fonasa" texto="Agendar por WhatsApp" />
                  </div>
                ) : (
                  <>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {profesionales.map((p) => {
                        const elegida = marcada?.id === p.id
                        return (
                          <button
                            key={p.id}
                            type="button"
                            aria-pressed={elegida}
                            onClick={() => {
                              setError('')
                              setMarcada(p)
                            }}
                            className="relative flex items-center gap-4 rounded-[26px] bg-white p-4 text-left transition"
                            style={{
                              boxShadow: elegida
                                ? `0 0 0 3px ${CIAN}, 0 0 0 9px rgba(34,179,207,0.18), 0 18px 36px -20px rgba(7,27,58,0.6)`
                                : SOMBRA_PASTILLA,
                            }}
                          >
                            {p.foto ? (
                              <Image
                                src={p.foto}
                                alt={`Dra. ${nombreCorto(p)}`}
                                width={160}
                                height={160}
                                className="h-[112px] w-[112px] shrink-0 rounded-[20px] object-cover sm:h-[132px] sm:w-[132px]"
                              />
                            ) : (
                              <span
                                className="flex h-[112px] w-[112px] shrink-0 items-center justify-center rounded-[20px] text-[36px] font-black text-white sm:h-[132px] sm:w-[132px]"
                                style={{ background: AZUL_DEGRADADO }}
                              >
                                {p.nombre.trim().charAt(0)}
                              </span>
                            )}

                            <span className="min-w-0 flex-1 pr-7">
                              <span className="block text-[19px] font-black leading-tight tracking-tight text-[#071B3A] sm:text-[21px]">
                                Dra. {nombreCorto(p)}
                              </span>
                              <span className="mt-1 block text-[13.5px] font-bold text-slate-500">Endodoncista</span>
                              <span
                                className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-extrabold"
                                style={{ backgroundColor: `${CIAN}1A`, color: '#0A7A91' }}
                              >
                                <Stethoscope size={14} /> Tratamiento de conducto
                              </span>
                            </span>

                            <span
                              className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full border-2 transition"
                              style={elegida ? { backgroundColor: CIAN, borderColor: CIAN, color: '#fff' } : { borderColor: '#CBD5E1', backgroundColor: '#fff' }}
                            >
                              {elegida && <Check size={15} strokeWidth={3} />}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={volver}
                        className="flex items-center justify-center gap-2 rounded-full border-2 bg-white px-7 py-3.5 text-[14.5px] font-black text-slate-500 transition hover:text-[#071B3A]"
                        style={{ borderColor: BORDER }}
                      >
                        <ArrowLeft size={17} /> Volver
                      </button>
                      <BotonLima onClick={continuarConLaDoctora} disabled={!marcada} className="flex-1 sm:max-w-[440px]">
                        <CalendarCheck2 size={19} /> Continuar y elegir fecha <ArrowRight size={17} />
                      </BotonLima>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* Pantalla 3: datos del paciente */}
            {paso === 'documento' && (
              <motion.div key="documento" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="mx-auto max-w-[620px]">
                <p className="text-[14px] font-semibold leading-relaxed text-slate-500">Agendando con {nombreProfesional}.</p>

                <div className="mt-4 rounded-[24px] bg-white p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                  {!paciente && (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        {[
                          { otro: false, texto: 'RUT' },
                          { otro: true, texto: 'Otro documento' },
                        ].map((op) => (
                          <button
                            key={String(op.otro)}
                            type="button"
                            onClick={() => {
                              setEsOtroDocumento(op.otro)
                              setDocumento('')
                            }}
                            className="flex-1 rounded-full border-2 py-2.5 text-[13.5px] font-extrabold transition"
                            style={esOtroDocumento === op.otro ? { background: AZUL_DEGRADADO, borderColor: 'transparent', color: '#fff' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                          >
                            {op.texto}
                          </button>
                        ))}
                      </div>

                      <div className="relative">
                        <IdCard size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          aria-label={esOtroDocumento ? 'Número de documento' : 'RUT'}
                          inputMode={esOtroDocumento ? 'text' : 'numeric'}
                          placeholder={esOtroDocumento ? 'Número de documento' : '12345678-9'}
                          className={`${inputClass} pl-12`}
                          style={{ borderColor: BORDER }}
                          value={documento}
                          onChange={(e) => setDocumento(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && buscarPaciente()}
                        />
                      </div>

                      <label className="flex items-start gap-2.5 rounded-[16px] px-4 py-3.5" style={{ backgroundColor: CLARO }}>
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#0A9BB8]" checked={aceptaPrivacidad} onChange={(e) => setAceptaPrivacidad(e.target.checked)} />
                        <span className="text-[12.5px] font-semibold leading-relaxed text-slate-600">
                          Leí y acepto el{' '}
                          <a href="/privacidad" target="_blank" className="font-extrabold text-[#0A9BB8] underline underline-offset-2">
                            aviso de privacidad
                          </a>{' '}
                          y autorizo que la clínica me contacte para confirmar mi hora.
                        </span>
                      </label>

                      <BotonLima onClick={buscarPaciente} disabled={buscando} className="w-full">
                        {buscando ? <Loader2 className="animate-spin" size={18} /> : <IdCard size={18} />}
                        Continuar
                      </BotonLima>
                    </div>
                  )}

                  {paciente === 'no_encontrado' && (
                    <div className="space-y-3">
                      <Aviso>Es tu primera vez con nosotros. Completa tus datos y agendamos tu evaluación.</Aviso>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <input aria-label="Nombre" placeholder="Nombre" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
                        <input aria-label="Apellido" placeholder="Apellido" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.apellido} onChange={(e) => setNuevo({ ...nuevo, apellido: e.target.value })} />
                      </div>
                      <input aria-label="Teléfono" inputMode="tel" placeholder="Teléfono (WhatsApp)" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.telefono} onChange={(e) => setNuevo({ ...nuevo, telefono: e.target.value })} />
                      <input aria-label="Correo" inputMode="email" placeholder="Correo (opcional)" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} />
                      <BotonLima onClick={confirmarPacienteNuevo} className="w-full">
                        Continuar <ArrowRight size={17} />
                      </BotonLima>
                    </div>
                  )}

                  {paciente && paciente !== 'no_encontrado' && (
                    <div className="space-y-3">
                      <div className="rounded-[16px] px-4 py-3.5" style={{ backgroundColor: CLARO }}>
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Tu ficha</p>
                        <p className="mt-0.5 text-[17px] font-black text-[#071B3A]">
                          {paciente.nombre} {paciente.apellido}
                        </p>
                      </div>

                      {!paciente.esNuevo && (
                        <input
                          aria-label="Correo para el aviso"
                          inputMode="email"
                          placeholder="Correo para enviarte el detalle (opcional)"
                          className={inputClass}
                          style={{ borderColor: BORDER }}
                          value={correoAviso}
                          onChange={(e) => setCorreoAviso(e.target.value)}
                        />
                      )}

                      <label className="flex items-start gap-2.5 rounded-[16px] border px-4 py-3.5" style={{ borderColor: `${AMBER}66`, backgroundColor: `${AMBER}12` }}>
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#B8860B]" checked={aceptaSoloEvaluacion} onChange={(e) => setAceptaSoloEvaluacion(e.target.checked)} />
                        <span className="text-[12.5px] font-semibold leading-relaxed text-[#071B3A]">
                          Entiendo que esta hora es <b>solo para la evaluación</b> ({DURACION_EVALUACION_MIN} minutos). Si vengo a
                          continuar un tratamiento, la hora queda anulada al llegar.
                        </span>
                      </label>

                      <BotonLima onClick={cargarHorarios} className="w-full">
                        <Clock size={18} /> Ver días y horas <ArrowRight size={17} />
                      </BotonLima>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={volver}
                  className="mx-auto mt-4 flex items-center justify-center gap-2 rounded-full border-2 bg-white px-7 py-3 text-[14px] font-black text-slate-500 transition hover:text-[#071B3A]"
                  style={{ borderColor: BORDER }}
                >
                  <ArrowLeft size={16} /> Volver
                </button>
              </motion.div>
            )}

            {/* Pantalla 4: día y hora */}
            {paso === 'fecha_hora' && (
              <motion.div key="fecha_hora" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="mx-auto max-w-[720px]">
                <p className="text-[14px] font-semibold leading-relaxed text-slate-500">
                  Evaluación de {DURACION_EVALUACION_MIN} minutos con {nombreProfesional}.
                </p>

                {cargando ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="animate-spin text-slate-400" size={30} />
                  </div>
                ) : dias.length === 0 ? (
                  <div className="mt-4 space-y-2.5">
                    <Aviso tono="alerta">No quedan horas disponibles con esta endodoncista por ahora.</Aviso>
                    <BotonAgendarPorWhatsApp mensaje="Hola, quiero agendar una evaluación de endodoncia con Fonasa" texto="Buscar hora por WhatsApp" />
                  </div>
                ) : (
                  <>
                    <div className="mt-4 rounded-[24px] bg-white p-4 sm:p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                      <div className="flex gap-2.5 overflow-x-auto pb-1.5">
                        {dias.map((d) => {
                          const activo = dia?.fecha === d.fecha
                          return (
                            <button
                              key={d.fecha}
                              type="button"
                              onClick={() => {
                                setDia(d)
                                setHora(null)
                              }}
                              className="flex min-w-[76px] shrink-0 flex-col items-center rounded-[18px] border-2 py-3 transition"
                              style={activo ? { background: AZUL_DEGRADADO, borderColor: 'transparent', color: '#fff' } : { backgroundColor: CLARO, borderColor: 'transparent', color: NAVY }}
                            >
                              <span className="text-[10.5px] font-extrabold uppercase tracking-wide opacity-75">{d.diaNombre}</span>
                              <span className="text-[22px] font-black leading-tight">{d.diaNumero}</span>
                              <span className="text-[9.5px] font-bold opacity-65">{d.slots.length} horas</span>
                            </button>
                          )
                        })}
                      </div>

                      {dia && (
                        <div className="mt-4 border-t pt-4" style={{ borderColor: BORDER }}>
                          <p className="text-[14px] font-black text-[#071B3A]">Horas del {fechaLarga(dia.fecha)}</p>
                          <div className="mt-3 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
                            {dia.slots.map((h) => {
                              const activo = hora === h
                              return (
                                <button
                                  key={h}
                                  type="button"
                                  onClick={() => setHora(h)}
                                  className="rounded-[14px] border-2 py-2.5 text-[14px] font-extrabold transition"
                                  style={activo ? { backgroundColor: LIMA_OSCURO, borderColor: LIMA_OSCURO, color: '#fff' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                                >
                                  {h}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-3">
                      <Aviso>
                        Al enviar, tu hora queda <b>pendiente</b>. La clínica te escribe por WhatsApp para confirmarla.
                      </Aviso>
                    </div>

                    <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <button
                        type="button"
                        onClick={volver}
                        className="flex items-center justify-center gap-2 rounded-full border-2 bg-white px-7 py-3.5 text-[14.5px] font-black text-slate-500 transition hover:text-[#071B3A]"
                        style={{ borderColor: BORDER }}
                      >
                        <ArrowLeft size={17} /> Volver
                      </button>
                      <BotonLima onClick={confirmarCita} disabled={!hora || agendando} className="flex-1 sm:max-w-[440px]">
                        {agendando ? <Loader2 className="animate-spin" size={19} /> : <CalendarCheck size={19} />}
                        Solicitar mi evaluación gratis
                      </BotonLima>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* Listo */}
            {paso === 'exito' && (
              <motion.div key="exito" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: EASE }} className="mx-auto max-w-[560px] text-center">
                <div className="rounded-[26px] bg-white p-6" style={{ boxShadow: SOMBRA_PASTILLA }}>
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full" style={{ backgroundColor: `${AMBER}22`, color: '#B8860B' }}>
                    <Hourglass size={36} />
                  </div>
                  <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#B8860B]">Pendiente de confirmación</p>
                  <h3 className="mt-1.5 text-[28px] font-black tracking-tight text-[#071B3A]">¡Listo, recibimos tu solicitud!</h3>
                  <p className="mx-auto mt-2 max-w-sm text-[14px] font-semibold leading-relaxed text-slate-500">
                    Reservamos tu evaluación del <b className="text-[#071B3A]">{dia ? fechaLarga(dia.fecha) : ''}</b> a las{' '}
                    <b className="text-[#071B3A]">{hora}</b> con {nombreProfesional}.
                  </p>

                  <div className="mt-4 text-left">
                    <Aviso>
                      La clínica te escribe por WhatsApp para aprobarla. Queda confirmada recién cuando te respondemos. Cualquier
                      cosa, escríbenos al {WHATSAPP_CLINICA_LABEL}.
                    </Aviso>
                  </div>

                  <a
                    href={enlaceWhatsApp(`Hola, agendé una evaluación de endodoncia para el ${dia?.fecha ?? ''} a las ${hora ?? ''}. ¿Me la pueden confirmar?`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-[14.5px] font-black text-white transition hover:brightness-95"
                  >
                    <MessageCircle size={18} /> Avisar por WhatsApp
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <p className="mx-auto mt-3 max-w-[620px] rounded-[16px] border border-rose-200 bg-rose-50 px-4 py-3.5 text-[13px] font-bold leading-relaxed text-rose-700">
              {error}
            </p>
          )}
        </div>

        {/* ── Franja de datos de la clínica ────────────────────────── */}
        <div className="relative pt-7 sm:pt-10" style={{ background: AZUL_DEGRADADO }}>
          <Curva color="#F7FAFD" invertida />

          <div className="relative grid gap-2 px-5 pb-5 sm:px-8 sm:pb-6 md:grid-cols-3">
            {[
              { icono: MapPin, titulo: 'Dirección', texto: DIRECCION, href: MAPA_URL, externo: true },
              { icono: Phone, titulo: 'Teléfono y WhatsApp', texto: WHATSAPP_CLINICA_LABEL, href: `tel:+${WHATSAPP_CLINICA}`, externo: false },
              { icono: Clock, titulo: 'Horario', texto: 'Lun a Vie 8:30–19:30 · Sáb 8:30–18:00', href: null, externo: false },
            ].map(({ icono: Icono, titulo, texto, href, externo }, i) => {
              const contenido = (
                <>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-white/10">
                    <Icono className="h-[18px] w-[18px]" style={{ color: CIAN }} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-white/45">{titulo}</span>
                    <span className="block text-[13px] font-bold leading-snug text-white/90">{texto}</span>
                  </span>
                </>
              )
              const clases = `flex items-center gap-3 rounded-[16px] px-3 py-2.5 transition ${i > 0 ? 'md:border-l md:border-white/10' : ''}`
              return href ? (
                <a key={titulo} href={href} {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`${clases} hover:bg-white/5`}>
                  {contenido}
                </a>
              ) : (
                <div key={titulo} className={clases}>
                  {contenido}
                </div>
              )
            })}
          </div>

          <p className="relative px-5 pb-5 text-center text-[11px] font-semibold text-white/35 sm:px-8">
            Centro Médico y Dental Dignidad SpA · Que sonreír sea costumbre ·{' '}
            <a href="/privacidad" className="underline underline-offset-2 hover:text-white/60">
              Aviso de privacidad
            </a>
          </p>
        </div>
      </div>
    </>
  )
}
