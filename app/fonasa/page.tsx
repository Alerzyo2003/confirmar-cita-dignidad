import type { Metadata } from 'next'
import Image from 'next/image'
import { BadgeCheck, CalendarCheck2, Clock, MapPin, Phone, RefreshCcw, Scan, Stethoscope, Users } from 'lucide-react'
import {
  AMBER,
  BrandBar,
  DIRECCION,
  FondoClinica,
  GREEN,
  MAPA_URL,
  PieClinica,
  TEAL,
  WHATSAPP_CLINICA,
  WHATSAPP_CLINICA_LABEL,
} from '../_components/Marca'
import { fuenteMarca } from '../_components/fuente'
import AgendarEndodoncia from './AgendarEndodoncia'
import ChatDudas from './ChatDudas'
import { obtenerEndodoncistas } from './endodoncistas'
import { HAY_VALORES, NOTA_VALORES, VALORES_FONASA, formatearPesos } from './valores'

export const metadata: Metadata = {
  title: 'Endodoncia con Fonasa · Clínica Dignidad',
  description:
    'Tratamiento de conducto con convenio Fonasa en La Pintana. Evaluación gratuita con endodoncista y hora en línea.',
  openGraph: {
    title: 'Endodoncia con Fonasa · Clínica Dignidad',
    description: 'Evaluación gratuita con endodoncista y convenio Fonasa. Agenda tu hora en línea, sin llamar.',
    locale: 'es_CL',
    type: 'website',
  },
  // Llega tráfico desde los anuncios: no necesita aparecer en Google
  robots: { index: false, follow: true },
}

// La lista de endodoncistas cambia poco: se rearma cada 5 minutos
export const revalidate = 300

// Requisitos del Bono PAD dental definidos por Fonasa (tramos B, C y D, de 12 a
// 34 años 11 meses 29 días, un bono por beneficiario al año calendario).
// Si Fonasa los cambia, se actualizan acá.
const REQUISITOS = [
  { icono: Users, titulo: 'Para beneficiarios', destacado: 'Fonasa B, C y D' },
  { icono: CalendarCheck2, titulo: 'Entre', destacado: '12 y 34 años' },
  { icono: RefreshCcw, titulo: '1 tratamiento', destacado: 'al año' },
]

const BENEFICIOS = [
  {
    icono: Stethoscope,
    color: TEAL,
    titulo: 'Atención por endodoncista',
    texto: 'Una especialista, no odontología general.',
  },
  {
    icono: Scan,
    color: AMBER,
    titulo: 'Radiografía en el mismo lugar',
    texto: 'No tienes que ir a otro lado a tomártela.',
  },
  {
    icono: BadgeCheck,
    color: GREEN,
    titulo: 'Evaluación gratuita',
    texto: 'Dura 15 minutos y sales con tu presupuesto.',
  },
]

const SENALES = [
  'Dolor que no se pasa con remedios',
  'Molestia fuerte al frío o al calor',
  'La encía hinchada o un "tacho"',
  'Un diente que se puso oscuro',
]

const DATOS = [
  { icono: MapPin, titulo: 'Dirección', texto: DIRECCION, href: MAPA_URL, externo: true },
  { icono: Phone, titulo: 'Teléfono y WhatsApp', texto: WHATSAPP_CLINICA_LABEL, href: `tel:+${WHATSAPP_CLINICA}`, externo: false },
  { icono: Clock, titulo: 'Horario', texto: 'Lun a Vie 8:30–19:30 · Sáb 8:30–18:00', href: null, externo: false },
]

export default async function FonasaPage() {
  const endodoncistas = await obtenerEndodoncistas()

  return (
    <div className={fuenteMarca.className}>
      <FondoClinica centrado>
        {/* Tarjeta ancha: en el teléfono es una columna, en el computador aprovecha el ancho */}
        <section className="w-full max-w-[1120px] overflow-hidden rounded-[28px] bg-[#F6F9FD] shadow-[0_28px_90px_-25px_rgba(7,27,58,0.65)] ring-1 ring-white/50">
          <BrandBar />
          <div className="p-4 sm:p-6 lg:p-7">
            {/* Encabezado: mismos colores que /agendar, con los dos logos y los requisitos del bono */}
            <div className="mb-4 overflow-hidden rounded-[24px] bg-[#071B3A] shadow-[0_16px_35px_-22px_rgba(7,27,58,0.8)]">
              <div className="px-5 pb-5 pt-5 sm:px-7 sm:pb-6 sm:pt-6">
                <div className="flex items-center gap-3">
                  <Image src="/logo-dignidad.png" alt="Clínica Dignidad" width={38} height={38} className="h-9 w-9" />
                  <span>
                    <span className="block text-[13px] font-black leading-none tracking-tight text-white">DIGNIDAD</span>
                    <span className="block text-[8.5px] font-extrabold uppercase tracking-[0.18em] text-white/55">
                      Centro Médico y Dental
                    </span>
                  </span>
                  <span className="mx-1 h-8 w-px bg-white/20" aria-hidden="true" />
                  <Image src="/logo-fonasa.png" alt="Fonasa" width={34} height={34} className="h-8 w-8" />
                  <span className="text-[15px] font-black italic tracking-tight text-white">Fonasa</span>
                </div>

                <div className="mt-4 grid items-center gap-4 lg:grid-cols-[1.4fr_1fr]">
                  <div>
                    <span
                      className="inline-block rounded-full px-3.5 py-1 text-[12px] font-black text-[#071B3A]"
                      style={{ backgroundColor: '#A3E635' }}
                    >
                      Fonasa
                    </span>
                    <h1 className="mt-2 text-[34px] font-black leading-[0.95] tracking-tight text-white sm:text-[44px]">
                      Endodoncia
                    </h1>
                    <p className="text-[16px] font-bold text-white/70 sm:text-[19px]">(Tratamiento de conducto)</p>
                    <p className="mt-3 border-l-[3px] pl-3 text-[14px] font-semibold leading-relaxed text-white/80 sm:text-[15.5px]"
                      style={{ borderColor: TEAL }}
                    >
                      Salva tu diente, <b className="text-white">alivia el dolor</b> y evita su extracción.
                    </p>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
                    {REQUISITOS.map(({ icono: Icono, titulo, destacado }) => (
                      <div key={destacado} className="flex items-center gap-2.5 rounded-[16px] bg-white/[0.08] px-3.5 py-2.5">
                        <Icono className="h-[18px] w-[18px] shrink-0" style={{ color: '#22B3CF' }} />
                        <span className="min-w-0 text-[12.5px] font-semibold leading-tight text-white/70">
                          {titulo} <b className="block text-[13.5px] font-black text-white">{destacado}</b>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-3.5 text-[11px] font-semibold leading-relaxed text-white/45">
                  Requisitos definidos por Fonasa. El tratamiento lo indica el dentista y en la evaluación te
                  confirmamos si calificas.
                </p>
              </div>
            </div>

            {/* Por qué acá */}
            <div className="grid gap-2.5 sm:grid-cols-3">
              {BENEFICIOS.map(({ icono: Icono, color, titulo, texto }) => (
                <div
                  key={titulo}
                  className="flex items-start gap-3 rounded-[20px] border px-4 py-3.5"
                  style={{ borderColor: `${color}44`, backgroundColor: `${color}0F` }}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white"
                    style={{ boxShadow: `0 0 0 1px ${color}33` }}
                  >
                    <Icono className="h-[18px] w-[18px]" style={{ color }} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-black leading-tight text-[#071B3A]">{titulo}</span>
                    <span className="mt-0.5 block text-[11.5px] font-bold leading-relaxed text-slate-500">{texto}</span>
                  </span>
                </div>
              ))}
            </div>

            {/* Dos columnas en computador: agendar a la izquierda, información a la derecha */}
            <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1.15fr_1fr]">
              <AgendarEndodoncia endodoncistas={endodoncistas} />

              <div className="space-y-3">
                {/* Valores: aparecen solos cuando se completan en valores.ts */}
                {HAY_VALORES && (
                  <div className="rounded-[22px] border border-[#E3EAF2] bg-white p-4 sm:p-5">
                    <p className="text-[15px] font-black text-[#071B3A]">Valores con convenio Fonasa</p>
                    <p className="mt-0.5 text-[12px] font-bold text-slate-500">
                      Depende de qué diente es y cuántas raíces tiene.
                    </p>
                    <div className="mt-3 space-y-2">
                      {VALORES_FONASA.filter((v) => v.valor !== null).map((v) => (
                        <div
                          key={v.etiqueta}
                          className="flex items-center justify-between gap-3 rounded-[14px] bg-[#F6F9FD] px-3.5 py-2.5"
                        >
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-black text-[#071B3A]">{v.etiqueta}</span>
                            <span className="block text-[11px] font-bold text-slate-500">{v.detalle}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[16px] font-black leading-none" style={{ color: GREEN }}>
                              {formatearPesos(v.valor as number)}
                            </span>
                            {v.valorConRx != null && (
                              <span className="mt-0.5 block text-[10.5px] font-bold text-slate-400">
                                {formatearPesos(v.valorConRx)} con radiografías
                              </span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2.5 text-[11px] font-semibold leading-relaxed text-slate-400">{NOTA_VALORES}</p>
                  </div>
                )}

                {/* Señales */}
                <div className="rounded-[22px] border border-[#E3EAF2] bg-white p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                      style={{ backgroundColor: `${TEAL}14` }}
                    >
                      <Stethoscope className="h-5 w-5" style={{ color: TEAL }} />
                    </span>
                    <p className="text-[17px] font-black leading-tight tracking-tight text-[#071B3A]">
                      ¿Cómo sé si necesito una endodoncia?
                    </p>
                  </div>
                  <ul className="mt-3.5 space-y-2">
                    {SENALES.map((s) => (
                      <li key={s} className="flex items-start gap-2.5 text-[13px] font-bold leading-relaxed text-slate-600">
                        <BadgeCheck size={16} className="mt-0.5 shrink-0" style={{ color: GREEN }} />
                        {s}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 border-t border-[#E3EAF2] pt-3 text-[12px] font-semibold leading-relaxed text-slate-500">
                    Con cualquiera de estos signos, la evaluación te aclara qué está pasando. No tiene costo y dura 15
                    minutos.
                  </p>
                </div>
              </div>
            </div>

            {/* Dónde, teléfono y horario */}
            <div className="mt-4 grid gap-2.5 rounded-[22px] border border-[#E3EAF2] bg-white p-3 sm:grid-cols-3">
              {DATOS.map(({ icono: Icono, titulo, texto, href, externo }) => {
                const contenido = (
                  <>
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${TEAL}14` }}
                    >
                      <Icono className="h-4 w-4" style={{ color: TEAL }} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                        {titulo}
                      </span>
                      <span className="block text-[12.5px] font-bold leading-snug text-[#071B3A]">{texto}</span>
                    </span>
                  </>
                )
                const clases = 'flex items-center gap-3 rounded-[16px] px-3 py-2.5 transition'
                return href ? (
                  <a
                    key={titulo}
                    href={href}
                    {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className={`${clases} hover:bg-[#F6F9FD]`}
                  >
                    {contenido}
                  </a>
                ) : (
                  <div key={titulo} className={clases}>
                    {contenido}
                  </div>
                )
              })}
            </div>

            <PieClinica />
          </div>
        </section>
      </FondoClinica>

      <ChatDudas />
    </div>
  )
}
