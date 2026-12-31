import type { Metadata } from 'next'
import { BrandBar, FondoClinica } from '../_components/Marca'
import { fuenteMarca } from '../_components/fuente'
import ChatDudas from './ChatDudas'
import FonasaFlujo from './FonasaFlujo'
import { obtenerEndodoncistas } from './endodoncistas'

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

export default async function FonasaPage() {
  const endodoncistas = await obtenerEndodoncistas()

  return (
    <div className={fuenteMarca.className}>
      <FondoClinica centrado>
        {/* Tarjeta ancha: el contenido va cambiando de pantalla dentro de ella */}
        <section className="w-full max-w-[1120px] overflow-hidden rounded-[28px] bg-[#F6F9FD] shadow-[0_28px_90px_-25px_rgba(7,27,58,0.65)] ring-1 ring-white/50">
          <BrandBar />
          <FonasaFlujo endodoncistas={endodoncistas} />
        </section>
      </FondoClinica>

      <ChatDudas />
    </div>
  )
}
