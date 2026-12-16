// Correo "Solicitud recibida, pendiente de confirmación" al agendar por la web.
// Usa la misma casilla SMTP de la clínica que AureoDent (variables SMTP_* en Vercel). Si no están, no envía nada.
// CORREO_SOLO_A (opcional): modo prueba, solo se envía a esos correos.
import nodemailer from 'nodemailer'
import { createClient } from '@supabase/supabase-js'
import { LOGO_BASE64, LOGO_CID } from './logo'

export const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const CLINICA = {
  nombre: 'Clínica Dignidad',
  lema: 'Que sonreír sea costumbre',
  direccion: 'Av. Venancia Leiva 1871, La Pintana',
  mapa: 'https://www.google.com/maps/search/?api=1&query=Av.+Venancia+Leiva+1871,+La+Pintana',
  whatsapp: '+56 9 6646 7641',
  whatsappLink: 'https://wa.me/56966467641',
  // El asistente que agenda y cambia horas responde solo, en otro numero.
  botLink: 'https://wa.me/56932715789?text=' + encodeURIComponent('Hola, quiero cambiar mi hora'),
}
const C = { navy: '#182945', teal: '#1A9EB2', tealSuave: '#E6F5F7', amarillo: '#F7B932', amarilloSuave: '#FEF6E4', verde: '#6A9532', magenta: '#A3214A', texto: '#26324A', gris: '#6B7488', fondo: '#EEF1F5', borde: '#E3E7EE' }
const FUENTE = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

const fechaDe = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`)
const fechaLarga = (iso: string) => fechaDe(iso).toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Santiago' })
const diaSemana = (iso: string) => fechaDe(iso).toLocaleDateString('es-CL', { weekday: 'long', timeZone: 'America/Santiago' })
const diaNum = (iso: string) => fechaDe(iso).toLocaleDateString('es-CL', { day: 'numeric', timeZone: 'America/Santiago' })
const mesCorto = (iso: string) => fechaDe(iso).toLocaleDateString('es-CL', { month: 'short', timeZone: 'America/Santiago' }).replace('.', '').toUpperCase()
const primerNombre = (n: string) => { const p = String(n || '').trim().split(/\s+/)[0] || ''; return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : 'paciente' }

export function plantillaSolicitudPendiente(nombre: string, fechaISO: string, hora: string, doctor: string) {
  const asunto = `Recibimos tu solicitud de hora · pendiente de confirmación`
  const cuerpo = `
    <p style="margin:0 0 6px;font-size:22px;font-weight:800;color:${C.navy}">Hola, ${esc(nombre)} 👋</p>
    <p style="margin:0 0 18px">Recibimos tu solicitud de hora de <b>evaluación</b> por nuestra web. Estos son los datos:</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 14px;border:1px solid ${C.borde};border-radius:14px;border-collapse:separate;background:#ffffff">
      <tr>
        <td width="86" align="center" valign="middle" style="width:86px;padding:16px 0;background:${C.tealSuave};border-radius:13px 0 0 13px">
          <div style="font-family:${FUENTE};font-size:12px;font-weight:700;letter-spacing:1.5px;color:${C.teal}">${esc(mesCorto(fechaISO))}</div>
          <div style="font-family:${FUENTE};font-size:32px;line-height:36px;font-weight:800;color:${C.navy}">${esc(diaNum(fechaISO))}</div>
        </td>
        <td valign="middle" style="padding:14px 18px">
          <div style="font-family:${FUENTE};font-size:13px;color:${C.gris};text-transform:capitalize">${esc(diaSemana(fechaISO))}</div>
          <div style="font-family:${FUENTE};font-size:22px;font-weight:800;color:${C.navy};margin:2px 0">${esc(hora)} hrs</div>
          <div style="font-family:${FUENTE};font-size:14px;color:${C.texto}">${esc(doctor)}</div>
        </td>
      </tr>
    </table>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px;background:${C.amarilloSuave};border-radius:12px"><tr>
      <td style="padding:14px 18px;font-family:${FUENTE};font-size:14px;line-height:1.6;color:${C.texto}">
        ⏳ <b>Tu hora aún está pendiente de confirmación.</b><br>
        La clínica revisará tu solicitud y te contactará por WhatsApp para confirmarla. Tu cita queda aprobada solo cuando la clínica te la confirme.
      </td></tr></table>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 18px;background:${C.fondo};border-radius:12px"><tr>
      <td style="padding:14px 18px;font-family:${FUENTE};font-size:14px;color:${C.texto}">
        📍 <b>${esc(CLINICA.direccion)}</b><br>
        <a href="${CLINICA.mapa}" target="_blank" style="color:${C.teal};font-weight:700;text-decoration:none">Ver cómo llegar →</a>
      </td></tr></table>
    <p style="margin:0;text-align:center;font-size:13px;color:${C.gris}">¿Quieres cambiar la hora? <a href="${CLINICA.botLink}" style="color:${C.teal};font-weight:700;text-decoration:none">Escríbenos por WhatsApp</a></p>`
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Solicitud recibida</title></head>
<body style="margin:0;padding:0;background:${C.fondo};-webkit-text-size-adjust:100%">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(`${fechaLarga(fechaISO)} a las ${hora} hrs · pendiente de confirmación`)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${C.fondo}">
    <tr><td align="center" style="padding:28px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 6px 24px rgba(24,41,69,.10)">
        <tr><td align="center" bgcolor="${C.navy}" style="background:${C.navy};padding:26px 24px 18px">
          <img src="cid:${LOGO_CID}" width="190" alt="Dignidad · Centro Médico y Dental" style="display:block;width:190px;max-width:60%;height:auto;border:0">
        </td></tr>
        <tr><td><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
          <td height="5" style="height:5px;line-height:5px;font-size:0;background:${C.teal}">&nbsp;</td>
          <td height="5" style="height:5px;line-height:5px;font-size:0;background:${C.amarillo}">&nbsp;</td>
          <td height="5" style="height:5px;line-height:5px;font-size:0;background:${C.verde}">&nbsp;</td>
          <td height="5" style="height:5px;line-height:5px;font-size:0;background:${C.magenta}">&nbsp;</td>
        </tr></table></td></tr>
        <tr><td align="center" style="padding:26px 32px 0">
          <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:${C.amarilloSuave};font-family:${FUENTE};font-size:11px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:#9A6A00">Pendiente de confirmación</span>
        </td></tr>
        <tr><td style="padding:18px 32px 30px;font-family:${FUENTE};font-size:15px;line-height:1.6;color:${C.texto}">${cuerpo}</td></tr>
        <tr><td bgcolor="${C.navy}" style="background:${C.navy};padding:22px 32px;font-family:${FUENTE};font-size:12px;line-height:1.7;color:#C9D2E3" align="center">
          <div style="font-size:15px;font-style:italic;color:#ffffff;margin-bottom:6px">${CLINICA.lema}</div>
          ${esc(CLINICA.direccion)}<br>
          WhatsApp <a href="${CLINICA.whatsappLink}" style="color:${C.amarillo};font-weight:700;text-decoration:none">${CLINICA.whatsapp}</a>
        </td></tr>
      </table>
      <p style="margin:14px 0 0;font-family:${FUENTE};font-size:11px;color:${C.gris};max-width:560px">Este es un correo automático de ${CLINICA.nombre}. Si tienes dudas, escríbenos por WhatsApp.</p>
    </td></tr>
  </table>
</body></html>`
  const texto = `Hola ${nombre}, recibimos tu solicitud de hora de evaluación en ${CLINICA.nombre}:\n` +
    `- ${fechaLarga(fechaISO)} a las ${hora} hrs con ${doctor}\n\n` +
    `Tu hora aún está PENDIENTE DE CONFIRMACIÓN. La clínica te contactará por WhatsApp para confirmarla.\n\n` +
    `Dirección: ${CLINICA.direccion}. WhatsApp: ${CLINICA.whatsapp}`
  return { asunto, html, texto }
}

const smtpConfigurado = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
const listaPrueba = () => (process.env.CORREO_SOLO_A || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean)

// Envía el aviso y lo deja en el historial de correos de AureoDent. Nunca lanza error (la cita ya quedó creada).
export async function enviarAvisoSolicitudPendiente(p: { citaId: string; pacienteId: string; email: string; nombre: string; fecha: string; hora: string; profesionalId: string }) {
  const email = p.email.trim().toLowerCase()
  if (!EMAIL_VALIDO.test(email) || !smtpConfigurado()) return
  const prueba = listaPrueba()
  if (prueba.length && !prueba.includes(email)) return
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data: prof } = await db.from('profesionales').select('nombre, apellido').eq('user_id', p.profesionalId).maybeSingle()
  const doctor = prof ? `Dr(a). ${prof.nombre || ''} ${prof.apellido || ''}`.replace(/\s+/g, ' ').trim() : 'nuestro especialista'
  const { asunto, html, texto } = plantillaSolicitudPendiente(primerNombre(p.nombre), p.fecha, p.hora, doctor)
  const registro = { tipo: 'solicitud_web', paciente_id: p.pacienteId, cita_id: p.citaId, para: email, asunto }
  try {
    const port = Number(process.env.SMTP_PORT || 465)
    const t = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      ...(process.env.SMTP_TLS_INSECURE === '1' ? { tls: { rejectUnauthorized: false } } : {}),
      connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 30000,
    })
    await t.sendMail({
      from: process.env.SMTP_FROM || `${CLINICA.nombre} <${process.env.SMTP_USER}>`,
      to: email,
      replyTo: process.env.SMTP_REPLY_TO || process.env.SMTP_USER,
      subject: asunto, html, text: texto,
      attachments: [{ filename: 'logo.png', content: Buffer.from(LOGO_BASE64, 'base64'), contentType: 'image/png', cid: LOGO_CID, contentDisposition: 'inline' }],
    })
    await db.from('correos_enviados').insert({ ...registro, estado: 'enviado' })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    console.error('No se pudo enviar el aviso de solicitud web', msg)
    await db.from('correos_enviados').insert({ ...registro, estado: 'error', error: msg.slice(0, 500) })
  }
}
