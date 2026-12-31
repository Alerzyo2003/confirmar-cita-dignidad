// Fichas de profesional que NO son personas que atiendan público (pruebas, radiografías,
// laboratorio). Se ocultan en todas las páginas donde el paciente elige con quién agendar.
export const PROFESIONALES_OCULTOS = [
  '2680b928-3eab-487b-bd66-b02428a290ec', // Doctor Test
  'ae53e9c9-e136-4d38-b68e-52183bd80987', // Doctor Radiografia
  'e2237217-eaf0-4f0f-be2a-fb0c0fbf1896', // Laboratorio
]

export const esProfesionalPublico = (p: { id: string; user_id: string }) =>
  !PROFESIONALES_OCULTOS.includes(p.id) && !PROFESIONALES_OCULTOS.includes(p.user_id)
