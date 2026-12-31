// Nombre y foto con que los pacientes conocen a cada profesional.
//
// En la base los nombres vienen completos, en mayúsculas y a veces con el segundo
// nombre dentro del apellido ("NATALIA" + "PAZ ÁLVAREZ MONTECINOS"), y no dice si es
// Dr. o Dra. Se asocian por el id de la ficha (tabla `profesionales`) porque los
// apellidos se repiten: hay un Dr. Cerda y una Dra. Peñaloza Cerda.
//
// Los nombres son los mismos que usa el asistente de WhatsApp (bot_profesional_nombre)
// y las fotos vienen de la web de la clínica, recortadas en cuadrado a 520 px.
//
// Para sumar a alguien: dejar su foto en public/equipo y agregar su línea acá.
// Quien no esté en la lista igual aparece, con su nombre de la ficha y sus iniciales.

type Ficha = { nombre: string; foto?: string }

const EQUIPO: Record<string, Ficha> = {
  // Endodoncia
  '888aa12f-039c-4ae7-9cf5-cd406262b653': { nombre: 'Dra. Antonia Urbina', foto: '/equipo/antonia-urbina.webp' },
  '50238683-5ce6-4755-8a99-688b7913cfc8': { nombre: 'Dra. Natalia Álvarez', foto: '/equipo/natalia-alvarez.webp' },
  // General
  // En la ficha figura como "ISAAC ISRAEL LEYTON"; los pacientes lo conocen como Dr. Isaac Reyes
  '1e3e5029-3700-4f9e-94b9-dc56410784f0': { nombre: 'Dr. Isaac Reyes', foto: '/equipo/isaac-reyes.webp' },
  'bc72e93f-8267-47dc-be4b-b4f8a4f8f555': { nombre: 'Dra. Moyra Canales', foto: '/equipo/moyra-canales.webp' },
  '341e5213-c690-48c9-a0b4-ba18486b2e7a': { nombre: 'Dr. Patricio Yavar', foto: '/equipo/patricio-yavar.webp' },
  'ab64bb89-5c53-4a42-9803-32e9beaafa4d': { nombre: 'Dr. Paulo Cerda', foto: '/equipo/paulo-cerda.webp' },
  '46cb2a6d-81d8-4213-9b5d-c9d73dfcb90a': { nombre: 'Dra. Tamara Gómez', foto: '/equipo/tamara-gomez.webp' },
  // Implantología
  'c67042b8-a07b-4ee6-9c6a-65b129c58911': { nombre: 'Dr. Diego Torrijos', foto: '/equipo/diego-torrijos.webp' },
  '68f1949d-0a87-454e-9d8a-b693d809b191': { nombre: 'Dr. Jaime Salazar', foto: '/equipo/jaime-salazar.webp' },
  'b4f7fb62-f49d-4e42-8ab1-6bb4e9f9e47b': { nombre: 'Dra. Nathalia Peñaloza', foto: '/equipo/nathalia-penaloza.webp' },
  // Ortodoncia
  '431605f2-e7ce-4089-8215-59cbc5614d20': { nombre: 'Dra. Bárbara Leal', foto: '/equipo/barbara-leal.webp' },
  'dde02efe-3817-48c5-a772-0b1fc75b8463': { nombre: 'Dra. Valeska Moraga', foto: '/equipo/valeska-moraga.webp' },
  '039fd93a-01e1-40d2-b0be-243b0cc94282': { nombre: 'Dr. Víctor Morgado', foto: '/equipo/victor-morgado.webp' },
  // Podología
  '95b63e05-4b3a-4a3f-9d8c-2c53debe1113': { nombre: 'Podóloga Saira Marín', foto: '/equipo/saira-marin.webp' },
  // Rehabilitación oral
  'e8c3c8a1-2a83-4b6a-8a33-18072c491b93': { nombre: 'Dr. Diego Provoste', foto: '/equipo/diego-provoste.webp' },
  'b70701c1-4b6a-4f23-a3e2-53b8376dffbc': { nombre: 'Dr. Pedro Chacón', foto: '/equipo/pedro-chacon.webp' },
}

const capitalizar = (texto: string) =>
  texto.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|\s|-)([a-záéíóúñü])/g, (_, sep, letra) => sep + letra.toUpperCase())

type Persona = { id: string; nombre: string; apellido: string }

/** "Dra. Natalia Álvarez". Si no está en la lista, su nombre de la ficha, sin Dr. ni Dra. */
export const nombrePublico = (p: Persona) => EQUIPO[p.id]?.nombre ?? capitalizar(`${p.nombre} ${p.apellido}`)

export const fotoPublica = (p: Persona) => EQUIPO[p.id]?.foto ?? null

export const iniciales = (p: Persona) => `${p.nombre.trim()[0] ?? ''}${p.apellido.trim()[0] ?? ''}`.toUpperCase()
