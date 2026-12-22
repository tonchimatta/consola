/* ------------------------------------------------------------------
   Datos de cada pieza. El ensamblaje, la vista explosionada y la
   revelación leen las posiciones desde aquí; nadie más las repite.

   Coordenadas de la consola (cm): x derecha, y hacia arriba de la
   pantalla, z hacia quien la mira. z = 0 es la unión de las carcasas.
   Mesa (cm): x y z sobre la tabla. El alto se calcula solo.
------------------------------------------------------------------- */
import { BOTONES, CARCASAS, LENTES, PANTALLAS, TORNILLOS, type Opcion } from './config'

export type Vec3 = [number, number, number]
export type Mitad = 'frente' | 'atras'
export type PiezaId =
  | 'lente' | 'cruceta' | 'botonB' | 'botonA' | 'select' | 'start'
  | 'membCruceta' | 'membAB' | 'membSS' | 'pantalla' | 'parlante' | 'placaFrontal'
  | 'tp1' | 'tp2' | 'tp3' | 'tp4' | 'placaPrincipal' | 'cable'
  | 'tt1' | 'tt2' | 'tt3' | 'tt4' | 'tt5' | 'tt6'
  | 'bat1' | 'bat2' | 'bat3' | 'bat4' | 'tapa' | 'cartucho'
  | 'carcasaFrontal' | 'carcasaTrasera'

export type Pieza = {
  id: PiezaId
  nombre: string
  /** Paso del ensamblaje en que se coloca. 0: ya está en la mesa de trabajo. */
  paso: number
  /** Orden dentro del paso: solo se puede tomar cuando las anteriores están puestas. */
  orden?: number
  mitad: Mitad
  /** Posición final dentro de la consola. */
  final: Vec3
  /** Desplazamiento en la vista explosionada. */
  explota: Vec3
  /** Lugar sobre la mesa: x, z, giro en grados y qué cara queda arriba. */
  mesa: { x: number; z: number; giro: number; cara: 'frente' | 'atras' }
  tornillo?: boolean
  /** Por dónde entra: hacia el frente, o deslizada desde arriba. */
  entra?: 'desliza'
  /** Ruta a un modelo GLB hecho en Blender, en las mismas coordenadas de la consola. */
  glb?: string
}

const P = (p: Pieza) => p
const tornilloPlaca = (id: PiezaId, x: number, y: number, i: number) => P({
  id, nombre: 'Tornillo de la placa', paso: 6, mitad: 'frente', final: [x, y, 0.5], explota: [0, 0, -0.1], tornillo: true,
  mesa: { x: -2.4 + i * 1.5, z: -10.6, giro: 0, cara: 'atras' },
})
const tornilloTrasero = (id: PiezaId, x: number, y: number, i: number) => P({
  id, nombre: 'Tornillo trasero', paso: 9, mitad: 'atras', final: [x, y, -1.5], explota: [0, 0, -4.6], tornillo: true,
  mesa: { x: 5 + (i % 3) * 1.5, z: -11.4 + Math.floor(i / 3) * 1.6, giro: 0, cara: 'atras' },
})
const bateria = (id: PiezaId, i: number) => P({
  id, nombre: 'Batería', paso: 10, orden: 0, mitad: 'atras', final: [-2.1 + i * 1.4, -4.05, -0.86], explota: [0, 0, -3.3],
  mesa: { x: 12.4 + i * 1.75, z: 2.6, giro: 0, cara: 'atras' },
})

export const PIEZAS: Pieza[] = [
  P({ id: 'carcasaFrontal', nombre: 'Carcasa frontal', paso: 0, mitad: 'frente', final: [0, 0, 0.8], explota: [0, 0, 3.7], mesa: { x: -6, z: 0, giro: 0, cara: 'frente' } }),
  P({ id: 'carcasaTrasera', nombre: 'Carcasa trasera', paso: 0, mitad: 'atras', final: [0, 0, -0.8], explota: [0, 0, -2.1], mesa: { x: 5.4, z: 0, giro: 0, cara: 'frente' } }),
  P({ id: 'lente', nombre: 'Lente', paso: 1, mitad: 'frente', final: [0, 3.25, 1.66], explota: [0, 0, 6.7], mesa: { x: -7.7, z: -11.7, giro: 0, cara: 'frente' } }),
  P({ id: 'cruceta', nombre: 'Cruceta', paso: 2, mitad: 'frente', final: [-2.8, -2.7, 1.6], explota: [0, 0, 5.4], mesa: { x: -10, z: 10.6, giro: 12, cara: 'atras' } }),
  P({ id: 'botonB', nombre: 'Botón B', paso: 2, mitad: 'frente', final: [1.8, -3.17, 1.55], explota: [0, 0, 5.4], mesa: { x: -6.8, z: 11.4, giro: 0, cara: 'atras' } }),
  P({ id: 'botonA', nombre: 'Botón A', paso: 2, mitad: 'frente', final: [3.25, -2.4, 1.55], explota: [0, 0, 5.4], mesa: { x: -5, z: 10.4, giro: 0, cara: 'atras' } }),
  P({ id: 'select', nombre: 'Select', paso: 3, mitad: 'frente', final: [-0.95, -5.5, 1.5], explota: [0, 0, 5.0], mesa: { x: -2.6, z: 10.4, giro: 30, cara: 'atras' } }),
  P({ id: 'start', nombre: 'Start', paso: 3, mitad: 'frente', final: [0.5, -5.5, 1.5], explota: [0, 0, 5.0], mesa: { x: -2, z: 12, giro: -10, cara: 'atras' } }),
  P({ id: 'membCruceta', nombre: 'Membrana de la cruceta', paso: 4, mitad: 'frente', final: [-2.8, -2.7, 0.98], explota: [0, 0, 2.7], mesa: { x: 0.8, z: 11, giro: 8, cara: 'atras' } }),
  P({ id: 'membAB', nombre: 'Membrana de A y B', paso: 4, mitad: 'frente', final: [2.52, -2.78, 0.98], explota: [0, 0, 2.7], mesa: { x: 4.2, z: 10.6, giro: -14, cara: 'atras' } }),
  P({ id: 'membSS', nombre: 'Membrana de Start y Select', paso: 4, mitad: 'frente', final: [-0.22, -5.5, 0.98], explota: [0, 0, 2.7], mesa: { x: 7.4, z: 11.2, giro: 5, cara: 'atras' } }),
  P({ id: 'pantalla', nombre: 'Pantalla', paso: 5, orden: 0, mitad: 'frente', final: [-0.05, 3.15, 1.15], explota: [0, 0, 1.9], mesa: { x: -14.6, z: 5.4, giro: -6, cara: 'atras' } }),
  P({ id: 'parlante', nombre: 'Parlante', paso: 5, orden: 0, mitad: 'frente', final: [2.5, -5.55, 0.8], explota: [0, 0, 0.6], mesa: { x: -14.4, z: 10.6, giro: 0, cara: 'atras' } }),
  P({ id: 'placaFrontal', nombre: 'Placa frontal', paso: 5, orden: 1, mitad: 'frente', final: [0, 0, 0.68], explota: [0, 0, 1.1], mesa: { x: -15.6, z: -5, giro: 4, cara: 'atras' } }),
  tornilloPlaca('tp1', -3.6, 6.35, 0), tornilloPlaca('tp2', 3.6, 6.35, 1), tornilloPlaca('tp3', -3.6, -6.35, 2), tornilloPlaca('tp4', 0.45, -6.45, 3),
  P({ id: 'placaPrincipal', nombre: 'Placa principal', paso: 7, mitad: 'atras', final: [0, 2.7, -0.09], explota: [0, 0, -0.7], mesa: { x: 15.4, z: -4.8, giro: 6, cara: 'frente' } }),
  P({ id: 'cable', nombre: 'Cable plano', paso: 8, mitad: 'frente', final: [-3.3, 1.7, 0.38], explota: [0, 0, 1.1], mesa: { x: -0.4, z: -1.7, giro: 0, cara: 'atras' } }),
  tornilloTrasero('tt1', -3.75, 6.5, 0), tornilloTrasero('tt2', 3.75, 6.5, 1), tornilloTrasero('tt3', -3.75, 0.2, 2),
  tornilloTrasero('tt4', 3.75, 0.2, 3), tornilloTrasero('tt5', -3.75, -6.5, 4), tornilloTrasero('tt6', 3.82, -4.5, 5),
  bateria('bat1', 0), bateria('bat2', 1), bateria('bat3', 2), bateria('bat4', 3),
  P({ id: 'tapa', nombre: 'Tapa de baterías', paso: 10, orden: 1, mitad: 'atras', final: [0, -4.02, -1.53], explota: [0, 0, -4.4], mesa: { x: 14.6, z: 8.4, giro: -8, cara: 'atras' } }),
  P({ id: 'cartucho', nombre: 'Cartucho', paso: 11, mitad: 'atras', final: [0, 4.75, -1.17], explota: [0, 7.4, -1.6], mesa: { x: 13.6, z: -11.9, giro: 90, cara: 'atras' }, entra: 'desliza' }),
]
export const PIEZA = Object.fromEntries(PIEZAS.map(p => [p.id, p])) as Record<PiezaId, Pieza>
export const ORDEN_IDS = PIEZAS.filter(p => p.paso > 0).sort((a, b) => a.paso - b.paso || (a.orden ?? 0) - (b.orden ?? 0)).map(p => p.id)

/** Encuadre de cada paso: centro sobre la mesa y tamaño visible (cm). */
export type Encuadre = { x: number; z: number; w: number; h: number }
export const PASOS: { titulo: string; ayuda: string; pista: string; camara: Encuadre }[] = [
  { titulo: '', ayuda: '', pista: '', camara: { x: 0, z: 0, w: 30, h: 16 } },
  { titulo: 'El lente', ayuda: 'Arrastra el lente hasta la silueta que parpadea.', pista: 'El lente es el marco plano. Va sobre la ventana de la carcasa.', camara: { x: -6.6, z: -4, w: 25, h: 14 } },
  { titulo: 'Cruceta, A y B', ayuda: 'Di vuelta la carcasa. Ahora pon la cruceta y los botones A y B.', pista: 'La cruceta tiene forma de cruz. A y B son los redondos.', camara: { x: -6.2, z: 4.4, w: 24, h: 14 } },
  { titulo: 'Start y Select', ayuda: 'Siguen los dos botones largos: Start y Select.', pista: 'Van en las dos ranuras inclinadas del centro.', camara: { x: -5.4, z: 5.2, w: 24, h: 14 } },
  { titulo: 'Membranas', ayuda: 'Las membranas hacen que los botones vuelvan a subir. Son tres.', pista: 'Cada membrana tapa los botones que ya pusiste.', camara: { x: -3, z: 4.6, w: 28, h: 15 } },
  { titulo: 'Pantalla, parlante y placa', ayuda: 'Primero la pantalla y el parlante. Después, la placa verde encima.', pista: 'La pantalla va en la ventana. El parlante, en la esquina redonda.', camara: { x: -10, z: 1.6, w: 28, h: 16 } },
  { titulo: 'Tornillos de la placa', ayuda: 'Lleva un tornillo a su agujero. Luego gira en círculos, o mantén presionado.', pista: 'Arrastra un tornillo. Cuando aparezca el destornillador, mantén presionado.', camara: { x: -5, z: -2.6, w: 25, h: 15 } },
  { titulo: 'La placa principal', ayuda: 'Pasa a la otra mitad: la placa principal va en la carcasa trasera.', pista: 'Es la placa verde de la derecha.', camara: { x: 9.6, z: -1.6, w: 25, h: 15 } },
  { titulo: 'El cable plano', ayuda: 'Toma la punta del cable y conéctala a la placa frontal. Después cierro las dos mitades.', pista: 'La punta amarilla del cable va en el conector de la otra placa.', camara: { x: 0, z: 1, w: 29, h: 16 } },
  { titulo: 'Tornillos traseros', ayuda: 'Ya es una consola. Asegúrala con seis tornillos.', pista: 'Hay un agujero en cada esquina y uno a cada lado.', camara: { x: 1.6, z: -3.4, w: 27, h: 16 } },
  { titulo: 'Baterías y tapa', ayuda: 'Pon las cuatro baterías y cierra con la tapa.', pista: 'Las baterías van una al lado de la otra. Yo cuido que queden hacia el lado correcto.', camara: { x: 7, z: 2.4, w: 29, h: 16 } },
  { titulo: 'El cartucho', ayuda: 'Llegó con polvo. Pásale el cursor por encima para limpiarlo y después insértalo.', pista: 'Limpia el cartucho y llévalo a la ranura de arriba.', camara: { x: 6, z: -5, w: 27, h: 16 } },
]
export const ULTIMO_PASO = PASOS.length - 1

/** Personalización: qué se puede elegir y con qué opciones. */
export type Ranura = 'frente' | 'atras' | 'lente' | 'pantalla' | 'cruceta' | 'a' | 'b' | 'ss' | 'membranas' | 'tapa' | 'tornillos' | 'cartucho'
export type DefRanura = { id: Ranura; nombre: string; muestra: PiezaId; escala: number; opciones: Opcion[]; vista: 'frente' | 'atras' | 'abierta'; igual?: boolean; acabado?: boolean }
export const CATEGORIAS: { id: string; nombre: string; ranuras: DefRanura[] }[] = [
  { id: 'carcasa', nombre: 'Carcasa', ranuras: [
    { id: 'frente', nombre: 'Frontal', muestra: 'carcasaFrontal', escala: 0.3, opciones: CARCASAS, vista: 'frente', acabado: true },
    { id: 'atras', nombre: 'Trasera', muestra: 'carcasaTrasera', escala: 0.3, opciones: CARCASAS, vista: 'atras', igual: true, acabado: true },
  ] },
  { id: 'pantalla', nombre: 'Pantalla', ranuras: [
    { id: 'lente', nombre: 'Lente', muestra: 'lente', escala: 0.5, opciones: LENTES, vista: 'frente' },
    { id: 'pantalla', nombre: 'Pantalla', muestra: 'pantalla', escala: 0.62, opciones: PANTALLAS, vista: 'frente' },
  ] },
  { id: 'botones', nombre: 'Botones', ranuras: [
    { id: 'cruceta', nombre: 'Cruceta', muestra: 'cruceta', escala: 1.1, opciones: BOTONES, vista: 'frente' },
    { id: 'a', nombre: 'A', muestra: 'botonA', escala: 1.8, opciones: BOTONES, vista: 'frente' },
    { id: 'b', nombre: 'B', muestra: 'botonB', escala: 1.8, opciones: BOTONES, vista: 'frente' },
    { id: 'ss', nombre: 'Start y Select', muestra: 'start', escala: 2.2, opciones: BOTONES, vista: 'frente' },
    { id: 'membranas', nombre: 'Membranas', muestra: 'membAB', escala: 0.85, opciones: BOTONES, vista: 'abierta' },
  ] },
  { id: 'detalles', nombre: 'Detalles', ranuras: [
    { id: 'tapa', nombre: 'Tapa de baterías', muestra: 'tapa', escala: 0.42, opciones: CARCASAS, vista: 'atras', igual: true },
    { id: 'tornillos', nombre: 'Tornillos', muestra: 'tt1', escala: 3.2, opciones: TORNILLOS, vista: 'atras' },
    { id: 'cartucho', nombre: 'Cartucho', muestra: 'cartucho', escala: 0.42, opciones: BOTONES, vista: 'atras' },
  ] },
]
export const RANURA = Object.fromEntries(CATEGORIAS.flatMap(c => c.ranuras).map(r => [r.id, r])) as Record<Ranura, DefRanura>
