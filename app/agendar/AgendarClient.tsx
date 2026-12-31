'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { Dancing_Script } from 'next/font/google'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  CalendarCheck,
  ChevronRight,
  Clock,
  Footprints,
  Hourglass,
  IdCard,
  Loader2,
  MessageCircle,
  Search,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  TriangleAlert,
  Users,
} from 'lucide-react'
import {
  AMBER,
  BotonAgendarPorWhatsApp,
  BrandBar,
  MAGENTA,
  NAVY,
  TEAL,
  WHATSAPP_BOT_LABEL,
  WHATSAPP_CLINICA_LABEL,
  enlaceBot,
  enlaceWhatsApp,
} from '../_components/Marca'
import {
  AZUL_DEGRADADO,
  Aviso,
  BORDER,
  BotonLima,
  CIAN,
  CLARO,
  Curva,
  EASE,
  IndicadorPasos,
  LIMA_OSCURO,
  LogoDignidad,
  LucesEncabezado,
  SOMBRA_PASTILLA,
} from '../_components/Flujo'
import { fuenteMarca } from '../_components/fuente'
import { fotoPublica, iniciales, nombrePublico } from '@/lib/equipo'
import { esProfesionalPublico } from '@/lib/profesionalesOcultos'
import { vieneDeMeta } from '@/lib/origenReserva'

const scriptFont = Dancing_Script({ subsets: ['latin'], display: 'swap' })

// Agendamiento online = SOLO evaluaciones
const DURACION_EVALUACION_MIN = 15

const TEXTO_ANULACION =
  'Si agendas esta hora para algo que no es una evaluación (por ejemplo, continuar un tratamiento), al llegar a la clínica tu hora quedará anulada.'

const FALTA_PRIVACIDAD = 'Para continuar, marca que leíste el aviso de privacidad.'

type Especialidad = { id: string; nombre: string; cantidadProfesionales: number }
type Profesional = { id: string; user_id: string; nombre: string; apellido: string; especialidades: string[] }
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Con ficha, el servidor solo entrega un nombre parcial ("Ana P."): cualquiera podría escribir el RUT de otra persona
type Paciente = { esNuevo: boolean; nombre: string; apellido: string; rut: string; telefono: string | null; email?: string }
type DiaDisponible = { fecha: string; diaNombre: string; diaNumero: number; slots: string[] }
type Paso = 'inicio' | 'especialidades' | 'profesionalesPorEspecialidad' | 'profesionales' | 'documento' | 'fecha_hora' | 'exito'

const PASOS = ['Profesional', 'Tus datos', 'Fecha y hora']

const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** "2027-01-08" → "viernes 8 de enero" (en UTC, para que la zona horaria no mueva el día) */
function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number)
  return `${DIAS_LARGOS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]} ${d} de ${MESES[m - 1]}`
}

function iconoDe(especialidad: string) {
  const v = especialidad.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  if (v.includes('ortodon') || v.includes('odontopedi')) return Baby
  if (v.includes('endodon')) return Stethoscope
  if (v.includes('rehabil') || v.includes('estet') || v.includes('protesis')) return Sparkles
  if (v.includes('podolog')) return Footprints
  if (v.includes('implant') || v.includes('cirug') || v.includes('maxilofacial')) return ShieldCheck
  return Smile
}

const inputClass =
  'w-full rounded-[16px] border bg-white px-4 py-3 text-[15px] font-bold text-[#071B3A] outline-none transition placeholder:font-semibold placeholder:text-slate-400 focus:border-[#0A9BB8] focus:ring-2 focus:ring-[#0A9BB8]/10'

const pantalla = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.28, ease: EASE },
}

export default function AgendarClient() {
  const cuerpo = useRef<HTMLDivElement>(null)
  const [avisoAceptado, setAvisoAceptado] = useState(false)
  const [paso, setPaso] = useState<Paso>('inicio')
  const [cargando, setCargando] = useState(false)
  const [agendando, setAgendando] = useState(false)
  const [error, setError] = useState('')

  const [especialidades, setEspecialidades] = useState<Especialidad[]>([])
  const [profesionales, setProfesionales] = useState<Profesional[]>([])
  const [especialidadSeleccionada, setEspecialidadSeleccionada] = useState<Especialidad | null>(null)
  const [profesionalSeleccionado, setProfesionalSeleccionado] = useState<Profesional | null>(null)

  const [esOtroDocumento, setEsOtroDocumento] = useState(false)
  const [documento, setDocumento] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [pacienteEncontrado, setPacienteEncontrado] = useState<Paciente | null | 'no_encontrado'>(null)
  const [aceptaSoloEvaluacion, setAceptaSoloEvaluacion] = useState(false)
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(false)

  const [creandoNuevo, setCreandoNuevo] = useState(false)
  const [datosNuevoPaciente, setDatosNuevoPaciente] = useState({ nombre: '', apellido: '', rut: '', telefono: '', email: '' })
  // Correo opcional del paciente con ficha, para enviarle el aviso de la solicitud
  const [correoAviso, setCorreoAviso] = useState('')

  const [diasDisponibles, setDiasDisponibles] = useState<DiaDisponible[]>([])
  const [diaSeleccionado, setDiaSeleccionado] = useState<DiaDisponible | null>(null)
  const [horaSeleccionada, setHoraSeleccionada] = useState<string | null>(null)

  const irAEspecialidades = async () => {
    setError('')
    setPaso('especialidades')
    setCargando(true)
    try {
      const res = await fetch('/api/especialidades')
      if (!res.ok) throw new Error()
      setEspecialidades(await res.json())
    } catch {
      setEspecialidades([])
      setError('No pudimos cargar las especialidades.')
    } finally {
      setCargando(false)
    }
  }

  const irAProfesionales = async () => {
    setError('')
    setPaso('profesionales')
    setCargando(true)
    try {
      const res = await fetch('/api/profesionales-publico')
      if (!res.ok) throw new Error()
      const data: Profesional[] = await res.json()
      setProfesionales(data.filter(esProfesionalPublico))
    } catch {
      setProfesionales([])
      setError('No pudimos cargar los profesionales.')
    } finally {
      setCargando(false)
    }
  }

  const seleccionarEspecialidad = async (esp: Especialidad) => {
    setError('')
    setEspecialidadSeleccionada(esp)
    setPaso('profesionalesPorEspecialidad')
    setCargando(true)
    try {
      const res = await fetch(`/api/profesionales-publico?especialidadId=${esp.id}`)
      if (!res.ok) throw new Error()
      const data: Profesional[] = await res.json()
      setProfesionales(data.filter(esProfesionalPublico))
    } catch {
      setProfesionales([])
      setError('No pudimos cargar los profesionales de esta especialidad.')
    } finally {
      setCargando(false)
    }
  }

  const buscarPaciente = async () => {
    setError('')
    if (!documento.trim()) return setError('Ingresa tu documento')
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
        setPacienteEncontrado('no_encontrado')
        setDatosNuevoPaciente((prev) => ({ ...prev, rut: documento }))
      } else if (!data.paciente.activo) {
        setError('No pudimos continuar en línea. Escríbenos por WhatsApp y te ayudamos a agendar.')
        setPacienteEncontrado(null)
      } else {
        setPacienteEncontrado({ esNuevo: false, nombre: data.paciente.nombre, apellido: '', rut: documento.trim(), telefono: null })
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Ocurrió un error al buscar tu ficha.')
    } finally {
      setBuscando(false)
    }
  }

  const cargarHorarios = async () => {
    if (!profesionalSeleccionado) return
    setError('')
    setPaso('fecha_hora')
    setCargando(true)
    setHoraSeleccionada(null)
    try {
      const res = await fetch(`/api/disponibilidad?userId=${profesionalSeleccionado.user_id}&profId=${profesionalSeleccionado.id}`)
      if (!res.ok) throw new Error()
      const data = await res.json()
      setDiasDisponibles(data)
      setDiaSeleccionado(data.length > 0 ? data[0] : null)
    } catch {
      setError('Error al cargar los horarios.')
    } finally {
      setCargando(false)
    }
  }

  const confirmarCita = async () => {
    if (!pacienteEncontrado || pacienteEncontrado === 'no_encontrado' || !profesionalSeleccionado || !diaSeleccionado || !horaSeleccionada) return
    setAgendando(true)
    setError('')
    try {
      const res = await fetch('/api/crear-cita', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documento: pacienteEncontrado.rut,
          pacienteNuevo: pacienteEncontrado.esNuevo ? pacienteEncontrado : null,
          profesionalId: profesionalSeleccionado.user_id,
          fecha: diaSeleccionado.fecha,
          hora: horaSeleccionada,
          esOtroDocumento,
          aceptaPrivacidad,
          email: pacienteEncontrado.esNuevo ? (pacienteEncontrado.email || '') : correoAviso.trim().toLowerCase(),
          pagina: 'agendar',
          desdeMeta: vieneDeMeta(window.location.search),
        }),
      })
      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Error al agendar')
      }
      setPaso('exito')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Ocurrió un error al agendar. Esa hora podría ya estar ocupada, recarga e intenta de nuevo.')
    } finally {
      setAgendando(false)
    }
  }

  const volver = () => {
    setError('')
    if (paso === 'fecha_hora') setPaso('documento')
    else if (paso === 'documento') {
      setPacienteEncontrado(null)
      setAceptaSoloEvaluacion(false)
      setCreandoNuevo(false)
      setPaso(especialidadSeleccionada ? 'profesionalesPorEspecialidad' : 'profesionales')
    } else if (paso === 'profesionalesPorEspecialidad') setPaso('especialidades')
    else if (paso === 'profesionales' || paso === 'especialidades') {
      setPaso('inicio')
      setEspecialidadSeleccionada(null)
    }
  }

  const seleccionarProfesional = (profesional: Profesional) => {
    setError('')
    setProfesionalSeleccionado(profesional)
    setPaso('documento')
  }

  const ficha = pacienteEncontrado && pacienteEncontrado !== 'no_encontrado' && !creandoNuevo ? pacienteEncontrado : null
  const registrando = !ficha && (pacienteEncontrado === 'no_encontrado' || creandoNuevo)
  const nombreProfesional = profesionalSeleccionado ? nombrePublico(profesionalSeleccionado) : ''

  const continuarConFicha = () => {
    if (!aceptaSoloEvaluacion) return setError('Para continuar, marca que entiendes que esta hora es solo para evaluación.')
    if (correoAviso.trim() && !EMAIL_VALIDO.test(correoAviso.trim())) return setError('Revisa tu correo: debe tener el formato nombre@dominio.cl')
    setError('')
    void cargarHorarios()
  }

  const registrarYContinuar = () => {
    const d = datosNuevoPaciente
    if (!d.nombre.trim() || !d.apellido.trim() || !d.rut.trim() || !d.telefono.trim()) return setError('Completa nombre, apellido, RUT y teléfono para continuar.')
    if (d.email.trim() && !EMAIL_VALIDO.test(d.email.trim())) return setError('Revisa tu correo: debe tener el formato nombre@dominio.cl')
    setError('')
    setPacienteEncontrado({ esNuevo: true, nombre: d.nombre, apellido: d.apellido, rut: d.rut, telefono: d.telefono, email: d.email.trim().toLowerCase() })
    setCreandoNuevo(false)
    void cargarHorarios()
  }

  const eligiendo = paso === 'especialidades' || paso === 'profesionales' || paso === 'profesionalesPorEspecialidad'
  const indicePaso = eligiendo ? 0 : paso === 'documento' ? 1 : 2
  const bajada =
    paso === 'especialidades'
      ? '¿Qué especialidad necesitas?'
      : paso === 'profesionales'
        ? 'Elige con quién quieres atenderte'
        : paso === 'profesionalesPorEspecialidad'
          ? `${especialidadSeleccionada?.nombre}: elige tu profesional`
          : paso === 'documento'
            ? '¿Quién viene a la evaluación?'
            : paso === 'fecha_hora'
              ? 'Elige el día y la hora'
              : 'Tu solicitud quedó enviada'

  return (
    <main className={`${fuenteMarca.className} relative h-[100dvh] w-full overflow-hidden bg-[#071B3A]`}>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/fondo-agendar.webp')" }}
      />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[#071B3A]/[0.28]" />

      <div className="relative z-10 flex h-[100dvh] w-full items-center justify-center p-2.5 sm:p-5">
        {/* La tarjeta nunca pasa el alto de la pantalla: el encabezado y los botones quedan
            siempre a la vista y, si algo no cabe, se desliza solo la parte del medio. */}
        <section className="flex max-h-full w-full max-w-[1120px] flex-col overflow-hidden rounded-[26px] bg-[#F7FAFD] shadow-[0_28px_90px_-25px_rgba(7,27,58,0.65)] ring-1 ring-white/50 sm:rounded-[28px]">
          <BrandBar />

          {/* ── Encabezado ───────────────────────────────────────────── */}
          <header className="relative shrink-0 overflow-hidden" style={{ background: AZUL_DEGRADADO }}>
            <LucesEncabezado />
            <div className={`relative px-5 pt-4 sm:px-8 ${paso === 'inicio' ? 'pb-10 sm:pb-14' : 'pb-8 sm:pb-11'}`}>
              <div className="flex items-center justify-between gap-3">
                <LogoDignidad />
                {paso !== 'inicio' && paso !== 'exito' && <IndicadorPasos pasos={PASOS} actual={indicePaso} />}
              </div>

              {paso === 'inicio' ? (
                <div className="mt-4 flex items-center justify-between gap-6 sm:mt-6">
                  <div className="min-w-0">
                    <h1 className="text-[34px] font-black leading-[0.95] tracking-tight text-white sm:text-[50px]">Agenda tu evaluación</h1>
                    <p className={`${scriptFont.className} mt-1.5 text-[23px] leading-none text-[#8BE0F2] sm:mt-2 sm:text-[30px]`}>Que sonreír sea costumbre</p>
                    <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[12.5px] font-extrabold text-white sm:mt-4 sm:text-[14px]">
                      <Clock size={15} style={{ color: AMBER }} /> Gratis · {DURACION_EVALUACION_MIN} minutos · solo evaluación
                    </p>
                  </div>
                  <EquipoPortada />
                </div>
              ) : (
                <div className="mt-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h1 className="text-[23px] font-black leading-none tracking-tight text-white sm:text-[32px]">Agenda tu evaluación</h1>
                    <p className="mt-2 border-l-[4px] pl-3 text-[14px] font-semibold leading-snug text-white/85 sm:mt-3 sm:text-[17px]" style={{ borderColor: CIAN }}>
                      {bajada}
                    </p>
                  </div>
                  {profesionalSeleccionado && !eligiendo && (
                    <div className="flex shrink-0 items-center gap-3">
                      <div className="hidden text-right sm:block">
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/50">{paso === 'exito' ? 'Tu evaluación con' : 'Agendando con'}</p>
                        <p className="text-[16px] font-black leading-tight text-white">{nombreProfesional}</p>
                      </div>
                      <Retrato persona={profesionalSeleccionado} className="h-[58px] w-[58px] rounded-full text-[20px] ring-[3px] ring-[#22B3CF] sm:h-[72px] sm:w-[72px]" />
                    </div>
                  )}
                </div>
              )}
            </div>
            <Curva />
          </header>

          {/* ── Contenido ────────────────────────────────────────────── */}
          <div ref={cuerpo} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3 sm:px-8 sm:pb-5" style={{ background: `linear-gradient(180deg, ${CLARO} 0%, #F7FAFD 55%)` }}>
            <AnimatePresence mode="wait" initial={false} onExitComplete={() => cuerpo.current?.scrollTo({ top: 0 })}>
              {paso === 'inicio' && (
                <motion.div key="inicio" {...pantalla}>
                  <h2 className="text-[18px] font-black tracking-tight text-[#071B3A] sm:text-[21px]">¿Cómo quieres buscar?</h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 sm:gap-4">
                    <OpcionInicio icono={Users} titulo="Por especialidad" texto="Ortodoncia, implantes y más" onClick={irAEspecialidades} />
                    <OpcionInicio icono={Stethoscope} titulo="Por profesional" texto="Elige a tu doctor o doctora" onClick={irAProfesionales} />
                  </div>
                  <div className="mt-3 sm:mt-4">
                    <Aviso tono="alerta">
                      Esta hora es <b>solo para evaluación</b> y queda <b>pendiente</b> hasta que la clínica la valide por WhatsApp. Si no es para evaluación, <b style={{ color: MAGENTA }}>queda anulada</b>.
                    </Aviso>
                  </div>
                </motion.div>
              )}

              {paso === 'especialidades' && (
                <motion.div key="especialidades" {...pantalla}>
                  {cargando ? (
                    <Cargando />
                  ) : especialidades.length === 0 ? (
                    <SinResultados mensaje={error || 'No hay especialidades disponibles.'} />
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-3">
                      {especialidades.map((esp) => {
                        const Icono = iconoDe(esp.nombre)
                        return (
                          <button
                            key={esp.id}
                            type="button"
                            onClick={() => seleccionarEspecialidad(esp)}
                            className="group flex flex-col items-start gap-2 rounded-[20px] bg-white p-3 text-left sm:flex-row sm:items-center sm:gap-3.5 outline-none ring-[#22B3CF] transition hover:-translate-y-0.5 hover:ring-2 focus-visible:ring-2 sm:p-4"
                            style={{ boxShadow: SOMBRA_PASTILLA }}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] sm:h-12 sm:w-12 sm:rounded-[14px]" style={{ backgroundColor: `${CIAN}1A`, color: TEAL }}>
                              <Icono className="h-5 w-5 sm:h-6 sm:w-6" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[15px] font-black leading-tight text-[#071B3A] sm:text-[16.5px]">{esp.nombre}</span>
                              <span className="mt-0.5 block text-[12.5px] font-bold text-slate-500">
                                {esp.cantidadProfesionales} {esp.cantidadProfesionales === 1 ? 'profesional' : 'profesionales'}
                              </span>
                            </span>
                            <ChevronRight className="hidden shrink-0 text-slate-400 transition group-hover:translate-x-1 sm:block" size={20} />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {(paso === 'profesionales' || paso === 'profesionalesPorEspecialidad') && (
                <motion.div key="profesionales" {...pantalla}>
                  {cargando ? (
                    <Cargando />
                  ) : profesionales.length === 0 ? (
                    <SinResultados mensaje={error || 'No hay profesionales disponibles.'} whatsapp="Hola, quiero agendar una hora" />
                  ) : (
                    <div className={`grid gap-2.5 sm:grid-cols-2 sm:gap-3.5 ${profesionales.length > 4 ? 'lg:grid-cols-3' : ''}`}>
                      {profesionales.map((p) => (
                        <TarjetaProfesional key={p.id} profesional={p} grande={profesionales.length <= 4} onClick={() => seleccionarProfesional(p)} />
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {paso === 'documento' && (
                <motion.div key="documento" {...pantalla} className="mx-auto w-full max-w-[680px]">
                  <p className="mb-2.5 text-[13.5px] font-bold text-slate-500 sm:hidden">Agendando con <b className="text-[#071B3A]">{nombreProfesional}</b></p>
                  <div className="rounded-[24px] bg-white p-4 sm:p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                    {ficha ? (
                      <div className="space-y-3.5">
                        <div className="flex items-center gap-3 rounded-[16px] px-4 py-3" style={{ backgroundColor: CLARO }}>
                          <IdCard className="shrink-0" style={{ color: TEAL }} size={24} />
                          <div>
                            <p className="text-[17px] font-black leading-tight text-[#071B3A]">{ficha.nombre} {ficha.apellido}</p>
                            <p className="mt-0.5 text-[12.5px] font-bold text-slate-500">{esOtroDocumento ? 'Documento' : 'RUT'}: {ficha.rut}</p>
                          </div>
                        </div>

                        <RecordatorioEvaluacion nombre={ficha.nombre} acepta={aceptaSoloEvaluacion} onChange={(v) => { setAceptaSoloEvaluacion(v); setError('') }} />

                        {!ficha.esNuevo && (
                          <div>
                            <label htmlFor="correo-aviso" className="text-[13px] font-black text-[#071B3A]">Tu correo (opcional)</label>
                            <input
                              id="correo-aviso"
                              type="email"
                              inputMode="email"
                              autoComplete="email"
                              placeholder="nombre@correo.cl"
                              value={correoAviso}
                              onChange={(e) => { setCorreoAviso(e.target.value); setError('') }}
                              className={`${inputClass} mt-1.5`}
                              style={{ borderColor: BORDER }}
                            />
                            <p className="mt-1.5 text-[12px] font-semibold text-slate-500">Si lo escribes, te enviaremos el detalle de tu solicitud y el recordatorio de tu hora.</p>
                          </div>
                        )}
                      </div>
                    ) : registrando ? (
                      <FormularioPacienteNuevo data={datosNuevoPaciente} setData={setDatosNuevoPaciente} creandoNuevo={creandoNuevo} />
                    ) : (
                      <div className="space-y-3.5">
                        <div className="flex gap-2">
                          {[{ otro: false, texto: 'RUT' }, { otro: true, texto: 'Otro documento' }].map((op) => (
                            <button
                              key={op.texto}
                              type="button"
                              aria-pressed={esOtroDocumento === op.otro}
                              onClick={() => {
                                if (op.otro === esOtroDocumento) return
                                setEsOtroDocumento(op.otro)
                                setDocumento('')
                                setError('')
                                setPacienteEncontrado(null)
                                setDatosNuevoPaciente({ nombre: '', apellido: '', rut: '', telefono: '', email: '' })
                              }}
                              className="flex-1 rounded-full border-2 py-2.5 text-[14px] font-extrabold transition"
                              style={esOtroDocumento === op.otro ? { background: AZUL_DEGRADADO, borderColor: 'transparent', color: '#fff' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                            >
                              {op.texto}
                            </button>
                          ))}
                        </div>

                        <div className="relative">
                          <IdCard className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                          <input
                            type="text"
                            aria-label={esOtroDocumento ? 'Número de documento' : 'RUT'}
                            placeholder={esOtroDocumento ? 'Ingresa tu N° de documento' : 'Ingresa tu RUT (ej: 12345678-9)'}
                            value={documento}
                            onChange={(e) => { setDocumento(e.target.value); setError(''); setPacienteEncontrado(null); setAceptaSoloEvaluacion(false); setCorreoAviso('') }}
                            onKeyDown={(e) => e.key === 'Enter' && !buscando && void buscarPaciente()}
                            className={`${inputClass} py-3.5 pl-12`}
                            style={{ borderColor: BORDER }}
                          />
                        </div>

                        <label className="flex cursor-pointer items-start gap-3 rounded-[16px] px-4 py-3 text-[13px] font-semibold leading-relaxed text-slate-600" style={{ backgroundColor: CLARO }}>
                          <input
                            type="checkbox"
                            checked={aceptaPrivacidad}
                            onChange={(e) => { setAceptaPrivacidad(e.target.checked); setError('') }}
                            className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#0A9BB8]"
                          />
                          <span>
                            Leí el <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="font-extrabold text-[#0A7A91] underline underline-offset-2">aviso de privacidad</a> y acepto que la clínica use mis datos para gestionar mi hora y mi atención.
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            if (!aceptaPrivacidad) return setError(FALTA_PRIVACIDAD)
                            setCreandoNuevo(true)
                            setDatosNuevoPaciente((prev) => ({ ...prev, rut: documento }))
                            setError('')
                          }}
                          className="mx-auto block text-[13px] font-extrabold text-[#0A7A91] underline-offset-4 hover:underline"
                        >
                          ¿No tienes ficha? Crea una nueva aquí
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {paso === 'fecha_hora' && (
                <motion.div key="fecha" {...pantalla}>
                  <p className="mb-2.5 text-[13.5px] font-bold text-slate-500 sm:hidden">Evaluación con <b className="text-[#071B3A]">{nombreProfesional}</b></p>
                  {cargando ? (
                    <Cargando mensaje="Buscando horas libres..." />
                  ) : diasDisponibles.length === 0 ? (
                    <SinResultados
                      mensaje={error || 'Este profesional no tiene horas disponibles en los próximos 30 días.'}
                      whatsapp="Hola, quiero agendar una hora"
                    />
                  ) : (
                    <>
                      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
                        <div className="min-w-0 rounded-[22px] bg-white p-4 sm:p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                          <p className="text-[15px] font-black text-[#071B3A]">1. Elige el día</p>
                          <div className="mt-3 flex snap-x gap-2 overflow-x-auto pb-2 lg:grid lg:grid-cols-5 lg:overflow-visible lg:pb-0" style={{ scrollbarWidth: 'thin' }}>
                            {diasDisponibles.map((dia) => {
                              const activo = diaSeleccionado?.fecha === dia.fecha
                              return (
                                <button
                                  key={dia.fecha}
                                  type="button"
                                  aria-pressed={activo}
                                  aria-label={fechaLarga(dia.fecha)}
                                  onClick={() => { setDiaSeleccionado(dia); setHoraSeleccionada(null) }}
                                  className="flex min-w-[66px] shrink-0 snap-start flex-col items-center rounded-[16px] py-2 transition lg:min-w-0"
                                  style={activo ? { background: AZUL_DEGRADADO, color: '#fff' } : { backgroundColor: CLARO, color: NAVY }}
                                >
                                  <span className="text-[11px] font-extrabold uppercase opacity-75">{dia.diaNombre}</span>
                                  <span className="text-[21px] font-black leading-tight">{dia.diaNumero}</span>
                                  <span className="text-[11px] font-bold opacity-75">{MESES[Number(dia.fecha.slice(5, 7)) - 1].slice(0, 3)}</span>
                                </button>
                              )
                            })}
                          </div>
                          {diasDisponibles.length > 4 && (
                            <p className="mt-1 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-slate-500 lg:hidden">
                              Desliza para ver más días <ArrowRight size={13} />
                            </p>
                          )}
                        </div>

                        <div className="min-w-0 rounded-[22px] bg-white p-4 sm:p-5" style={{ boxShadow: SOMBRA_PASTILLA }}>
                          <p className="text-[15px] font-black text-[#071B3A]">
                            2. Elige la hora{diaSeleccionado && <span className="font-bold text-slate-500"> · {fechaLarga(diaSeleccionado.fecha)}</span>}
                          </p>
                          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-5">
                            {diaSeleccionado?.slots.map((hora) => {
                              const activa = horaSeleccionada === hora
                              return (
                                <button
                                  key={hora}
                                  type="button"
                                  aria-pressed={activa}
                                  onClick={() => setHoraSeleccionada(hora)}
                                  className="rounded-[13px] border-2 py-2 text-[14px] font-extrabold transition hover:border-[#22B3CF]"
                                  style={activa ? { backgroundColor: LIMA_OSCURO, borderColor: LIMA_OSCURO, color: '#0C2000' } : { backgroundColor: '#fff', borderColor: BORDER, color: NAVY }}
                                >
                                  {hora}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3">
                        <Aviso>Al enviar, tu hora queda <b>pendiente</b>. La clínica la validará contigo por WhatsApp.</Aviso>
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {paso === 'exito' && (
                <motion.div key="exito" {...pantalla} className="mx-auto w-full max-w-[880px]">
                  <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                    <div className="flex flex-col items-center justify-center rounded-[24px] bg-white p-5 text-center" style={{ boxShadow: SOMBRA_PASTILLA }}>
                      <span className="flex h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: `${AMBER}22`, color: '#8A6510' }}>
                        <Hourglass size={30} />
                      </span>
                      <p className="mt-3 text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-[#8A6510]">Pendiente de validación</p>
                      <h2 className="mt-1 text-[27px] font-black leading-tight tracking-tight text-[#071B3A]">¡Solicitud recibida!</h2>
                      <p className="mt-3 text-[17px] font-black leading-snug text-[#071B3A]">
                        <span className="inline-block first-letter:uppercase">{diaSeleccionado && fechaLarga(diaSeleccionado.fecha)}</span>
                        <br />a las {horaSeleccionada}
                      </p>
                      <p className="mt-1 text-[14px] font-bold text-slate-500">{nombreProfesional}</p>
                      <p className="mt-1 text-[13px] font-semibold text-slate-500">Evaluación de {DURACION_EVALUACION_MIN} minutos, no incluye tratamientos</p>
                    </div>

                    <div className="space-y-3">
                      <Aviso>
                        <b>La clínica te contactará por WhatsApp para aprobar tu cita.</b>{' '}
                        {ficha?.telefono ? <>Te escribiremos al <b>{ficha.telefono}</b>. </> : 'Te escribiremos al teléfono que tenemos en tu ficha. '}
                        Queda aprobada solo cuando te la confirmemos por ese medio.
                        {(ficha?.esNuevo ? ficha.email : correoAviso.trim()) && ' También te enviamos el detalle a tu correo.'}
                      </Aviso>
                      <div className="flex items-start gap-2 rounded-[16px] border px-4 py-3.5 text-[13px] font-semibold leading-relaxed text-[#071B3A]" style={{ borderColor: `${MAGENTA}55`, backgroundColor: `${MAGENTA}0A` }}>
                        <TriangleAlert size={17} className="mt-0.5 shrink-0" style={{ color: MAGENTA }} />
                        <p><b style={{ color: MAGENTA }}>Importante:</b> {TEXTO_ANULACION}</p>
                      </div>
                      <a
                        href={enlaceWhatsApp(`Hola, agendé una evaluación online para el ${diaSeleccionado?.fecha ?? ''} a las ${horaSeleccionada ?? ''} con ${nombreProfesional}. ¿Me la pueden confirmar?`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full items-center justify-center gap-2 rounded-full border-2 bg-white px-4 py-3 text-[13.5px] font-black text-[#0A7A91] transition hover:bg-[#0A9BB8]/5"
                        style={{ borderColor: `${TEAL}55` }}
                      >
                        <MessageCircle size={17} className="shrink-0" /> ¿No te escribimos? {WHATSAPP_CLINICA_LABEL}
                      </a>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Botones: siempre a la vista ──────────────────────────── */}
          <footer className="shrink-0 border-t bg-white px-4 py-2.5 sm:px-8 sm:py-3" style={{ borderColor: BORDER }}>
            {error && (paso === 'documento' || (paso === 'fecha_hora' && diasDisponibles.length > 0)) && (
              <p role="alert" className="mb-2.5 rounded-[14px] bg-[#B01C48]/[0.08] px-4 py-2.5 text-[13px] font-bold text-[#B01C48]">{error}</p>
            )}
            {paso === 'inicio' ? (
              <p className="text-center text-[11.5px] font-semibold text-slate-500">
                <span className="hidden sm:inline">Centro Médico y Dental Dignidad SpA · </span>Av. Venancia Leiva 1871, La Pintana ·{' '}
                <a href="/privacidad" className="underline underline-offset-2 hover:text-[#0A7A91]">Aviso de privacidad</a>
              </p>
            ) : paso === 'exito' ? (
              <button type="button" onClick={() => window.location.reload()} className="mx-auto block py-1.5 text-[13.5px] font-extrabold text-slate-500 underline underline-offset-4 hover:text-[#071B3A]">
                Agendar otra hora
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={registrando ? () => { setCreandoNuevo(false); setPacienteEncontrado(null); setError('') } : volver}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-full border-2 bg-white px-4 py-3 text-[14px] font-black text-slate-600 transition hover:text-[#071B3A] sm:px-7"
                  style={{ borderColor: BORDER }}
                >
                  <ArrowLeft size={17} /> Volver
                </button>

                {paso === 'documento' && (
                  ficha ? (
                    <BotonLima onClick={continuarConFicha} className="flex-1 px-4 sm:max-w-[420px]">
                      Elegir horario <ArrowRight size={18} />
                    </BotonLima>
                  ) : registrando ? (
                    <BotonLima onClick={registrarYContinuar} className="flex-1 px-4 sm:max-w-[420px]">
                      Elegir horario <ArrowRight size={18} />
                    </BotonLima>
                  ) : (
                    <BotonLima onClick={buscarPaciente} disabled={buscando || !documento.trim()} className="flex-1 px-4 sm:max-w-[420px]">
                      {buscando ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />} Buscar mi ficha
                    </BotonLima>
                  )
                )}
                {paso === 'fecha_hora' && diasDisponibles.length > 0 && !cargando && (
                  <BotonLima onClick={confirmarCita} disabled={!horaSeleccionada || agendando} className="flex-1 px-4 sm:max-w-[420px]">
                    {agendando ? <Loader2 className="animate-spin" size={18} /> : <CalendarCheck size={18} />} Solicitar evaluación
                  </BotonLima>
                )}
              </div>
            )}
          </footer>
        </section>
      </div>

      <AnimatePresence>
        {!avisoAceptado && <AvisoInicial onAceptar={() => setAvisoAceptado(true)} />}
      </AnimatePresence>
    </main>
  )
}

/** Foto del profesional, o sus iniciales si todavía no tiene */
function Retrato({ persona, className }: { persona: Profesional; className: string }) {
  const foto = fotoPublica(persona)
  return foto ? (
    <Image src={foto} alt="" width={360} height={360} className={`shrink-0 object-cover ${className}`} />
  ) : (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center font-black text-white ${className}`} style={{ background: AZUL_DEGRADADO }}>
      {iniciales(persona)}
    </span>
  )
}

function TarjetaProfesional({ profesional, grande, onClick }: { profesional: Profesional; grande: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex items-center gap-3.5 rounded-[22px] bg-white text-left outline-none ring-[#22B3CF] transition hover:-translate-y-0.5 hover:ring-[3px] focus-visible:ring-[3px] ${grande ? 'p-3 sm:gap-5 sm:p-4' : 'p-2.5 sm:p-3'}`}
      style={{ boxShadow: SOMBRA_PASTILLA }}
    >
      <Retrato
        persona={profesional}
        className={grande ? 'h-[104px] w-[104px] rounded-[18px] text-[34px] sm:h-[148px] sm:w-[148px] sm:rounded-[20px] sm:text-[44px]' : 'h-[88px] w-[88px] rounded-[16px] text-[28px] sm:h-[104px] sm:w-[104px]'}
      />
      <span className="min-w-0 flex-1">
        <span className={`block font-black leading-tight tracking-tight text-[#071B3A] ${grande ? 'text-[18px] sm:text-[22px]' : 'text-[16.5px]'}`}>{nombrePublico(profesional)}</span>
        <span className="mt-1.5 flex flex-wrap gap-1">
          {(profesional.especialidades?.length ? profesional.especialidades : ['Atención odontológica']).map((esp) => (
            <span key={esp} className={`rounded-full font-extrabold ${grande ? 'px-3 py-1.5 text-[12.5px]' : 'px-2.5 py-1 text-[11.5px]'}`} style={{ backgroundColor: `${CIAN}1A`, color: '#0A6A80' }}>
              {esp}
            </span>
          ))}
        </span>
      </span>
      <ChevronRight className="shrink-0 text-slate-400 transition group-hover:translate-x-1" size={20} />
    </button>
  )
}

/** Fotos del equipo en la portada (solo adorno) */
function EquipoPortada() {
  const fotos = ['valeska-moraga', 'diego-provoste', 'antonia-urbina', 'victor-morgado', 'tamara-gomez']
  return (
    <div aria-hidden="true" className="hidden shrink-0 -space-x-7 md:flex">
      {fotos.map((f, i) => (
        <Image
          key={f}
          src={`/equipo/${f}.webp`}
          alt=""
          width={240}
          height={240}
          priority
          className="h-[104px] w-[104px] rounded-full object-cover ring-[4px] ring-[#0E3464] lg:h-[124px] lg:w-[124px]"
          style={{ zIndex: i === 2 ? 3 : i === 1 || i === 3 ? 2 : 1 }}
        />
      ))}
    </div>
  )
}

function OpcionInicio({ icono: Icono, titulo, texto, onClick }: { icono: typeof Users; titulo: string; texto: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-4 rounded-[24px] bg-white p-4 text-left outline-none ring-[#22B3CF] transition hover:-translate-y-0.5 hover:ring-[3px] focus-visible:ring-[3px] sm:p-6"
      style={{ boxShadow: SOMBRA_PASTILLA }}
    >
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] text-white sm:h-[68px] sm:w-[68px]" style={{ background: AZUL_DEGRADADO }}>
        <Icono className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: '#8BE0F2' }} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[19px] font-black leading-tight tracking-tight text-[#071B3A] sm:text-[23px]">{titulo}</span>
        <span className="mt-1 block text-[13px] font-semibold text-slate-500 sm:text-[14px]">{texto}</span>
      </span>
      <ChevronRight className="shrink-0 text-slate-400 transition group-hover:translate-x-1" size={24} />
    </button>
  )
}

// Aviso que aparece antes de todo: la reserva online es SOLO para evaluación
function AvisoInicial({ onAceptar }: { onAceptar: () => void }) {
  const puntos = [
    `Dura ${DURACION_EVALUACION_MIN} minutos y es gratuita.`,
    'El profesional revisa tu caso y te entrega un presupuesto.',
    'En esta hora no se realizan ni se continúan tratamientos.',
    'Tu hora queda pendiente hasta que la clínica la valide contigo por WhatsApp.',
  ]

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3A]/70 p-3 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aviso-evaluacion-titulo"
        className="flex max-h-full w-full max-w-[480px] flex-col overflow-hidden rounded-[26px] bg-white shadow-[0_28px_90px_-25px_rgba(0,0,0,0.6)]"
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.35, ease: EASE }}
      >
        <BrandBar />
        <div className="relative shrink-0 overflow-hidden px-5 pb-10 pt-5 text-center sm:pb-14 sm:pt-6" style={{ background: AZUL_DEGRADADO }}>
          <LucesEncabezado />
          <p className="relative text-[12px] font-extrabold uppercase tracking-[0.16em]" style={{ color: AMBER }}>Antes de agendar</p>
          <h2 id="aviso-evaluacion-titulo" className="relative mt-1 text-[25px] font-black leading-tight tracking-tight text-white sm:text-[29px]">
            Esta hora es solo para <span className="underline decoration-[#FDB92B] decoration-4 underline-offset-4">evaluación</span>
          </h2>
          <Curva color="#FFFFFF" />
        </div>

        <div className="min-h-0 overflow-y-auto px-5 pb-3 pt-1 sm:px-6">
          <ul className="space-y-1.5">
            {puntos.map((punto) => (
              <li key={punto} className="flex items-start gap-2.5 text-[14px] font-semibold leading-relaxed text-slate-600">
                <span className="mt-[8px] h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CIAN }} />
                {punto}
              </li>
            ))}
          </ul>
          <div className="mt-3.5 rounded-[16px] border p-3.5 text-[13px] font-semibold leading-relaxed text-slate-600" style={{ borderColor: `${MAGENTA}40`, backgroundColor: `${MAGENTA}08` }}>
            <b style={{ color: MAGENTA }}>¿Ya estás en tratamiento?</b> Para seguir tu tratamiento no uses esta página: escríbenos por WhatsApp.
            <p className="mt-1.5 font-bold text-[#071B3A]"><b style={{ color: MAGENTA }}>Ojo:</b> {TEXTO_ANULACION}</p>
          </div>
        </div>

        <div className="shrink-0 px-5 pb-5 pt-2 sm:px-6">
          <BotonLima onClick={onAceptar} className="w-full px-4">
            Entendido, agendar <ArrowRight size={18} />
          </BotonLima>
          <a
            href={enlaceBot('Hola, soy paciente de la clínica y quiero agendar una hora para continuar mi tratamiento.')}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-full border-2 py-2.5 text-[14px] font-black text-[#0A7A91] transition hover:bg-[#0A9BB8]/5"
            style={{ borderColor: `${TEAL}55` }}
          >
            <MessageCircle size={17} /> Estoy en tratamiento
          </a>
        </div>
      </motion.div>
    </motion.div>
  )
}

function Cargando({ mensaje = 'Cargando...' }: { mensaje?: string }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center py-14">
      <Loader2 className="animate-spin" style={{ color: TEAL }} size={30} />
      <p className="mt-3 text-[13px] font-bold text-slate-500">{mensaje}</p>
    </div>
  )
}

function SinResultados({ mensaje, whatsapp }: { mensaje: string; whatsapp?: string }) {
  return (
    <div className="mx-auto max-w-[520px] rounded-[24px] bg-white p-7 text-center text-[15px] font-bold text-slate-600" style={{ boxShadow: SOMBRA_PASTILLA }}>
      {mensaje}
      {/* Cuando el formulario no tiene nada que ofrecer, el paciente se va.
          El asistente sí puede buscarle otra fecha u otro profesional. */}
      {whatsapp && (
        <div className="mx-auto mt-4 max-w-xs">
          <p className="mb-3 text-[13px] font-semibold text-slate-500">¿Prefieres que te busquemos una hora por WhatsApp?</p>
          <BotonAgendarPorWhatsApp mensaje={whatsapp} />
        </div>
      )}
    </div>
  )
}

// Recordatorio para pacientes con ficha: deben aceptar que es solo evaluación.
// Se muestra a todos por igual: decir quién tiene tratamientos revelaría un dato de salud a quien escriba un RUT ajeno.
function RecordatorioEvaluacion({ nombre, acepta, onChange }: { nombre: string; acepta: boolean; onChange: (value: boolean) => void }) {
  const primerNombre = (nombre || '').trim().split(/\s+/)[0] || ''
  const nombreBonito = primerNombre ? primerNombre.charAt(0).toUpperCase() + primerNombre.slice(1).toLowerCase() : ''

  return (
    <div className="rounded-[18px] border p-4" style={{ borderColor: `${MAGENTA}45`, backgroundColor: `${MAGENTA}08` }}>
      <div className="flex items-start gap-2.5 text-[13px] font-semibold leading-relaxed text-slate-600">
        <TriangleAlert size={19} className="mt-0.5 shrink-0" style={{ color: MAGENTA }} />
        <div>
          <p className="font-black" style={{ color: MAGENTA }}>{nombreBonito ? `${nombreBonito}, recuerda:` : 'Recuerda:'} esta hora es solo para evaluación</p>
          <p className="mt-1">
            Si ya estás en tratamiento, en esta hora <b>no se continúan ni realizan tratamientos</b>. Si agendas aquí para eso, al llegar a la clínica tu hora quedará <b style={{ color: MAGENTA }}>anulada</b>.
          </p>
          <a
            href={enlaceBot('Hola, soy paciente de la clínica y quiero agendar una hora para continuar mi tratamiento.')}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1.5 font-extrabold text-[#0A7A91] underline-offset-4 hover:underline"
          >
            <MessageCircle size={15} className="shrink-0" /> Agendar mi tratamiento por WhatsApp ({WHATSAPP_BOT_LABEL})
          </a>
        </div>
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-[14px] bg-white p-3 text-[13px] font-bold leading-relaxed text-[#071B3A]">
        <input type="checkbox" checked={acepta} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#B01C48]" />
        Entiendo que esta hora es solo para una evaluación de {DURACION_EVALUACION_MIN} minutos, que debe ser confirmada por la clínica vía WhatsApp y que, si no es para evaluación, quedará anulada.
      </label>
    </div>
  )
}

type DatosNuevos = { nombre: string; apellido: string; rut: string; telefono: string; email: string }

function FormularioPacienteNuevo({
  data,
  setData,
  creandoNuevo,
}: {
  data: DatosNuevos
  setData: React.Dispatch<React.SetStateAction<DatosNuevos>>
  creandoNuevo: boolean
}) {
  const campo = (clave: keyof DatosNuevos) => ({
    className: inputClass,
    style: { borderColor: BORDER },
    value: data[clave],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setData({ ...data, [clave]: e.target.value }),
  })

  return (
    <div>
      <p className="text-[14.5px] font-bold text-[#071B3A]">
        {creandoNuevo ? 'Crea tu ficha.' : 'No encontramos tu ficha.'} <span className="font-semibold text-slate-500">Ingresa tus datos para continuar.</span>
      </p>
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input aria-label="Nombre" type="text" autoComplete="given-name" placeholder="Nombre" {...campo('nombre')} />
        <input aria-label="Apellido" type="text" autoComplete="family-name" placeholder="Apellido" {...campo('apellido')} />
        <input aria-label="RUT o documento" type="text" placeholder="RUT o documento" {...campo('rut')} />
        <input aria-label="Teléfono" type="tel" autoComplete="tel" placeholder="Teléfono (WhatsApp)" {...campo('telefono')} />
        <div className="sm:col-span-2">
          <input aria-label="Correo" type="email" inputMode="email" autoComplete="email" placeholder="Correo electrónico (opcional)" {...campo('email')} />
        </div>
      </div>
      <p className="mt-2 text-[12px] font-semibold leading-relaxed text-slate-500">Si escribes tu correo, te enviaremos el detalle de tu solicitud y el recordatorio de tu hora.</p>
      <div className="mt-3">
        <Aviso tono="alerta">
          Esta hora es <b>solo para evaluación</b>, dura {DURACION_EVALUACION_MIN} minutos y queda pendiente hasta que la clínica la valide por WhatsApp. Si no es para evaluación, <b style={{ color: MAGENTA }}>queda anulada</b>.
        </Aviso>
      </div>
    </div>
  )
}
