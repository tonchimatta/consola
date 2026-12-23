/* ------------------------------------------------------------------
   Este es el único archivo que necesitas editar.
   Los textos van en español (es) e inglés (en).
   Los colores van como [luz, medio, sombra, línea].
------------------------------------------------------------------- */

export type Tono = readonly [string, string, string, string]
export type Idioma = 'es' | 'en'
export type Texto = Record<Idioma, string>
export type Opcion = { id: string; nombre: Texto; tono: Tono }

/** Nombre en la consola. Vacío: la persona lo escribe al final, antes de encenderla. */
export const NOMBRE = ''
export const NOMBRE_MAX = 10

/** Mensaje final. Cada línea es un cuadro de diálogo; la firma va en el último. Con los nombres de `SORPRESA` no sale. */
export const MENSAJE: Record<Idioma, string[]> = {
  es: ['Esta consola la armaste tú, tornillo por tornillo. Es toda tuya.'],
  en: ['You built this console yourself, screw by screw. It is all yours.'],
}
export const FIRMA = 'game by tonchimatta'

/** Sorpresa: si la persona escribe uno de estos nombres, en vez del mensaje final la pantalla se pone rosada con un corazón
    y el gato le trae stickers. Da lo mismo si va con mayúsculas. */
export const SORPRESA = ['natochi', 'natochi200']

/** Lo que va al pie de las tarjetas para compartir. */
export const AUTORIA = 'made by @tonchimatta'
export const SITIO = 'tonchimatta.com/consola'

/** Colores de la pantalla mientras muestra el corazón de la sorpresa. */
export const PANTALLA_SORPRESA: Tono = ['#ffd0e0', '#ff8fb8', '#d8407f', '#64133f']

/** Pixeles del lado corto de la pantalla. Menos pixeles, pixeles más grandes. */
export const LADO_CORTO = 240

export const DIFICULTAD = {
  /** Cuánto sube la barra (0 a 1) con cada toque a velocidad normal. */
  subidaPorToque: 0.0145,
  /** Toques por segundo que dan la subida completa. */
  ritmoIdeal: 6,
  /** Segundos sin tocar antes de que la barra empiece a bajar. */
  pausaAntesDeBajar: 0.45,
  /** Cuánto baja por segundo. */
  bajada: 0.08,
  /** Cuánto baja por segundo en el último papel. */
  bajadaFinal: 0.025,
  /** Vueltas que da un tornillo al apretarse. */
  vueltasTornillo: 2,
  /** Distancia (cm de la mesa) a la que una pieza encaja sola. */
  imanPieza: 1.9,
  /** Soplidos para limpiar un cartucho. */
  soplidos: 3,
  /** Segundos sin avance antes de que el gato ofrezca una pista. */
  segundosPista: 45,
}

/** Plástico: sirve para carcasas, lente, botones, membranas, tapa y cartuchos. Todos existen en sólido y translúcido. */
export const PLASTICOS: Opcion[] = [
  { id: 'blanco', nombre: { es: 'Blanco', en: 'White' }, tono: ['#ffffff', '#a6d6bd', '#5a8f8b', '#6d7fa0'] },
  { id: 'gris', nombre: { es: 'Gris clásico', en: 'Classic grey' }, tono: ['#dcdccf', '#a3b5a6', '#64807b', '#7d9490'] },
  { id: 'humo', nombre: { es: 'Humo', en: 'Smoke' }, tono: ['#918c98', '#716c7d', '#524e62', '#5a6284'] },
  { id: 'carbon', nombre: { es: 'Carbón', en: 'Charcoal' }, tono: ['#4b5358', '#32383f', '#1f232c', '#232833'] },
  { id: 'cristal', nombre: { es: 'Hielo', en: 'Ice' }, tono: ['#e2f8f4', '#a9d9dc', '#6aa3b4', '#86bcc4'] },
  { id: 'rojo', nombre: { es: 'Rojo', en: 'Red' }, tono: ['#ee4250', '#b32450', '#701a4b', '#8f1f4e'] },
  { id: 'magenta', nombre: { es: 'Magenta', en: 'Magenta' }, tono: ['#f55aa4', '#bb2f8b', '#73206f', '#96277d'] },
  { id: 'uva', nombre: { es: 'Uva', en: 'Grape' }, tono: ['#b0307c', '#7d2170', '#4f1957', '#651d63'] },
  { id: 'morado', nombre: { es: 'Morado', en: 'Purple' }, tono: ['#b684f2', '#7f4dcf', '#4d2d95', '#653cb0'] },
  { id: 'marino', nombre: { es: 'Azul marino', en: 'Navy' }, tono: ['#4867c4', '#30479a', '#1f2a6c', '#263982'] },
  { id: 'azul', nombre: { es: 'Celeste', en: 'Sky blue' }, tono: ['#58b4f4', '#3278c8', '#234789', '#2a5ea8'] },
  { id: 'azulado', nombre: { es: 'Turquesa', en: 'Teal' }, tono: ['#3ed2ba', '#1f98a0', '#1c5f7b', '#1d7c8e'] },
  { id: 'lima', nombre: { es: 'Lima', en: 'Lime' }, tono: ['#cdf04a', '#86c936', '#3f8f3d', '#5fa838'] },
  { id: 'amarillo', nombre: { es: 'Amarillo', en: 'Yellow' }, tono: ['#ffe04f', '#e0a42c', '#946024', '#b88328'] },
  { id: 'naranjo', nombre: { es: 'Naranjo', en: 'Orange' }, tono: ['#ffa53a', '#e0701f', '#9c3c24', '#b85320'] },
]

/** Pantallas: cuatro tonos, del más claro al más oscuro. */
export const PANTALLAS: Opcion[] = [
  { id: 'clasica', nombre: { es: 'Verde clásico', en: 'Classic green' }, tono: ['#9bbc0f', '#7a9e14', '#30622f', '#0f380f'] },
  { id: 'luz', nombre: { es: 'Con luz', en: 'Backlit' }, tono: ['#f2ffe6', '#a8dcc4', '#4d7f94', '#1b2748'] },
  { id: 'ambar', nombre: { es: 'Ámbar', en: 'Amber' }, tono: ['#ffd56b', '#ee9d3a', '#a24d26', '#3d1a24'] },
  { id: 'rosa', nombre: { es: 'Rosa', en: 'Pink' }, tono: ['#ffd3e2', '#f08bb4', '#a2417f', '#3b1746'] },
  { id: 'hielo', nombre: { es: 'Hielo', en: 'Ice' }, tono: ['#c9f1ff', '#79bfe6', '#3a67b0', '#161f55'] },
]

export const TORNILLOS: Opcion[] = [
  { id: 'plateado', nombre: { es: 'Plateado', en: 'Silver' }, tono: ['#eef4f2', '#a3b7bd', '#5c6f80', '#46566a'] },
  { id: 'dorado', nombre: { es: 'Dorado', en: 'Gold' }, tono: ['#ffe277', '#dfa32f', '#8f5c22', '#7a4a20'] },
  { id: 'negro', nombre: { es: 'Negro', en: 'Black' }, tono: ['#5a6068', '#373b46', '#1f212c', '#14161f'] },
]

/** Combinación con la que parte la consola. Un asterisco al final significa translúcido. */
export const DISENO_INICIAL = {
  frente: 'blanco', atras: 'blanco', tapa: 'blanco', lente: 'humo', pantalla: 'clasica',
  cruceta: 'carbon', a: 'uva', b: 'uva', start: 'humo', select: 'humo',
  membranas: 'rojo', tornillos: 'plateado', cartucho: 'gris', cartucho2: 'naranjo',
}

/** Paleta del mundo: selva, mesa y herramientas. */
export const MUNDO = {
  contorno: '#12380f',
  contornoNoche: '#22527f',
  noche: '#070d16',
  ambar: '#f6b44a',
  azulNoche: '#1d4a73',
  pasto: ['#8bac0f', '#539524', '#30612e'] as const,
  hoja: ['#a9c90c', '#8bac0f', '#539524', '#12380f'] as Tono,
  hojaMedia: ['#8bac0f', '#539524', '#30612e', '#12380f'] as Tono,
  hojaOscura: ['#539524', '#30612e', '#234f26', '#12380f'] as Tono,
  silueta: ['#30612e', '#30612e', '#30612e', '#30612e'] as Tono,
  madera: ['#d9dd86', '#a3b54c', '#648a37', '#a9b957'] as Tono,
  maderaOscura: ['#a3b54c', '#73953c', '#41702f', '#5f8436'] as Tono,
  tapete: ['#4d95a4', '#337082', '#214f60', '#69adb4'] as Tono,
  metal: ['#dfe9a6', '#9dbb63', '#4f7d42', '#6d9347'] as Tono,
}
