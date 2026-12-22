/* ------------------------------------------------------------------
   Este es el único archivo que necesitas editar.
   Los colores van como [luz, medio, sombra, línea].
------------------------------------------------------------------- */

export type Tono = readonly [string, string, string, string]
export type Opcion = { id: string; nombre: string; tono: Tono; translucido?: boolean }

/** Nombre en la consola. Vacío: la persona lo escribe al final, antes de encenderla. */
export const NOMBRE = ''
export const NOMBRE_MAX = 10

/** Texto inicial de la etiqueta del cartucho. La persona lo puede cambiar. */
export const ETIQUETA = 'MI JUEGO'
export const ETIQUETA_MAX = 12

/** Mensaje final. Cada línea es un cuadro de diálogo; la firma va en el último. */
export const MENSAJE = ['Esta consola la armaste tú, tornillo por tornillo. Es toda tuya.']
export const FIRMA = 'game by tonchimatta'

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
  /** Cuánto baja por segundo pasado el 75 %. */
  bajadaFinal: 0.025,
  /** Vueltas del destornillador por tornillo. */
  vueltasTornillo: 1.6,
  /** Segundos para atornillar manteniendo presionado. */
  segundosTornillo: 1.0,
  /** Distancia (cm de la mesa) a la que una pieza encaja sola. */
  imanPieza: 2.6,
  /** Segundos sin avance antes de mostrar una pista. */
  segundosPista: 15,
}

export const CARCASAS: Opcion[] = [
  { id: 'gris', nombre: 'Gris clásico', tono: ['#dcdccf', '#a3b5a6', '#64807b', '#7d9490'] },
  { id: 'rojo', nombre: 'Rojo', tono: ['#ee4250', '#b32450', '#701a4b', '#8f1f4e'] },
  { id: 'naranjo', nombre: 'Naranjo translúcido', tono: ['#ffa53a', '#e0701f', '#9c3c24', '#b85320'], translucido: true },
  { id: 'lima', nombre: 'Verde lima', tono: ['#cdf04a', '#86c936', '#3f8f3d', '#5fa838'] },
  { id: 'azulado', nombre: 'Verde azulado', tono: ['#3ed2ba', '#1f98a0', '#1c5f7b', '#1d7c8e'] },
  { id: 'marino', nombre: 'Azul marino', tono: ['#4867c4', '#30479a', '#1f2a6c', '#263982'] },
  { id: 'morado', nombre: 'Morado translúcido', tono: ['#b684f2', '#7f4dcf', '#4d2d95', '#653cb0'], translucido: true },
  { id: 'magenta', nombre: 'Magenta', tono: ['#f55aa4', '#bb2f8b', '#73206f', '#96277d'] },
  { id: 'blanco', nombre: 'Blanco', tono: ['#ffffff', '#a6d6bd', '#5a8f8b', '#6d7fa0'] },
  { id: 'transparente', nombre: 'Transparente', tono: ['#e6faf3', '#b0ddd6', '#74aeb4', '#8fc3c4'], translucido: true },
]

export const LENTES: Opcion[] = [
  { id: 'gris', nombre: 'Gris', tono: ['#918c98', '#716c7d', '#524e62', '#5a6284'] },
  { id: 'negro', nombre: 'Negro', tono: ['#3b4048', '#2a2d38', '#1a1b28', '#59606c'] },
  { id: 'blanco', nombre: 'Blanco', tono: ['#fbfbf2', '#b9d6cb', '#6f9c9b', '#8ba5a8'] },
  { id: 'cereza', nombre: 'Cereza', tono: ['#d23a5b', '#96264f', '#5c1a44', '#7a2049'] },
  { id: 'mar', nombre: 'Mar', tono: ['#3b8fc4', '#2a6397', '#1d3e6b', '#24507f'] },
  { id: 'mostaza', nombre: 'Mostaza', tono: ['#f2c14b', '#c28a2c', '#7c5325', '#9d6d28'] },
]

/** Pantallas: cuatro tonos, del más claro al más oscuro. */
export const PANTALLAS: Opcion[] = [
  { id: 'clasica', nombre: 'Verde clásico', tono: ['#9bbc0f', '#7a9e14', '#30622f', '#0f380f'] },
  { id: 'luz', nombre: 'Retroiluminada', tono: ['#f2ffe6', '#a8dcc4', '#4d7f94', '#1b2748'] },
  { id: 'ambar', nombre: 'Tinte ámbar', tono: ['#ffd56b', '#ee9d3a', '#a24d26', '#3d1a24'] },
  { id: 'rosa', nombre: 'Tinte rosa', tono: ['#ffd3e2', '#f08bb4', '#a2417f', '#3b1746'] },
  { id: 'hielo', nombre: 'Tinte hielo', tono: ['#c9f1ff', '#79bfe6', '#3a67b0', '#161f55'] },
]

export const BOTONES: Opcion[] = [
  { id: 'carbon', nombre: 'Carbón', tono: ['#4b5358', '#32383f', '#1f232c', '#232833'] },
  { id: 'magenta', nombre: 'Magenta', tono: ['#b0307c', '#7d2170', '#4f1957', '#651d63'] },
  { id: 'rojo', nombre: 'Rojo', tono: ['#f04a4a', '#b32a48', '#701c46', '#8e2247'] },
  { id: 'naranjo', nombre: 'Naranjo', tono: ['#ff9d3d', '#d96420', '#8f3823', '#b24e20'] },
  { id: 'amarillo', nombre: 'Amarillo', tono: ['#ffe04f', '#e0a42c', '#946024', '#b88328'] },
  { id: 'verde', nombre: 'Verde', tono: ['#58d06a', '#2b9660', '#1b5c55', '#22785a'] },
  { id: 'azul', nombre: 'Azul', tono: ['#4fa8f0', '#2f6cc2', '#213f86', '#2855a2'] },
  { id: 'morado', nombre: 'Morado', tono: ['#a678ec', '#7145bf', '#46297f', '#5a369e'] },
  { id: 'gris', nombre: 'Gris', tono: ['#a5a1ab', '#7c7787', '#565266', '#686377'] },
  { id: 'blanco', nombre: 'Blanco', tono: ['#ffffff', '#b9d9cd', '#6c9b9a', '#86a7ab'] },
]

export const TORNILLOS: Opcion[] = [
  { id: 'plateado', nombre: 'Plateado', tono: ['#eef4f2', '#a3b7bd', '#5c6f80', '#46566a'] },
  { id: 'dorado', nombre: 'Dorado', tono: ['#ffe277', '#dfa32f', '#8f5c22', '#7a4a20'] },
  { id: 'negro', nombre: 'Negro', tono: ['#5a6068', '#373b46', '#1f212c', '#14161f'] },
]

/** Combinación con la que parte la consola. */
export const DISENO_INICIAL = {
  frente: 'blanco', frenteT: false,
  atras: 'igual', atrasT: false,
  lente: 'gris', pantalla: 'clasica',
  cruceta: 'carbon', a: 'magenta', b: 'magenta', ss: 'gris',
  membranas: 'rojo', tapa: 'igual', tornillos: 'plateado', cartucho: 'gris',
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
