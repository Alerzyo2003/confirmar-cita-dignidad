import type { Metadata } from 'next'
import { BadgeCheck, Clock, MapPin, Phone, Scan, ShieldCheck, Stethoscope } from 'lucide-react'
import {
  AMBER,
  DIRECCION,
  Encabezado,
  FondoClinica,
  GREEN,
  MAPA_URL,
  PieClinica,
  TEAL,
  Tarjeta,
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

const BENEFICIOS = [
  { icono: ShieldCheck, color: GREEN, texto: 'Convenio Fonasa (Bono PAD). Solo necesitas tu RUT y estar al día.' },
  { icono: Stethoscope, color: TEAL, texto: 'Te atiende una endodoncista, no odontología general.' },
  { icono: Scan, color: AMBER, texto: 'La radiografía se toma acá mismo, no tienes que ir a otro lado.' },
]

const SENALES = [
  'Dolor que no se pasa con remedios',
  'Molestia fuerte al frío o al calor',
  'La encía hinchada o un "tacho"',
  'Un diente que se puso oscuro',
]

export default async function FonasaPage() {
  const endodoncistas = await obtenerEndodoncistas()

  return (
    <div className={fuenteMarca.className}>
      <FondoClinica>
        <Tarjeta>
          <Encabezado
            titulo="Endodoncia con tu Fonasa"
            bajada={
              <>
                ¿Te duele una muela? El tratamiento de conducto salva el diente en vez de sacarlo. Aquí agendas tu{' '}
                <b className="text-white">evaluación gratuita</b> con una endodoncista.
              </>
            }
            icono={<ShieldCheck className="h-6 w-6 text-[#FDB92B]" />}
          />

          {/* Convenio */}
          <div
            className="flex items-center gap-2.5 rounded-[18px] border px-4 py-3"
            style={{ borderColor: `${GREEN}55`, backgroundColor: `${GREEN}12` }}
          >
            <BadgeCheck className="h-5 w-5 shrink-0" style={{ color: GREEN }} />
            <p className="text-[13px] font-black leading-tight text-[#071B3A]">
              Convenio Fonasa · Bono PAD dental
              <span className="mt-0.5 block text-[11.5px] font-bold text-slate-500">
                Lo usamos para los tratamientos de conducto
              </span>
            </p>
          </div>

          {/* Por qué acá */}
          <div className="mt-3 space-y-2">
            {BENEFICIOS.map(({ icono: Icono, color, texto }) => (
              <div key={texto} className="flex items-start gap-3 rounded-[18px] border border-[#E3EAF2] bg-white px-4 py-3">
                <Icono className="mt-0.5 h-4 w-4 shrink-0" style={{ color }} />
                <p className="text-[12.5px] font-bold leading-relaxed text-[#071B3A]">{texto}</p>
              </div>
            ))}
          </div>

          {/* Valores: aparecen solos cuando se completan en valores.ts */}
          {HAY_VALORES && (
            <div className="mt-3 rounded-[20px] border border-[#E3EAF2] bg-white p-4">
              <p className="text-[13px] font-black text-[#071B3A]">Valores con convenio Fonasa</p>
              <p className="mt-0.5 text-[11.5px] font-bold text-slate-500">Depende de qué diente es y cuántas raíces tiene.</p>
              <div className="mt-3 space-y-2">
                {VALORES_FONASA.filter((v) => v.valor !== null).map((v) => (
                  <div key={v.etiqueta} className="flex items-center justify-between gap-3 rounded-[14px] bg-[#F6F9FD] px-3.5 py-2.5">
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

          {/* Agendamiento */}
          <div className="mt-4">
            <AgendarEndodoncia endodoncistas={endodoncistas} />
          </div>

          {/* Señales */}
          <div className="mt-4 rounded-[20px] border border-[#E3EAF2] bg-white p-4">
            <p className="text-[13px] font-black text-[#071B3A]">¿Cómo sé si necesito una endodoncia?</p>
            <ul className="mt-2 space-y-1.5">
              {SENALES.map((s) => (
                <li key={s} className="flex items-start gap-2 text-[12.5px] font-bold leading-relaxed text-slate-600">
                  <BadgeCheck size={14} className="mt-0.5 shrink-0" style={{ color: AMBER }} />
                  {s}
                </li>
              ))}
            </ul>
            <p className="mt-2.5 text-[11.5px] font-semibold leading-relaxed text-slate-500">
              Con cualquiera de estos signos, la evaluación te aclara qué está pasando. No tiene costo.
            </p>
          </div>

          {/* Dónde y cuándo */}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <a
              href={MAPA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 rounded-[18px] border border-[#E3EAF2] bg-white p-3.5 transition hover:border-[#0A9BB8]/40"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0A9BB8]" />
              <span>
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">Dirección</span>
                <span className="block text-[12.5px] font-bold text-[#071B3A]">{DIRECCION}</span>
              </span>
            </a>
            <a
              href={`tel:+${WHATSAPP_CLINICA}`}
              className="flex items-start gap-3 rounded-[18px] border border-[#E3EAF2] bg-white p-3.5 transition hover:border-[#0A9BB8]/40"
            >
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#0A9BB8]" />
              <span>
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                  Teléfono y WhatsApp
                </span>
                <span className="block text-[12.5px] font-bold text-[#071B3A]">{WHATSAPP_CLINICA_LABEL}</span>
              </span>
            </a>
          </div>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-slate-500">
            <Clock size={13} style={{ color: TEAL }} />
            Lun a Vie 8:30–19:30 · Sáb 8:30–18:00
          </p>

          <PieClinica />
        </Tarjeta>
      </FondoClinica>

      <ChatDudas />
    </div>
  )
}
