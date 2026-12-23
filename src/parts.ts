/* ------------------------------------------------------------------
   Datos de cada pieza. El ensamblaje, la vista explosionada y la
   revelación leen las posiciones desde aquí; nadie más las repite.

   Coordenadas de la consola (cm): x derecha, y hacia arriba de la
   pantalla, z hacia quien la mira. z = 0 es la unión de las carcasas.
   Mesa (cm): x y z sobre la tabla. El alto se calcula solo.
------------------------------------------------------------------- */
import { PANTALLAS, PLASTICOS, TORNILLOS, type Opcion, type Texto } from './config'

export type Vec3 = [number, number, number]
export type Mitad = 'frente' | 'atras'
export type PiezaId =
  | 'lente' | 'cruceta' | 'botonB' | 'botonA' | 'select' | 'start'
  | 'membCruceta' | 'membAB' | 'membSS' | 'pantalla' | 'parlante' | 'placaFrontal'
  | 'tp1' | 'tp2' | 'tp3' | 'tp4' | 'placaPrincipal' | 'cable'
  | 'tt1' | 'tt2' | 'tt3' | 'tt4' | 'tt5' | 'tt6'
  | 'bat1' | 'bat2' | 'bat3' | 'bat4' | 'tapa' | 'cartucho' | 'cartucho2'
  | 'carcasaFrontal' | 'carcasaTrasera'

type Lugar = { x: number; z: number; giro: number; cara: 'frente' | 'atras' }
export type Pieza = {
  id: PiezaId
  /** Con artículo, para que el gato la nombre en una frase. */
  nombre: Texto
  mitad: Mitad
  /** Posición final dentro de la consola. */
  final: Vec3
  /** Desplazamiento en la vista explosionada. */
  explota: Vec3
  /** Lugar sobre la mesa: x, z, giro en grados y qué cara queda arriba. */
  mesa: Lugar
  tornillo?: boolean
  /** Ruta a un modelo GLB hecho en Blender, en las mismas coordenadas de la consola. */
  glb?: string
}

const P = (p: Pieza) => p
const n = (es: string, en: string): Texto => ({ es, en })
const tornilloPlaca = (id: PiezaId, x: number, y: number, i: number) => P({
  id, nombre: n('un tornillo de la placa', 'a board screw'), mitad: 'frente', final: [x, y, 0.5], explota: [0, 0, -0.1], tornillo: true,
  mesa: { x: 3.4 + i * 1.5, z: 11.6, giro: 0, cara: 'atras' },
})
const tornilloTrasero = (id: PiezaId, x: number, y: number, i: number) => P({
  id, nombre: n('un tornillo trasero', 'a back screw'), mitad: 'atras', final: [x, y, -1.5], explota: [0, 0, -4.6], tornillo: true,
  mesa: { x: 3.4 + (i % 3) * 1.6, z: -13.2 + Math.floor(i / 3) * 1.6, giro: 0, cara: 'atras' },
})
const bateria = (id: PiezaId, i: number) => P({
  id, nombre: n('una pila', 'a battery'), mitad: 'atras', final: [-2.1 + i * 1.4, -4.05, -0.86], explota: [0, 0, -3.3],
  mesa: { x: 12.8 + i * 1.8, z: 3.9, giro: [4, -3, 2, -5][i], cara: 'atras' },
})

export const PIEZAS: Pieza[] = [
  P({ id: 'carcasaFrontal', nombre: n('la carcasa frontal', 'the front shell'), mitad: 'frente', final: [0, 0, 0.8], explota: [0, 0, 3.7], mesa: { x: -6, z: 0, giro: 0, cara: 'frente' } }),
  P({ id: 'carcasaTrasera', nombre: n('la carcasa trasera', 'the back shell'), mitad: 'atras', final: [0, 0, -0.8], explota: [0, 0, -2.1], mesa: { x: 5.4, z: 0, giro: 0, cara: 'frente' } }),
  P({ id: 'lente', nombre: n('el lente', 'the lens'), mitad: 'frente', final: [0, 3.25, 1.66], explota: [0, 0, 6.7], mesa: { x: -3.4, z: -11.8, giro: 3, cara: 'frente' } }),
  P({ id: 'cruceta', nombre: n('la cruceta', 'the D-pad'), mitad: 'frente', final: [-2.8, -2.7, 1.6], explota: [0, 0, 5.4], mesa: { x: -9.4, z: 11.4, giro: 14, cara: 'atras' } }),
  P({ id: 'botonB', nombre: n('el botón B', 'the B button'), mitad: 'frente', final: [1.8, -3.17, 1.55], explota: [0, 0, 5.4], mesa: { x: 13.6, z: 13.2, giro: 0, cara: 'atras' } }),
  P({ id: 'botonA', nombre: n('el botón A', 'the A button'), mitad: 'frente', final: [3.25, -2.4, 1.55], explota: [0, 0, 5.4], mesa: { x: -6.2, z: 13, giro: 0, cara: 'atras' } }),
  P({ id: 'select', nombre: n('el botón Select', 'the Select button'), mitad: 'frente', final: [-0.95, -5.5, 1.5], explota: [0, 0, 5.0], mesa: { x: -12.6, z: 13.4, giro: 30, cara: 'atras' } }),
  P({ id: 'start', nombre: n('el botón Start', 'the Start button'), mitad: 'frente', final: [0.5, -5.5, 1.5], explota: [0, 0, 5.0], mesa: { x: 10.8, z: 13.4, giro: -10, cara: 'atras' } }),
  P({ id: 'membCruceta', nombre: n('la membrana de la cruceta', 'the D-pad membrane'), mitad: 'frente', final: [-2.8, -2.7, 0.98], explota: [0, 0, 2.7], mesa: { x: -13.4, z: 10.6, giro: 8, cara: 'atras' } }),
  P({ id: 'membAB', nombre: n('la membrana de A y B', 'the A and B membrane'), mitad: 'frente', final: [2.52, -2.78, 0.98], explota: [0, 0, 2.7], mesa: { x: -2.2, z: 11.4, giro: -14, cara: 'atras' } }),
  P({ id: 'membSS', nombre: n('la membrana de Start y Select', 'the Start and Select membrane'), mitad: 'frente', final: [-0.22, -5.5, 0.98], explota: [0, 0, 2.7], mesa: { x: -1.4, z: 13.8, giro: 5, cara: 'atras' } }),
  P({ id: 'pantalla', nombre: n('la pantalla', 'the screen'), mitad: 'frente', final: [-0.05, 3.15, 1.15], explota: [0, 0, 1.9], mesa: { x: 11.4, z: -11.8, giro: -6, cara: 'atras' } }),
  P({ id: 'parlante', nombre: n('el parlante', 'the speaker'), mitad: 'frente', final: [2.5, -5.55, 0.8], explota: [0, 0, 0.6], mesa: { x: 13.2, z: 9.2, giro: 0, cara: 'atras' } }),
  P({ id: 'placaFrontal', nombre: n('la placa frontal', 'the front board'), mitad: 'frente', final: [0, 0, 0.68], explota: [0, 0, 1.1], mesa: { x: -15.6, z: -7, giro: 4, cara: 'atras' } }),
  tornilloPlaca('tp1', -3.6, 6.35, 0), tornilloPlaca('tp2', 3.6, 6.35, 1), tornilloPlaca('tp3', -3.6, -6.35, 2), tornilloPlaca('tp4', 0.45, -6.45, 3),
  P({ id: 'placaPrincipal', nombre: n('la placa principal', 'the main board'), mitad: 'atras', final: [0, 2.7, -0.09], explota: [0, 0, -0.7], mesa: { x: 15.8, z: -4.6, giro: 6, cara: 'frente' } }),
  P({ id: 'cable', nombre: n('el cable plano', 'the ribbon cable'), mitad: 'frente', final: [-3.3, 1.7, 0.38], explota: [0, 0, 1.1], mesa: { x: -0.4, z: -1.7, giro: 0, cara: 'atras' } }),
  tornilloTrasero('tt1', -3.75, 6.5, 0), tornilloTrasero('tt2', 3.75, 6.5, 1), tornilloTrasero('tt3', -3.75, 0.2, 2),
  tornilloTrasero('tt4', 3.75, 0.2, 3), tornilloTrasero('tt5', -3.75, -6.5, 4), tornilloTrasero('tt6', 3.82, -4.5, 5),
  bateria('bat1', 0), bateria('bat2', 1), bateria('bat3', 2), bateria('bat4', 3),
  P({ id: 'tapa', nombre: n('la tapa de las pilas', 'the battery cover'), mitad: 'atras', final: [0, -4.02, -1.53], explota: [0, 0, -4.4], mesa: { x: 17, z: 10.4, giro: -8, cara: 'atras' } }),
  P({ id: 'cartucho', nombre: n('el cartucho de Gatobra', 'the Gatobra cartridge'), mitad: 'atras', final: [0, 4.75, -1.17], explota: [0, 7.4, -1.6], mesa: { x: 17, z: -12, giro: 90, cara: 'atras' } }),
  P({ id: 'cartucho2', nombre: n('el cartucho de Cablebra', 'the Cablebra cartridge'), mitad: 'atras', final: [0, 4.75, -1.17], explota: [0, 7.4, -1.6], mesa: { x: -10.8, z: -11.8, giro: 98, cara: 'atras' } }),
]
export const PIEZA = Object.fromEntries(PIEZAS.map(p => [p.id, p])) as Record<PiezaId, Pieza>
export const SUELTAS = PIEZAS.filter(p => !p.id.startsWith('carcasa')).map(p => p.id)
export const CARTUCHOS: PiezaId[] = ['cartucho', 'cartucho2']
export const PILAS: PiezaId[] = ['bat1', 'bat2', 'bat3', 'bat4']
export const TP: PiezaId[] = ['tp1', 'tp2', 'tp3', 'tp4']
export const TT: PiezaId[] = ['tt1', 'tt2', 'tt3', 'tt4', 'tt5', 'tt6']
/** Una consola completa lleva un solo cartucho. */
export const TOTAL = SUELTAS.length - 1
/** Vuelta correcta de cada pila (0: positivo hacia la pantalla). Van alternadas. */
export const POLO: Partial<Record<PiezaId, number>> = { bat1: 0, bat2: 1, bat3: 0, bat4: 1 }

/** Personalización: cada pieza de color por separado, acostada sobre la mesa. */
export type Ranura = 'frente' | 'atras' | 'tapa' | 'lente' | 'pantalla' | 'cruceta' | 'a' | 'b' | 'start' | 'select' | 'membranas' | 'tornillos' | 'cartucho' | 'cartucho2'
export type DefRanura = { id: Ranura; nombre: Texto; opciones: Opcion[]; plastico: boolean; grupo?: { nombre: Texto; ids: Ranura[] }; piezas: { id: PiezaId; x: number; z: number; e: number; cara: 'frente' | 'atras'; giro?: number }[] }
const CASCO = { nombre: n('Usar en toda la carcasa', 'Use on the whole shell'), ids: ['frente', 'atras', 'tapa'] as Ranura[] }
const TECLAS = { nombre: n('Usar en todos los botones', 'Use on every button'), ids: ['cruceta', 'a', 'b', 'start', 'select'] as Ranura[] }
export const RANURAS: DefRanura[] = [
  { id: 'frente', nombre: n('Carcasa frontal', 'Front shell'), opciones: PLASTICOS, plastico: true, grupo: CASCO, piezas: [{ id: 'carcasaFrontal', x: -13.4, z: 0, e: 1, cara: 'frente' }] },
  { id: 'atras', nombre: n('Carcasa trasera', 'Back shell'), opciones: PLASTICOS, plastico: true, grupo: CASCO, piezas: [{ id: 'carcasaTrasera', x: -3.2, z: 0, e: 1, cara: 'atras' }] },
  { id: 'lente', nombre: n('Lente', 'Lens'), opciones: PLASTICOS, plastico: true, piezas: [{ id: 'lente', x: 6.4, z: -4.9, e: 1, cara: 'frente' }] },
  { id: 'pantalla', nombre: n('Pantalla', 'Screen'), opciones: PANTALLAS, plastico: false, piezas: [{ id: 'pantalla', x: 14, z: -4.9, e: 1, cara: 'frente' }] },
  { id: 'tapa', nombre: n('Tapa de las pilas', 'Battery cover'), opciones: PLASTICOS, plastico: true, grupo: CASCO, piezas: [{ id: 'tapa', x: 5.6, z: 1.5, e: 0.9, cara: 'atras' }] },
  { id: 'cartucho', nombre: n('Cartucho de Gatobra', 'Gatobra cartridge'), opciones: PLASTICOS, plastico: true, piezas: [{ id: 'cartucho', x: 11.9, z: 1.5, e: 0.86, cara: 'atras' }] },
  { id: 'cartucho2', nombre: n('Cartucho de Cablebra', 'Cablebra cartridge'), opciones: PLASTICOS, plastico: true, piezas: [{ id: 'cartucho2', x: 17.4, z: 1.5, e: 0.86, cara: 'atras' }] },
  { id: 'cruceta', nombre: n('Cruceta', 'D-pad'), opciones: PLASTICOS, plastico: true, grupo: TECLAS, piezas: [{ id: 'cruceta', x: 3.8, z: 6.9, e: 1.15, cara: 'frente' }] },
  { id: 'b', nombre: n('Botón B', 'B button'), opciones: PLASTICOS, plastico: true, grupo: TECLAS, piezas: [{ id: 'botonB', x: 7.1, z: 7.4, e: 1.6, cara: 'frente' }] },
  { id: 'a', nombre: n('Botón A', 'A button'), opciones: PLASTICOS, plastico: true, grupo: TECLAS, piezas: [{ id: 'botonA', x: 9.6, z: 6.2, e: 1.6, cara: 'frente' }] },
  { id: 'select', nombre: n('Botón Select', 'Select button'), opciones: PLASTICOS, plastico: true, grupo: TECLAS, piezas: [{ id: 'select', x: 11.9, z: 7.4, e: 1.6, cara: 'frente' }] },
  { id: 'start', nombre: n('Botón Start', 'Start button'), opciones: PLASTICOS, plastico: true, grupo: TECLAS, piezas: [{ id: 'start', x: 13.9, z: 6.4, e: 1.6, cara: 'frente' }] },
  { id: 'membranas', nombre: n('Membranas', 'Membranes'), opciones: PLASTICOS, plastico: true, piezas: [{ id: 'membAB', x: 17.6, z: 5.9, e: 0.9, cara: 'frente' }, { id: 'membSS', x: 17.7, z: 8.2, e: 0.9, cara: 'frente' }] },
  { id: 'tornillos', nombre: n('Tornillos', 'Screws'), opciones: TORNILLOS, plastico: false, piezas: [{ id: 'tt1', x: 18.4, z: -6, e: 2.4, cara: 'atras' }, { id: 'tt2', x: 18.4, z: -3.8, e: 2.4, cara: 'atras' }] },
]
export const RANURA = Object.fromEntries(RANURAS.map(r => [r.id, r])) as Record<Ranura, DefRanura>
