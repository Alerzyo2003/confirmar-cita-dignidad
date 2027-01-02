'use client'

// Chat de dudas de la landing de Fonasa.
// NO es un bot con IA: son preguntas fijas con respuestas escritas por la clínica.
// Se eligió así a propósito, porque una IA en la página podría inventar precios
// y la política es publicar solo valores establecidos. El asistente de WhatsApp
// (otro número) queda como salida cuando el paciente necesita a una persona.

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { MessageCircle, Send, X } from 'lucide-react'
import { WHATSAPP_CLINICA_LABEL, enlaceWhatsApp } from '../_components/Marca'
import { RANGO_COPAGO, VALORES_FONASA, formatearPesos } from './valores'

// Los copagos del bono PAD son valores definidos por Fonasa, así que el chat
// los puede dar. Si algún día se vacían en valores.ts, las respuestas vuelven
// solas a hablar solo de la evaluación gratuita.
const detalleCopagos = VALORES_FONASA.filter((v) => v.copago !== null)
  .map((v) => `${v.etiqueta.toLowerCase()} ${formatearPesos(v.copago as number)}`)
  .join(', ')

const respuestaValor = RANGO_COPAGO
  ? [
      `Con el bono PAD de Fonasa el copago está definido: va entre ${formatearPesos(RANGO_COPAGO.minimo)} y ${formatearPesos(RANGO_COPAGO.maximo)}, según cuántas raíces tenga el diente (${detalleCopagos}). El resto lo paga Fonasa directo a la clínica.`,
      'Ese valor incluye el examen, las 3 radiografías obligatorias, el tratamiento y la tapadura. Cuál de los tres te corresponde lo determina la endodoncista en la evaluación, que es gratuita.',
    ]
  : [
      'La evaluación es gratuita y ahí mismo te entregamos el presupuesto por escrito.',
      'El valor depende de qué diente es y cuántas raíces tiene, por eso la endodoncista necesita verte y tomar una radiografía antes de darte una cifra.',
    ]

const NAVY = '#071B3A'
const TEAL = '#0A9BB8'
const AMBER = '#FDB92B'

type Pregunta = { id: string; pregunta: string; respuesta: string[] }

const PREGUNTAS: Pregunta[] = [
  {
    id: 'que-es',
    pregunta: '¿Qué es una endodoncia?',
    respuesta: [
      'Es el tratamiento de conducto: se limpia el nervio del diente que está infectado o dañado y se sella por dentro.',
      'Sirve para salvar el diente en vez de sacarlo. Después queda firme y puedes volver a masticar con él.',
    ],
  },
  {
    id: 'duele',
    pregunta: '¿Duele?',
    respuesta: [
      'Se trabaja con anestesia, así que durante el tratamiento no deberías sentir dolor.',
      'Justamente se hace para que el dolor que tienes ahora se vaya. Puede quedar algo sensible unos días y la endodoncista te indica qué tomar.',
    ],
  },
  {
    id: 'necesito',
    pregunta: '¿Cómo sé si necesito una?',
    respuesta: [
      'Las señales más comunes: dolor que no se pasa con remedios, molestia fuerte al frío o al calor, la encía hinchada o un "tacho", o un diente que se puso oscuro.',
      'Con cualquiera de esas, la evaluación te aclara qué está pasando. Es gratis y dura 15 minutos.',
    ],
  },
  {
    id: 'por-que-aca',
    pregunta: '¿Por qué atenderme ahí?',
    respuesta: [
      'El tratamiento lo hace una endodoncista, que es la especialista en conductos, no odontología general.',
      'Y la radiografía se toma en la misma clínica, así que no tienes que ir a otro lado ni volver otro día.',
    ],
  },
  {
    id: 'fonasa',
    pregunta: '¿Cómo funciona con mi Fonasa?',
    respuesta: [
      'Tenemos convenio con Fonasa para el Bono PAD dental y lo usamos para las endodoncias.',
      'Solo necesitas tu RUT y estar al día en Fonasa. El bono lo puedes comprar en la misma clínica, no tienes que ir antes a Fonasa.',
    ],
  },
  {
    id: 'valor',
    pregunta: '¿Cuánto me va a costar?',
    respuesta: respuestaValor,
  },
  {
    id: 'sesiones',
    pregunta: '¿Cuántas sesiones son?',
    respuesta: [
      'La mayoría de los casos se resuelve en una o dos sesiones, según el diente y la infección.',
      'La endodoncista te dice cuántas son las tuyas en la evaluación. Después del tratamiento el diente casi siempre necesita una tapadura o corona para quedar protegido.',
    ],
  },
  {
    id: 'hora-online',
    pregunta: '¿La hora que agendo acá es el tratamiento?',
    respuesta: [
      'No. La hora que reservas en esta página es una evaluación de 15 minutos.',
      'En esa cita la endodoncista revisa tu diente, toma la radiografía y te entrega el presupuesto. El tratamiento se agenda después, con más tiempo.',
    ],
  },
  {
    id: 'confirmacion',
    pregunta: 'Agendé, ¿y ahora qué pasa?',
    respuesta: [
      'Tu hora queda pendiente y la clínica te escribe por WhatsApp para confirmarla.',
      'Queda aprobada recién cuando te respondemos por ese medio. Si no te llega nada, escríbenos al ' + WHATSAPP_CLINICA_LABEL + '.',
    ],
  },
  {
    id: 'donde',
    pregunta: '¿Dónde están y a qué hora atienden?',
    respuesta: [
      'Estamos en Av. Venancia Leiva 1871, La Pintana.',
      'Atendemos de lunes a viernes de 8:30 a 19:30 y los sábados de 8:30 a 18:00. Domingo cerrado.',
    ],
  },
  {
    id: 'sin-fonasa',
    pregunta: 'No tengo Fonasa, ¿igual me atienden?',
    respuesta: [
      'Sí. Atendemos particular y también tenemos otros convenios.',
      'En la evaluación te mostramos las alternativas de tu caso y las formas de pago que tenemos disponibles.',
    ],
  },
]

type Burbuja = { de: 'clinica' | 'paciente'; texto: string }

const SALUDO: Burbuja[] = [
  { de: 'clinica', texto: '¡Hola! 👋 Soy el asistente de Clínica Dignidad.' },
  { de: 'clinica', texto: 'Toca una pregunta y te respondo al tiro. Si necesitas hablar con una persona, te paso a WhatsApp.' },
]

export default function ChatDudas({ abiertoInicial = false }: { abiertoInicial?: boolean }) {
  const [abierto, setAbierto] = useState(abiertoInicial)
  const [burbujas, setBurbujas] = useState<Burbuja[]>(SALUDO)
  const [respondidas, setRespondidas] = useState<string[]>([])
  const [escribiendo, setEscribiendo] = useState(false)
  // Mensaje que invita a tocar la burbuja: aparece solo una vez, al rato de entrar
  const [invitacion, setInvitacion] = useState(false)
  // La burbuja late hasta que el paciente abre el chat por primera vez
  const [yaAbierto, setYaAbierto] = useState(abiertoInicial)
  const sinMovimiento = useReducedMotion()
  const finRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (yaAbierto) return
    const mostrar = window.setTimeout(() => setInvitacion(true), 2000)
    const ocultar = window.setTimeout(() => setInvitacion(false), 12000)
    return () => {
      window.clearTimeout(mostrar)
      window.clearTimeout(ocultar)
    }
  }, [yaAbierto])

  const abrir = () => {
    setInvitacion(false)
    setYaAbierto(true)
    setAbierto(true)
  }

  useEffect(() => {
    if (abierto) finRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [burbujas, escribiendo, abierto])

  const preguntar = (p: Pregunta) => {
    setBurbujas((prev) => [...prev, { de: 'paciente', texto: p.pregunta }])
    setRespondidas((prev) => [...prev, p.id])
    setEscribiendo(true)
    // Una pausa corta: sin ella las respuestas aparecen de golpe y no se leen
    window.setTimeout(() => {
      setEscribiendo(false)
      setBurbujas((prev) => [...prev, ...p.respuesta.map((texto) => ({ de: 'clinica' as const, texto }))])
    }, 550)
  }

  const pendientes = PREGUNTAS.filter((p) => !respondidas.includes(p.id))

  return (
    <>
      {/* Mensaje que sale de la burbuja */}
      <AnimatePresence>
        {invitacion && !abierto && (
          <motion.div
            key="invitacion"
            initial={{ opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'bottom right' }}
            className="fixed bottom-[88px] right-4 z-40 flex max-w-[270px] [@media(max-height:600px)]:hidden items-start rounded-[20px] rounded-br-md bg-white shadow-[0_18px_44px_-12px_rgba(7,27,58,0.55)] ring-1 ring-[#E3EAF2]"
          >
            <button type="button" onClick={abrir} className="py-3 pl-4 text-left text-[#071B3A]">
              <span className="block text-[14px] font-black leading-tight">¡Hola! 👋 Toca aquí</span>
              <span className="mt-0.5 block text-[13px] font-semibold leading-snug text-slate-600">
                Te respondo al tiro: precio, requisitos y si duele.
              </span>
            </button>
            <button
              type="button"
              onClick={() => setInvitacion(false)}
              aria-label="Cerrar mensaje"
              className="flex h-10 w-10 shrink-0 items-center justify-center text-slate-400 transition hover:text-slate-600"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Botón flotante: ámbar para que resalte sobre el azul y no compita con el botón lima de agendar */}
      <div className={`fixed bottom-4 right-4 z-40 transition-opacity ${abierto ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
        {!yaAbierto && !sinMovimiento && (
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: AMBER }}
            animate={{ scaleX: [1, 1.16], scaleY: [1, 1.5], opacity: [0.6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        <button
          type="button"
          onClick={abrir}
          tabIndex={abierto ? -1 : 0}
          aria-label="¿Tienes dudas? Abrir chat"
          className="relative flex items-center gap-2.5 rounded-full border-2 border-white px-5 py-3.5 text-[16px] font-black [@media(max-height:600px)]:px-4 [@media(max-height:600px)]:py-2.5 [@media(max-height:600px)]:text-[14px] shadow-[0_18px_40px_-12px_rgba(7,27,58,0.75)] transition hover:brightness-105 active:scale-[0.98]"
          style={{ backgroundColor: AMBER, color: NAVY }}
        >
          <motion.span
            className="flex"
            animate={yaAbierto || sinMovimiento ? { rotate: 0 } : { rotate: [0, -14, 12, -8, 0] }}
            transition={yaAbierto || sinMovimiento ? { duration: 0 } : { duration: 0.7, repeat: Infinity, repeatDelay: 2.5 }}
          >
            <MessageCircle size={23} strokeWidth={2.6} />
          </motion.span>
          ¿Tienes dudas?
        </button>
      </div>

      <AnimatePresence>
        {abierto && (
          <motion.div
            key="panel-chat"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-3 z-50 flex max-h-[82dvh] flex-col overflow-hidden rounded-[24px] bg-[#F6F9FD] shadow-[0_28px_80px_-20px_rgba(7,27,58,0.7)] ring-1 ring-white/50 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[400px]"
            role="dialog"
            aria-label="Chat de dudas"
          >
            {/* Encabezado */}
            <div className="flex items-center justify-between gap-3 px-4 py-3.5" style={{ backgroundColor: NAVY }}>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#22B3CF]">Clínica Dignidad</p>
                <p className="text-[15px] font-black leading-tight text-white">Resuelve tus dudas</p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar chat"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <X size={18} />
              </button>
            </div>

            {/* Conversación */}
            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
              {burbujas.map((b, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex ${b.de === 'paciente' ? 'justify-end' : 'justify-start'}`}
                >
                  <p
                    className={`max-w-[85%] rounded-[18px] px-3.5 py-2.5 text-[13.5px] font-semibold leading-relaxed ${
                      b.de === 'paciente'
                        ? 'rounded-br-md text-white'
                        : 'rounded-bl-md border border-[#E3EAF2] bg-white text-[#071B3A]'
                    }`}
                    style={b.de === 'paciente' ? { backgroundColor: TEAL } : undefined}
                  >
                    {b.texto}
                  </p>
                </motion.div>
              ))}

              {escribiendo && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1 rounded-[18px] rounded-bl-md border border-[#E3EAF2] bg-white px-3.5 py-3">
                    {[0, 1, 2].map((i) => (
                      <motion.span
                        key={i}
                        className="h-1.5 w-1.5 rounded-full bg-slate-400"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div ref={finRef} />
            </div>

            {/* Preguntas disponibles */}
            <div className="border-t border-[#E3EAF2] bg-white px-3 py-3">
              {pendientes.length > 0 ? (
                <>
                  <p className="mb-2 px-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                    Toca tu pregunta
                  </p>
                  <div className="flex max-h-[132px] flex-wrap gap-1.5 overflow-y-auto">
                    {pendientes.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => preguntar(p)}
                        className="rounded-full border border-[#E3EAF2] bg-[#F6F9FD] px-3 py-2 text-left text-[12.5px] font-bold text-[#071B3A] transition hover:border-[#0A9BB8]/50 hover:bg-white"
                      >
                        {p.pregunta}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <p className="px-1 pb-1 text-[12.5px] font-bold text-slate-500">
                  Eso era todo lo que tengo por acá. Si te quedó otra duda, te respondemos por WhatsApp.
                </p>
              )}

              <a
                href={enlaceWhatsApp('Hola, tengo una duda sobre endodoncia con Fonasa')}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 flex items-center justify-center gap-2 rounded-[14px] bg-[#25D366] px-4 py-2.5 text-[13px] font-black text-white transition hover:brightness-95"
              >
                <Send size={15} />
                Hablar con una persona
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
