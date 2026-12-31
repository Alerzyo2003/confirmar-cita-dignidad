import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { fuenteMarca } from '../_components/fuente'
import { DIRECCION, Encabezado, FondoClinica, Tarjeta, WHATSAPP_CLINICA_LABEL, enlaceWhatsApp } from '../_components/Marca'
import { CORREO_PRIVACIDAD, FECHA_PRIVACIDAD, VERSION_PRIVACIDAD } from '@/lib/privacidad'

export const metadata: Metadata = {
  title: 'Aviso de privacidad · Clínica Dignidad',
  description: 'Qué datos pedimos, para qué los usamos y cómo ejercer tus derechos.',
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-3 rounded-[18px] border border-[#E3EAF2] bg-white p-4">
      <h2 className="text-[15px] font-black text-[#071B3A]">{titulo}</h2>
      <div className="mt-1.5 space-y-2 text-[13px] font-semibold leading-relaxed text-slate-600 [&_li]:ml-4 [&_li]:list-disc [&_li]:pl-0.5 [&_ul]:space-y-1">{children}</div>
    </section>
  )
}

export default function PrivacidadPage() {
  return (
    <div className={fuenteMarca.className}>
      <FondoClinica>
        <Tarjeta>
          <Encabezado titulo="Aviso de privacidad" bajada="Qué datos pedimos, para qué los usamos y qué puedes pedirnos." icono={<ShieldCheck className="h-6 w-6 text-[#FDB92B]" />} />

          <Bloque titulo="Quién es responsable de tus datos">
            <p>Centro Médico y Dental Dignidad SpA (Clínica Dignidad), {DIRECCION}. RUT 77.562.529-5. WhatsApp {WHATSAPP_CLINICA_LABEL}, correo {CORREO_PRIVACIDAD}.</p>
          </Bloque>

          <Bloque titulo="Qué datos pedimos">
            <ul>
              <li>Al agendar: nombre, apellido, RUT u otro documento, teléfono y, si quieres, tu correo.</li>
              <li>Al atenderte: los datos de salud de tu ficha clínica, que el profesional registra durante tu atención.</li>
            </ul>
          </Bloque>

          <Bloque titulo="Para qué los usamos">
            <ul>
              <li>Encontrar o crear tu ficha y reservar tu hora.</li>
              <li>Confirmar, recordar o cambiar tu hora por WhatsApp o correo, en algunos casos con un asistente automático.</li>
              <li>Atenderte y llevar tu ficha clínica, como exige la ley.</li>
              <li>Enviarte información de tu atención, como presupuestos, exámenes y pagos pendientes.</li>
            </ul>
            <p>No vendemos tus datos.</p>
          </Bloque>

          <Bloque titulo="Quién puede verlos">
            <p>El personal de la clínica que participa en tu atención, y las empresas que nos prestan los sistemas de agenda, ficha, correo y mensajería. Algunas guardan la información en servidores fuera de Chile, principalmente en Estados Unidos.</p>
            <p>También los entregamos cuando la ley nos obliga.</p>
          </Bloque>

          <Bloque titulo="Medición de visitas y anuncios">
            <p>Esta página usa el píxel de Meta (Facebook) para medir visitas y saber si nuestros anuncios funcionan. Meta recibe la dirección de la página que abres, datos técnicos de tu navegador y, si pides una hora desde la página de Fonasa, el aviso de que se envió una solicitud, sin tu nombre, documento, teléfono ni correo. Las páginas para confirmar o cambiar tu hora no lo usan.</p>
            <p>En tu solicitud guardamos desde qué página la hiciste y si llegaste por un anuncio.</p>
          </Bloque>

          <Bloque titulo="Cuánto tiempo los guardamos">
            <p>La ley exige conservar la ficha clínica por al menos 15 años. Por eso no podemos eliminarla antes, aunque lo pidas.</p>
          </Bloque>

          <Bloque titulo="Tus derechos">
            <p>Puedes pedir, sin costo, saber qué datos tenemos, corregirlos, y eliminarlos o bloquearlos cuando la ley lo permite. También puedes pedir que dejemos de escribirte por un medio.</p>
            <p>
              Escríbenos por <a href={enlaceWhatsApp('Hola, quiero hacer una solicitud sobre mis datos personales')} target="_blank" rel="noopener noreferrer" className="font-extrabold text-[#0A9BB8] underline underline-offset-2">WhatsApp</a>, a <a href={`mailto:${CORREO_PRIVACIDAD}`} className="font-extrabold text-[#0A9BB8] underline underline-offset-2">{CORREO_PRIVACIDAD}</a>, o acércate a recepción con tu documento de identidad. Te pediremos acreditar quién eres antes de entregar información.
            </p>
          </Bloque>

          <Bloque titulo="Si agendas para un niño, niña o adolescente">
            <p>La solicitud debe hacerla su madre, padre o representante legal.</p>
          </Bloque>

          <p className="mt-4 text-center text-[11px] font-semibold text-slate-400">Versión {VERSION_PRIVACIDAD} · {FECHA_PRIVACIDAD}</p>
          <div className="mt-3 text-center">
            <Link href="/agendar" className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[#0A9BB8] underline-offset-4 hover:underline">
              <ArrowLeft size={15} /> Ir a agendar
            </Link>
          </div>
        </Tarjeta>
      </FondoClinica>
    </div>
  )
}
