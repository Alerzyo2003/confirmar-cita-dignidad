'use client'
// Píxel de Meta: solo en las páginas de inicio y de agendar.
// No va en /confirmar ni /reagendar: su dirección lleva el enlace personal del paciente y el píxel se la envía a Facebook.
import Script from 'next/script'
import { usePathname } from 'next/navigation'

const PIXEL = '430028382982064'
const PAGINAS = ['/', '/agendar', '/fonasa']

// Le dice a Meta que se envió una solicitud de hora, para que mida qué anuncios traen reservas.
// Va sin datos: ni nombre, ni RUT, ni doctora, ni hora. Si el píxel está bloqueado, no pasa nada.
export function avisarReservaAMeta() {
  try {
    ;(window as unknown as { fbq?: (...args: string[]) => void }).fbq?.('track', 'Lead')
  } catch {}
}

export default function PixelMeta() {
  if (!PAGINAS.includes(usePathname())) return null
  return (
    <Script id="meta-pixel" strategy="afterInteractive">
      {`
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq.disablePushState = true;
        fbq('init', '${PIXEL}');
        fbq('track', 'PageView');
      `}
    </Script>
  )
}
