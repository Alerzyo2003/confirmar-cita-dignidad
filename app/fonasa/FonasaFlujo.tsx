'use client'

// Flujo completo de la página de Fonasa, pantalla por pantalla:
// información → doctora → datos → fecha y hora → listo.
// Se hace así, y no todo a la vista, porque el paciente llega desde un anuncio:
// primero entiende de qué se trata y recién cuando decide aparecen las opciones.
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
const EASE = [0.22, 1, 0.36, 1] as const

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
  { icono: Stethoscope, color: TEAL, titulo: 'Atención por endodoncista', texto: 'Una especialista, no odontología general.' },
  { icono: Scan, color: AMBER, titulo: 'Radiografía en el mismo lugar', texto: 'No tienes que ir a otro lado a tomártela.' },
  { icono: BadgeCheck, color: GREEN, titulo: 'Evaluación gratuita', texto: 'Dura 15 minutos y sales con tu presupuesto.' },
]

const SENALES = [
  'Dolor que no se pasa con remedios',
  'Molestia fuerte al frío o al calor',
  'La encía hinchada o un "tacho"',
  'Un diente que se puso oscuro',
]

const PASOS: { clave: Paso; texto: string }[] = [
  { clave: 'profesional', texto: 'Doctora' },
  { clave: 'documento', texto: 'Tus datos' },
  { clave: 'fecha_hora', texto: 'Fecha y hora' },
]

const inputClass =
  'w-full rounded-[14px] border bg-white px-4 py-3 text-[15px] font-bold text-[#071B3A] outline-none transition placeholder:font-semibold placeholder:text-slate-400 focus:border-[#0A9BB8]'

function Logos() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Image
        src="/logo-dignidad-simbolo.webp"
        alt=""
        aria-hidden="true"
        width={157}
        height={120}
        className="h-9 w-auto sm:h-10"
      />
      <span>
        <span className="block text-[14px] font-black leading-none tracking-tight text-white sm:text-[15px]">DIGNIDAD</span>
        <span className="mt-1 block text-[8.5px] font-extrabold uppercase tracking-[0.18em] text-white/55">
          Centro Médico y Dental
        </span>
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

function Aviso({ children, tono = 'info' }: { children: React.ReactNode; tono?: 'info' | 'alerta' }) {
  const color = tono === 'alerta' ? AMBER : TEAL
  return (
    <p
      className="flex items-start gap-2 rounded-[14px] border px-3.5 py-3 text-[12.5px] font-semibold leading-relaxed text-[#071B3A]"
      style={{ borderColor: `${color}55`, backgroundColor: `${color}12` }}
    >
      {tono === 'alerta' ? (
        <TriangleAlert size={16} className="mt-0.5 shrink-0" style={{ color }} />
      ) : (
        <MessageCircle size={16} className="mt-0.5 shrink-0" style={{ color }} />
      )}
      <span>{children}</span>
    </p>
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

  return (
    <>
      {/* ── Encabezado ─────────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-[#071B3A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(10,155,184,0.45) 0%, rgba(7,27,58,0) 68%)' }}
        />

        {esInfo ? (
          <div className="relative px-5 py-6 sm:px-7 sm:py-7">
            <Logos />
            <div className="mt-5 grid items-center gap-5 lg:grid-cols-[1.2fr_0.85fr_0.8fr]">
              <div>
                <span className="inline-block rounded-full px-3.5 py-1 text-[12px] font-black text-[#071B3A]" style={{ backgroundColor: LIMA }}>
                  Fonasa
                </span>
                <h1 className="mt-2.5 text-[38px] font-black leading-[0.92] tracking-tight text-white sm:text-[52px]">Endodoncia</h1>
                <p className="mt-0.5 text-[16px] font-bold text-white/65 sm:text-[20px]">(Tratamiento de conducto)</p>
                <p
                  className="mt-4 border-l-[3px] pl-3.5 text-[14.5px] font-semibold leading-relaxed text-white/85 sm:text-[16.5px]"
                  style={{ borderColor: TEAL }}
                >
                  Salva tu diente, <b className="text-white">alivia el dolor</b> y evita su extracción.
                </p>
              </div>

              <div className="order-last flex justify-center lg:order-none">
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 scale-125 rounded-full blur-2xl"
                    style={{ background: 'radial-gradient(circle, rgba(10,155,184,0.38) 0%, rgba(7,27,58,0) 70%)' }}
                  />
                  <Image
                    src="/diente-endodoncia.webp"
                    alt=""
                    aria-hidden="true"
                    width={700}
                    height={701}
                    priority
                    className="h-auto w-[185px] drop-shadow-[0_18px_30px_rgba(0,0,0,0.35)] sm:w-[225px]"
                  />
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
                {REQUISITOS.map(({ icono: Icono, titulo, destacado }) => (
                  <div key={destacado} className="flex items-center gap-2.5 rounded-[16px] bg-white/[0.08] px-3.5 py-2.5">
                    <Icono className="h-[18px] w-[18px] shrink-0" style={{ color: '#22B3CF' }} />
                    <span className="min-w-0 text-[12px] font-semibold leading-tight text-white/65">
                      {titulo} <b className="block text-[13.5px] font-black text-white">{destacado}</b>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-4 text-[11px] font-semibold leading-relaxed text-white/45">
              Requisitos definidos por Fonasa. El tratamiento lo indica el dentista y en la evaluación te confirmamos si
              calificas.
            </p>
          </div>
        ) : (
          <div className="relative flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7">
            <div className="flex items-center gap-4">
              <Logos />
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-[15px] font-black tracking-tight text-white sm:block">Endodoncia</span>
              <span
                className="hidden rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wide sm:block"
                style={{ backgroundColor: `${TEAL}2E`, color: '#8BE0F2' }}
              >
                Fonasa
              </span>
              {paso !== 'exito' && (
                <ol className="flex items-center gap-1.5">
                  {PASOS.map((p, i) => {
                    const hecho = i < indiceActual
                    const activo = i === indiceActual
                    return (
                      <li key={p.clave} className="flex items-center gap-1.5">
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black"
                          style={
                            hecho
                              ? { backgroundColor: TEAL, color: '#fff' }
                              : activo
                                ? { backgroundColor: '#fff', color: NAVY }
                                : { backgroundColor: 'rgba(255,255,255,0.14)', color: 'rgba(255,255,255,0.5)' }
                          }
                        >
                          {hecho ? <Check size={13} strokeWidth={3} /> : i + 1}
                        </span>
                        <span
                          className="hidden whitespace-nowrap text-[10.5px] font-extrabold uppercase tracking-wide sm:block"
                          style={{ color: activo ? '#fff' : hecho ? '#8BE0F2' : 'rgba(255,255,255,0.45)' }}
                        >
                          {p.texto}
                        </span>
                        {i < PASOS.length - 1 && <span className="h-px w-5 bg-white/20" />}
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Contenido ──────────────────────────────────────────────── */}
      <div className="p-4 sm:p-6 lg:p-7">
        <AnimatePresence mode="wait">
          {/* Pantalla 1: de qué se trata */}
          {paso === 'info' && (
            <motion.div key="info" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {BENEFICIOS.map(({ icono: Icono, color, titulo, texto }) => (
                  <div
                    key={titulo}
                    className="flex items-start gap-3 rounded-[20px] border px-4 py-3.5"
                    style={{ borderColor: `${color}44`, backgroundColor: `${color}0F` }}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white" style={{ boxShadow: `0 0 0 1px ${color}33` }}>
                      <Icono className="h-[18px] w-[18px]" style={{ color }} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-black leading-tight text-[#071B3A]">{titulo}</span>
                      <span className="mt-0.5 block text-[11.5px] font-bold leading-relaxed text-slate-500">{texto}</span>
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={irAAgendar}
                className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-[20px] py-[18px] text-[18px] font-black text-[#071B3A] shadow-[0_18px_40px_-20px_rgba(107,154,42,0.9)] transition hover:brightness-95 sm:py-5 sm:text-[20px]"
                style={{ background: `linear-gradient(135deg, ${LIMA} 0%, #7FBF2E 100%)` }}
              >
                <CalendarCheck2 className="h-6 w-6" />
                Agenda tu evaluación gratuita
                <ArrowRight className="h-5 w-5" />
              </button>

              {HAY_VALORES && (
                <div className="mt-5 rounded-[22px] border border-[#E3EAF2] bg-white p-4 sm:p-5">
                  <p className="text-[15px] font-black text-[#071B3A]">Valores con convenio Fonasa</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {VALORES_FONASA.filter((v) => v.valor !== null).map((v) => (
                      <div key={v.etiqueta} className="rounded-[14px] bg-[#F6F9FD] px-3.5 py-3">
                        <span className="block text-[12.5px] font-black text-[#071B3A]">{v.etiqueta}</span>
                        <span className="block text-[11px] font-bold text-slate-500">{v.detalle}</span>
                        <span className="mt-1.5 block text-[18px] font-black leading-none" style={{ color: GREEN }}>
                          {formatearPesos(v.valor as number)}
                        </span>
                        {v.valorConRx != null && (
                          <span className="mt-1 block text-[10.5px] font-bold text-slate-400">
                            {formatearPesos(v.valorConRx)} con radiografías
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="mt-2.5 text-[11px] font-semibold leading-relaxed text-slate-400">{NOTA_VALORES}</p>
                </div>
              )}

              <div className="mt-5 grid gap-3 lg:grid-cols-2">
                <div className="rounded-[22px] border border-[#E3EAF2] bg-white p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: `${TEAL}14` }}>
                      <Stethoscope className="h-5 w-5" style={{ color: TEAL }} />
                    </span>
                    <p className="text-[16px] font-black leading-tight tracking-tight text-[#071B3A]">
                      ¿Cómo sé si necesito una endodoncia?
                    </p>
                  </div>
                  <ul className="mt-3.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                    {SENALES.map((s) => (
                      <li key={s} className="flex items-start gap-2.5 text-[13px] font-bold leading-relaxed text-slate-600">
                        <BadgeCheck size={16} className="mt-0.5 shrink-0" style={{ color: GREEN }} />
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[22px] border border-[#E3EAF2] bg-white p-4 sm:p-5">
                  <p className="text-[16px] font-black leading-tight tracking-tight text-[#071B3A]">Cómo es el proceso</p>
                  <ol className="mt-3.5 space-y-3">
                    {[
                      { n: '1', t: 'Agendas tu evaluación', d: 'Eliges endodoncista, día y hora acá mismo.' },
                      { n: '2', t: 'Te confirmamos por WhatsApp', d: 'La clínica te escribe para aprobar la hora.' },
                      { n: '3', t: 'Vienes y sabes todo', d: 'Revisión, radiografía y presupuesto, sin costo.' },
                    ].map((p) => (
                      <li key={p.n} className="flex items-start gap-3">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12.5px] font-black text-white"
                          style={{ backgroundColor: NAVY }}
                        >
                          {p.n}
                        </span>
                        <span>
                          <span className="block text-[13.5px] font-black leading-tight text-[#071B3A]">{p.t}</span>
                          <span className="mt-0.5 block text-[12px] font-bold leading-relaxed text-slate-500">{p.d}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="mt-3 grid gap-2.5 rounded-[22px] border border-[#E3EAF2] bg-white p-3 sm:grid-cols-3">
                {[
                  { icono: MapPin, titulo: 'Dirección', texto: DIRECCION, href: MAPA_URL, externo: true },
                  { icono: Phone, titulo: 'Teléfono y WhatsApp', texto: WHATSAPP_CLINICA_LABEL, href: `tel:+${WHATSAPP_CLINICA}`, externo: false },
                  { icono: Clock, titulo: 'Horario', texto: 'Lun a Vie 8:30–19:30 · Sáb 8:30–18:00', href: null, externo: false },
                ].map(({ icono: Icono, titulo, texto, href, externo }) => {
                  const contenido = (
                    <>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${TEAL}14` }}>
                        <Icono className="h-4 w-4" style={{ color: TEAL }} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">{titulo}</span>
                        <span className="block text-[12.5px] font-bold leading-snug text-[#071B3A]">{texto}</span>
                      </span>
                    </>
                  )
                  const clases = 'flex items-center gap-3 rounded-[16px] px-3 py-2.5 transition'
                  return href ? (
                    <a key={titulo} href={href} {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`${clases} hover:bg-[#F6F9FD]`}>
                      {contenido}
                    </a>
                  ) : (
                    <div key={titulo} className={clases}>
                      {contenido}
                    </div>
                  )
                })}
              </div>
            </motion.div>
          )}

          {/* Pantalla 2: elegir doctora */}
          {paso === 'profesional' && (
            <motion.div key="profesional" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
              <h2 className="text-[26px] font-black leading-tight tracking-tight text-[#071B3A] sm:text-[30px]">
                Elige la doctora que te atenderá
              </h2>
              <p className="mt-1.5 text-[13.5px] font-semibold leading-relaxed text-slate-500">
                Las dos son endodoncistas y atienden con convenio Fonasa. Después eliges el día y la hora.
              </p>

              {profesionales.length === 0 ? (
                <div className="mt-5 space-y-2.5">
                  <Aviso tono="alerta">En este momento no podemos mostrar las horas en línea.</Aviso>
                  <BotonAgendarPorWhatsApp mensaje="Hola, quiero agendar una evaluación de endodoncia con Fonasa" texto="Agendar por WhatsApp" />
                </div>
              ) : (
                <>
                  <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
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
                          className="relative flex items-center gap-4 overflow-hidden rounded-[24px] border-2 p-3.5 text-left transition sm:p-4"
                          style={
                            elegida
                              ? { borderColor: TEAL, backgroundColor: '#fff', boxShadow: `0 0 0 5px ${TEAL}1F` }
                              : { borderColor: BORDER, backgroundColor: '#fff' }
                          }
                        >
                          {p.foto ? (
                            <Image
                              src={p.foto}
                              alt={`Dra. ${nombreCorto(p)}`}
                              width={160}
                              height={160}
                              className="h-[104px] w-[104px] shrink-0 rounded-[18px] object-cover sm:h-[128px] sm:w-[128px]"
                            />
                          ) : (
                            <span
                              className="flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-[18px] text-[34px] font-black text-white sm:h-[128px] sm:w-[128px]"
                              style={{ backgroundColor: GREEN }}
                            >
                              {p.nombre.trim().charAt(0)}
                            </span>
                          )}

                          <span className="min-w-0 flex-1 pr-7">
                            <span className="block text-[18px] font-black leading-tight tracking-tight text-[#071B3A] sm:text-[20px]">
                              Dra. {nombreCorto(p)}
                            </span>
                            <span className="mt-1 block text-[13px] font-bold text-slate-500">Endodoncista</span>
                            <span
                              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-extrabold"
                              style={{ backgroundColor: `${TEAL}14`, color: '#0A7A91' }}
                            >
                              <Stethoscope size={13} /> Tratamiento de conducto
                            </span>
                          </span>

                          <span
                            className="absolute right-3.5 top-3.5 flex h-7 w-7 items-center justify-center rounded-full border-2 transition"
                            style={elegida ? { backgroundColor: TEAL, borderColor: TEAL, color: '#fff' } : { borderColor: '#CBD5E1', backgroundColor: '#fff' }}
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
                      className="flex items-center justify-center gap-2 rounded-[16px] border px-6 py-3.5 text-[14px] font-black text-slate-500 transition hover:bg-white"
                      style={{ borderColor: BORDER }}
                    >
                      <ArrowLeft size={17} /> Volver
                    </button>
                    <button
                      type="button"
                      onClick={continuarConLaDoctora}
                      disabled={!marcada}
                      className="flex flex-1 items-center justify-center gap-2.5 rounded-[18px] py-4 text-[16px] font-black text-[#071B3A] transition hover:brightness-95 disabled:opacity-45 sm:max-w-[420px]"
                      style={{ background: `linear-gradient(135deg, ${LIMA} 0%, #7FBF2E 100%)` }}
                    >
                      <CalendarCheck2 size={19} /> Continuar y elegir fecha <ArrowRight size={17} />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* Pantalla 3: datos del paciente */}
          {paso === 'documento' && (
            <motion.div key="documento" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="mx-auto max-w-[620px]">
              <h2 className="text-[26px] font-black leading-tight tracking-tight text-[#071B3A] sm:text-[30px]">
                ¿Quién viene a la evaluación?
              </h2>
              <p className="mt-1.5 text-[13.5px] font-semibold leading-relaxed text-slate-500">Agendando con {nombreProfesional}.</p>

              {!paciente && (
                <div className="mt-5 space-y-3">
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
                        className="flex-1 rounded-[14px] border py-2.5 text-[13px] font-extrabold transition"
                        style={esOtroDocumento === op.otro ? { backgroundColor: NAVY, borderColor: NAVY, color: '#fff' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                      >
                        {op.texto}
                      </button>
                    ))}
                  </div>

                  <div className="relative">
                    <IdCard size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      aria-label={esOtroDocumento ? 'Número de documento' : 'RUT'}
                      inputMode={esOtroDocumento ? 'text' : 'numeric'}
                      placeholder={esOtroDocumento ? 'Número de documento' : '12345678-9'}
                      className={`${inputClass} pl-11`}
                      style={{ borderColor: BORDER }}
                      value={documento}
                      onChange={(e) => setDocumento(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && buscarPaciente()}
                    />
                  </div>

                  <label className="flex items-start gap-2.5 rounded-[14px] border bg-white px-3.5 py-3" style={{ borderColor: BORDER }}>
                    <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#0A9BB8]" checked={aceptaPrivacidad} onChange={(e) => setAceptaPrivacidad(e.target.checked)} />
                    <span className="text-[12.5px] font-semibold leading-relaxed text-slate-600">
                      Leí y acepto el{' '}
                      <a href="/privacidad" target="_blank" className="font-extrabold text-[#0A9BB8] underline underline-offset-2">
                        aviso de privacidad
                      </a>{' '}
                      y autorizo que la clínica me contacte para confirmar mi hora.
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={buscarPaciente}
                    disabled={buscando}
                    className="flex w-full items-center justify-center gap-2 rounded-[16px] py-3.5 text-[15px] font-black text-[#071B3A] transition hover:brightness-95 disabled:opacity-60"
                    style={{ backgroundColor: AMBER }}
                  >
                    {buscando ? <Loader2 className="animate-spin" size={18} /> : <IdCard size={18} />}
                    Continuar
                  </button>
                </div>
              )}

              {paciente === 'no_encontrado' && (
                <div className="mt-5 space-y-3">
                  <Aviso>Es tu primera vez con nosotros. Completa tus datos y agendamos tu evaluación.</Aviso>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input aria-label="Nombre" placeholder="Nombre" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
                    <input aria-label="Apellido" placeholder="Apellido" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.apellido} onChange={(e) => setNuevo({ ...nuevo, apellido: e.target.value })} />
                  </div>
                  <input aria-label="Teléfono" inputMode="tel" placeholder="Teléfono (WhatsApp)" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.telefono} onChange={(e) => setNuevo({ ...nuevo, telefono: e.target.value })} />
                  <input aria-label="Correo" inputMode="email" placeholder="Correo (opcional)" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} />
                  <button type="button" onClick={confirmarPacienteNuevo} className="w-full rounded-[16px] py-3.5 text-[15px] font-black text-[#071B3A] transition hover:brightness-95" style={{ backgroundColor: AMBER }}>
                    Continuar
                  </button>
                </div>
              )}

              {paciente && paciente !== 'no_encontrado' && (
                <div className="mt-5 space-y-3">
                  <div className="rounded-[16px] border bg-white px-4 py-3.5" style={{ borderColor: BORDER }}>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Tu ficha</p>
                    <p className="mt-0.5 text-[16px] font-black text-[#071B3A]">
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

                  <label className="flex items-start gap-2.5 rounded-[14px] border px-3.5 py-3" style={{ borderColor: `${AMBER}66`, backgroundColor: `${AMBER}12` }}>
                    <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#B8860B]" checked={aceptaSoloEvaluacion} onChange={(e) => setAceptaSoloEvaluacion(e.target.checked)} />
                    <span className="text-[12.5px] font-semibold leading-relaxed text-[#071B3A]">
                      Entiendo que esta hora es <b>solo para la evaluación</b> ({DURACION_EVALUACION_MIN} minutos). Si vengo a
                      continuar un tratamiento, la hora queda anulada al llegar.
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={cargarHorarios}
                    className="flex w-full items-center justify-center gap-2 rounded-[16px] py-4 text-[16px] font-black text-[#071B3A] transition hover:brightness-95"
                    style={{ background: `linear-gradient(135deg, ${LIMA} 0%, #7FBF2E 100%)` }}
                  >
                    <Clock size={18} /> Ver días y horas <ArrowRight size={17} />
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* Pantalla 4: día y hora */}
          {paso === 'fecha_hora' && (
            <motion.div key="fecha_hora" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="mx-auto max-w-[720px]">
              <h2 className="text-[26px] font-black leading-tight tracking-tight text-[#071B3A] sm:text-[30px]">Elige día y hora</h2>
              <p className="mt-1.5 text-[13.5px] font-semibold leading-relaxed text-slate-500">
                Evaluación de {DURACION_EVALUACION_MIN} minutos con {nombreProfesional}.
              </p>

              {cargando ? (
                <div className="flex items-center justify-center py-14">
                  <Loader2 className="animate-spin text-slate-400" size={28} />
                </div>
              ) : dias.length === 0 ? (
                <div className="mt-5 space-y-2.5">
                  <Aviso tono="alerta">No quedan horas disponibles con esta endodoncista por ahora.</Aviso>
                  <BotonAgendarPorWhatsApp mensaje="Hola, quiero agendar una evaluación de endodoncia con Fonasa" texto="Buscar hora por WhatsApp" />
                </div>
              ) : (
                <>
                  <div className="mt-5 flex gap-2 overflow-x-auto pb-1.5">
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
                          className="flex min-w-[72px] shrink-0 flex-col items-center rounded-[16px] border py-2.5 transition"
                          style={activo ? { backgroundColor: GREEN, borderColor: GREEN, color: '#fff' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                        >
                          <span className="text-[10.5px] font-extrabold uppercase tracking-wide opacity-80">{d.diaNombre}</span>
                          <span className="text-[20px] font-black leading-tight">{d.diaNumero}</span>
                          <span className="text-[9.5px] font-bold opacity-70">{d.slots.length} horas</span>
                        </button>
                      )
                    })}
                  </div>

                  {dia && (
                    <div className="mt-4 border-t pt-4" style={{ borderColor: BORDER }}>
                      <p className="text-[13.5px] font-black text-[#071B3A]">Horas del {fechaLarga(dia.fecha)}</p>
                      <div className="mt-3 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
                        {dia.slots.map((h) => {
                          const activo = hora === h
                          return (
                            <button
                              key={h}
                              type="button"
                              onClick={() => setHora(h)}
                              className="rounded-[12px] border py-2.5 text-[14px] font-extrabold transition"
                              style={activo ? { backgroundColor: GREEN, borderColor: GREEN, color: '#fff' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                            >
                              {h}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  <div className="mt-4">
                    <Aviso>
                      Al enviar, tu hora queda <b>pendiente</b>. La clínica te escribe por WhatsApp para confirmarla.
                    </Aviso>
                  </div>

                  <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <button
                      type="button"
                      onClick={volver}
                      className="flex items-center justify-center gap-2 rounded-[16px] border px-6 py-3.5 text-[14px] font-black text-slate-500 transition hover:bg-white"
                      style={{ borderColor: BORDER }}
                    >
                      <ArrowLeft size={17} /> Volver
                    </button>
                    <button
                      type="button"
                      onClick={confirmarCita}
                      disabled={!hora || agendando}
                      className="flex flex-1 items-center justify-center gap-2.5 rounded-[18px] py-4 text-[16px] font-black text-[#071B3A] transition hover:brightness-95 disabled:opacity-45 sm:max-w-[420px]"
                      style={{ background: `linear-gradient(135deg, ${LIMA} 0%, #7FBF2E 100%)` }}
                    >
                      {agendando ? <Loader2 className="animate-spin" size={19} /> : <CalendarCheck size={19} />}
                      Solicitar mi evaluación gratis
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* Listo */}
          {paso === 'exito' && (
            <motion.div key="exito" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: EASE }} className="mx-auto max-w-[560px] py-4 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full" style={{ backgroundColor: `${AMBER}22`, color: '#B8860B' }}>
                <Hourglass size={36} />
              </div>
              <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#B8860B]">Pendiente de confirmación</p>
              <h2 className="mt-1.5 text-[28px] font-black tracking-tight text-[#071B3A]">¡Listo, recibimos tu solicitud!</h2>
              <p className="mx-auto mt-2 max-w-sm text-[13.5px] font-semibold leading-relaxed text-slate-500">
                Reservamos tu evaluación del <b className="text-[#071B3A]">{dia ? fechaLarga(dia.fecha) : ''}</b> a las{' '}
                <b className="text-[#071B3A]">{hora}</b> con {nombreProfesional}.
              </p>

              <div className="mt-4 text-left">
                <Aviso>
                  La clínica te escribe por WhatsApp para aprobarla. Queda confirmada recién cuando te respondemos.
                  Cualquier cosa, escríbenos al {WHATSAPP_CLINICA_LABEL}.
                </Aviso>
              </div>

              <a
                href={enlaceWhatsApp(`Hola, agendé una evaluación de endodoncia para el ${dia?.fecha ?? ''} a las ${hora ?? ''}. ¿Me la pueden confirmar?`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 flex items-center justify-center gap-2 rounded-[16px] bg-[#25D366] px-5 py-3.5 text-[14px] font-black text-white transition hover:brightness-95"
              >
                <MessageCircle size={18} /> Avisar por WhatsApp
              </a>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <p className="mx-auto mt-3 max-w-[620px] rounded-[14px] border border-rose-200 bg-rose-50 px-3.5 py-3 text-[12.5px] font-bold leading-relaxed text-rose-700">
            {error}
          </p>
        )}

        <p className="mt-6 text-center text-[11px] font-semibold text-slate-400">
          Centro Médico y Dental Dignidad SpA · Que sonreír sea costumbre
          <br />
          <a href="/privacidad" className="underline underline-offset-2 hover:text-[#0A9BB8]">
            Aviso de privacidad
          </a>
        </p>
      </div>
    </>
  )
}
