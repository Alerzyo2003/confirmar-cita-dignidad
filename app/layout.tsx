import './globals.css'
import PixelMeta from './_components/PixelMeta'

export const metadata = {
  title: 'Confirmar Cita',
  description: 'Confirma tu cita médica',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <PixelMeta />
        {children}
      </body>
    </html>
  )
}
