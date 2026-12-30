'use client'

// Agendamiento embebido en la landing de Fonasa: va directo a las endodoncistas.
// Usa las mismas APIs que /agendar (/api/especialidades, /api/profesionales-publico,
// /api/disponibilidad, /api/buscar-paciente, /api/crear-cita), así que una hora pedida
// desde acá llega a la agenda igual que cualquier otra: pendiente de validación.

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, CalendarCheck, Check, Clock, Hourglass, IdCard, Loader2, MessageCircle, TriangleAlert } from 'lucide-react'
import { BotonAgendarPorWhatsApp, WHATSAPP_CLINICA_LABEL, enlaceWhatsApp } from '../_components/Marca'
import type { Endodoncista } from './endodoncistas'

const NAVY = '#071B3A'
const AMBER = '#FDB92B'
const TEAL = '#0A9BB8'
const GREEN = '#6B9A2A'
const BORDER = '#E3EAF2'
const EASE = [0.22, 1, 0.36, 1] as const

const DURACION_EVALUACION_MIN = 15
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const FALTA_PRIVACIDAD = 'Para continuar, marca que leíste el aviso de privacidad.'

type Profesional = Endodoncista
type Paciente = { esNuevo: boolean; nombre: string; apellido: string; rut: string; telefono: string | null; email?: string }
type DiaDisponible = { fecha: string; diaNombre: string; diaNumero: number; slots: string[] }
type Paso = 'profesional' | 'documento' | 'fecha_hora' | 'exito'

const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** "2027-01-08" → "jueves 8 de enero" (sin pasar por Date, que mueve el día por la zona horaria) */
function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number)
  const diaSemana = new Date(Date.UTC(a, m - 1, d)).getUTCDay()
  return `${DIAS_LARGOS[diaSemana]} ${d} de ${MESES[m - 1]}`
}

/** Los nombres vienen en mayúsculas y con espacios de más desde la ficha */
function nombreBonito(texto: string) {
  return texto
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|\s|-)([a-záéíóúñ])/g, (_, sep, letra) => sep + letra.toUpperCase())
}

const inputClass =
  'w-full rounded-[14px] border bg-white px-4 py-3 text-[15px] font-bold text-[#071B3A] outline-none transition placeholder:font-semibold placeholder:text-slate-400 focus:border-[#0A9BB8]'

const PASOS: { clave: Paso; texto: string }[] = [
  { clave: 'profesional', texto: 'Doctora' },
  { clave: 'documento', texto: 'Tus datos' },
  { clave: 'fecha_hora', texto: 'Fecha y hora' },
]

function IndicadorPasos({ paso }: { paso: Paso }) {
  const actual = PASOS.findIndex((p) => p.clave === paso)
  return (
    <ol className="mb-4 flex items-center gap-1.5">
      {PASOS.map((p, i) => {
        const hecho = i < actual
        const activo = i === actual
        return (
          <li key={p.clave} className="flex flex-1 items-center gap-1.5">
            <span className="flex items-center gap-1.5">
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black transition"
                style={
                  hecho
                    ? { backgroundColor: TEAL, color: '#fff' }
                    : activo
                      ? { backgroundColor: NAVY, color: '#fff' }
                      : { backgroundColor: '#E8EEF6', color: '#94A3B8' }
                }
              >
                {hecho ? <Check size={13} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className="whitespace-nowrap text-[10.5px] font-extrabold uppercase tracking-wide"
                style={{ color: activo ? NAVY : hecho ? TEAL : '#94A3B8' }}
              >
                {p.texto}
              </span>
            </span>
            {i < PASOS.length - 1 && <span className="h-px flex-1 bg-[#E3EAF2]" />}
          </li>
        )
      })}
    </ol>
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

export default function AgendarEndodoncia({ endodoncistas }: { endodoncistas: Endodoncista[] }) {
  const [paso, setPaso] = useState<Paso>('profesional')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const profesionales = endodoncistas
  const [profesional, setProfesional] = useState<Profesional | null>(null)
  // En el primer paso la doctora se marca y recién al continuar se fija,
  // para que se pueda comparar a las dos antes de avanzar.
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

  const continuarConLaDoctora = () => {
    if (!marcada) return setError('Elige con qué endodoncista quieres atenderte.')
    setError('')
    setProfesional(marcada)
    setPaso('documento')
  }

  const buscarPaciente = async () => {
    setError('')
    if (!documento.trim()) return setError('Escribe tu documento')
    if (!aceptaPrivacidad) return setError(FALTA_PRIVACIDAD)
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
    }
  }

  const nombreProfesional = profesional ? `Dra. ${nombreBonito(`${profesional.nombre} ${profesional.apellido}`)}` : ''

  return (
    <div
      className="overflow-hidden rounded-[22px] border bg-white p-4 shadow-[0_14px_34px_-26px_rgba(7,27,58,0.7)] sm:p-5"
      style={{ borderColor: BORDER }}
    >
      {paso !== 'exito' && <IndicadorPasos paso={paso} />}

      {paso !== 'profesional' && paso !== 'exito' && (
        <button
          type="button"
          onClick={volver}
          className="mb-3 inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-slate-500 transition hover:text-[#0A9BB8]"
        >
          <ArrowLeft size={15} /> Volver
        </button>
      )}

      <AnimatePresence mode="wait">
        {/* ── Paso 1: elegir endodoncista ────────────────────────────── */}
        {paso === 'profesional' && (
          <motion.div key="profesional" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
            <h3 className="text-[22px] font-black leading-tight tracking-tight text-[#071B3A]">
              Elige la doctora que te atenderá
            </h3>
            <p className="mt-1.5 text-[13px] font-semibold leading-relaxed text-slate-500">
              Las dos son endodoncistas y atienden con convenio Fonasa. Después eliges el día y la hora.
            </p>

            {cargando ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="animate-spin text-slate-400" size={26} />
              </div>
            ) : profesionales.length === 0 ? (
              <div className="mt-4 space-y-2.5">
                <Aviso tono="alerta">En este momento no podemos mostrar las horas en línea.</Aviso>
                <BotonAgendarPorWhatsApp mensaje="Hola, quiero agendar una evaluación de endodoncia con Fonasa" texto="Agendar por WhatsApp" />
              </div>
            ) : (
              <>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {profesionales.map((p) => {
                    const elegida = marcada?.id === p.id
                    const nombre = nombreBonito(`${p.nombre} ${p.apellido}`)
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={elegida}
                        onClick={() => {
                          setError('')
                          setMarcada(p)
                        }}
                        className="relative flex items-center gap-3 overflow-hidden rounded-[20px] border-2 p-3 text-left transition"
                        style={
                          elegida
                            ? { borderColor: TEAL, backgroundColor: '#fff', boxShadow: `0 0 0 4px ${TEAL}1F` }
                            : { borderColor: BORDER, backgroundColor: '#F6F9FD' }
                        }
                      >
                        {p.foto ? (
                          <Image
                            src={p.foto}
                            alt={`Dra. ${nombre}`}
                            width={104}
                            height={104}
                            className="h-[88px] w-[88px] shrink-0 rounded-[16px] object-cover sm:h-[104px] sm:w-[104px]"
                          />
                        ) : (
                          <span
                            className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[16px] text-[26px] font-black text-white sm:h-[104px] sm:w-[104px]"
                            style={{ backgroundColor: GREEN }}
                          >
                            {p.nombre.trim().charAt(0)}
                          </span>
                        )}

                        <span className="min-w-0 flex-1 pr-6">
                          <span className="block text-[15px] font-black leading-tight text-[#071B3A]">Dra. {nombre}</span>
                          <span className="mt-1 block text-[12px] font-bold text-slate-500">Endodoncista</span>
                          <span
                            className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold"
                            style={{ backgroundColor: `${TEAL}14`, color: '#0A7A91' }}
                          >
                            Tratamiento de conducto
                          </span>
                        </span>

                        <span
                          className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full border-2 transition"
                          style={
                            elegida
                              ? { backgroundColor: TEAL, borderColor: TEAL, color: '#fff' }
                              : { borderColor: '#CBD5E1', backgroundColor: '#fff' }
                          }
                        >
                          {elegida && <Check size={14} strokeWidth={3} />}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={continuarConLaDoctora}
                  disabled={!marcada}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-[16px] py-3.5 text-[15px] font-black text-[#071B3A] transition hover:brightness-95 disabled:opacity-50"
                  style={{ backgroundColor: AMBER }}
                >
                  Continuar <ArrowRight size={18} />
                </button>
              </>
            )}
          </motion.div>
        )}

        {/* ── Paso 2: identificarse ──────────────────────────────────── */}
        {paso === 'documento' && (
          <motion.div key="documento" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
            <h3 className="text-[22px] font-black leading-tight tracking-tight text-[#071B3A]">¿Quién viene a la evaluación?</h3>
            <p className="mt-1.5 text-[13.5px] font-semibold leading-relaxed text-slate-500">Agendando con {nombreProfesional}.</p>

            {!paciente && (
              <div className="mt-4 space-y-3">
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
                      style={
                        esOtroDocumento === op.otro
                          ? { backgroundColor: NAVY, borderColor: NAVY, color: '#fff' }
                          : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }
                      }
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

                <label className="flex items-start gap-2.5 rounded-[14px] border bg-[#F6F9FD] px-3.5 py-3" style={{ borderColor: BORDER }}>
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#0A9BB8]"
                    checked={aceptaPrivacidad}
                    onChange={(e) => setAceptaPrivacidad(e.target.checked)}
                  />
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
              <div className="mt-4 space-y-3">
                <Aviso>Es tu primera vez con nosotros. Completa tus datos y agendamos tu evaluación.</Aviso>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input aria-label="Nombre" placeholder="Nombre" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} />
                  <input aria-label="Apellido" placeholder="Apellido" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.apellido} onChange={(e) => setNuevo({ ...nuevo, apellido: e.target.value })} />
                </div>
                <input aria-label="Teléfono" inputMode="tel" placeholder="Teléfono (WhatsApp)" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.telefono} onChange={(e) => setNuevo({ ...nuevo, telefono: e.target.value })} />
                <input aria-label="Correo" inputMode="email" placeholder="Correo (opcional)" className={inputClass} style={{ borderColor: BORDER }} value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} />
                <button
                  type="button"
                  onClick={confirmarPacienteNuevo}
                  className="w-full rounded-[16px] py-3.5 text-[15px] font-black text-[#071B3A] transition hover:brightness-95"
                  style={{ backgroundColor: AMBER }}
                >
                  Continuar
                </button>
              </div>
            )}

            {paciente && paciente !== 'no_encontrado' && (
              <div className="mt-4 space-y-3">
                <div className="rounded-[16px] border bg-[#F6F9FD] px-4 py-3.5" style={{ borderColor: BORDER }}>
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
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#B8860B]"
                    checked={aceptaSoloEvaluacion}
                    onChange={(e) => setAceptaSoloEvaluacion(e.target.checked)}
                  />
                  <span className="text-[12.5px] font-semibold leading-relaxed text-[#071B3A]">
                    Entiendo que esta hora es <b>solo para la evaluación</b> ({DURACION_EVALUACION_MIN} minutos). Si vengo a continuar un tratamiento, la hora queda anulada al llegar.
                  </span>
                </label>

                <button
                  type="button"
                  onClick={cargarHorarios}
                  className="flex w-full items-center justify-center gap-2 rounded-[16px] py-3.5 text-[15px] font-black text-[#071B3A] transition hover:brightness-95"
                  style={{ backgroundColor: AMBER }}
                >
                  <Clock size={18} /> Ver días y horas
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* ── Paso 3: día y hora ─────────────────────────────────────── */}
        {paso === 'fecha_hora' && (
          <motion.div key="fecha_hora" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
            <h3 className="text-[22px] font-black leading-tight tracking-tight text-[#071B3A]">Elige día y hora</h3>
            <p className="mt-1.5 text-[13.5px] font-semibold leading-relaxed text-slate-500">
              Evaluación de {DURACION_EVALUACION_MIN} minutos con {nombreProfesional}.
            </p>

            {cargando ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="animate-spin text-slate-400" size={26} />
              </div>
            ) : dias.length === 0 ? (
              <div className="mt-4 space-y-2.5">
                <Aviso tono="alerta">No quedan horas disponibles con esta endodoncista por ahora.</Aviso>
                <BotonAgendarPorWhatsApp mensaje="Hola, quiero agendar una evaluación de endodoncia con Fonasa" texto="Buscar hora por WhatsApp" />
              </div>
            ) : (
              <>
                <div className="mt-4 flex gap-2 overflow-x-auto pb-1.5">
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
                        className="flex min-w-[66px] shrink-0 flex-col items-center rounded-[16px] border py-2.5 transition"
                        style={activo ? { backgroundColor: GREEN, borderColor: GREEN, color: '#fff' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                      >
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wide opacity-80">{d.diaNombre}</span>
                        <span className="text-[19px] font-black leading-tight">{d.diaNumero}</span>
                        <span className="text-[9.5px] font-bold opacity-70">{d.slots.length} horas</span>
                      </button>
                    )
                  })}
                </div>

                {dia && (
                  <div className="mt-4 border-t pt-4" style={{ borderColor: BORDER }}>
                    <p className="text-[13px] font-black text-[#071B3A]">Horas del {fechaLarga(dia.fecha)}</p>
                    <div className="mt-3 grid max-h-52 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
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

                <button
                  type="button"
                  onClick={confirmarCita}
                  disabled={!hora || agendando}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-[16px] py-4 text-[16px] font-black text-[#071B3A] transition hover:brightness-95 disabled:opacity-50"
                  style={{ backgroundColor: AMBER }}
                >
                  {agendando ? <Loader2 className="animate-spin" size={19} /> : <CalendarCheck size={19} />}
                  Solicitar mi evaluación gratis
                </button>
              </>
            )}
          </motion.div>
        )}

        {/* ── Listo ──────────────────────────────────────────────────── */}
        {paso === 'exito' && (
          <motion.div key="exito" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: EASE }} className="py-2 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full" style={{ backgroundColor: `${AMBER}22`, color: '#B8860B' }}>
              <Hourglass size={36} />
            </div>
            <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#B8860B]">Pendiente de confirmación</p>
            <h3 className="mt-1.5 text-[26px] font-black tracking-tight text-[#071B3A]">¡Listo, recibimos tu solicitud!</h3>
            <p className="mx-auto mt-2 max-w-sm text-[13.5px] font-semibold leading-relaxed text-slate-500">
              Reservamos tu evaluación del <b className="text-[#071B3A]">{dia ? fechaLarga(dia.fecha) : ''}</b> a las{' '}
              <b className="text-[#071B3A]">{hora}</b> con {nombreProfesional}.
            </p>

            <div className="mt-4 text-left">
              <Aviso>
                La clínica te escribe por WhatsApp para aprobarla. Queda confirmada recién cuando te respondemos. Cualquier cosa,
                escríbenos al {WHATSAPP_CLINICA_LABEL}.
              </Aviso>
            </div>

            <a
              href={enlaceWhatsApp(
                `Hola, agendé una evaluación de endodoncia para el ${dia?.fecha ?? ''} a las ${hora ?? ''}. ¿Me la pueden confirmar?`
              )}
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
        <p className="mt-3 rounded-[14px] border border-rose-200 bg-rose-50 px-3.5 py-3 text-[12.5px] font-bold leading-relaxed text-rose-700">
          {error}
        </p>
      )}
    </div>
  )
}
