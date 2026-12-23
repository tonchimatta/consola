import type { Tono } from '../config'
import { letras } from '../models/calcos'
import { TACTIL } from '../store'

/* Dibujo de los juegos: la pantalla de siempre, 160 x 144 pixeles en 20 x 18 mosaicos de 8 x 8,
   con cuatro tonos. En los mosaicos, 0 es el tono más claro, 3 el más oscuro y el punto deja ver el fondo. */
export const ANCHO = 160, ALTO = 144
type X = CanvasRenderingContext2D
export const caja = (x: X, c: string, a: number, b: number, w: number, h: number) => { x.fillStyle = c; x.fillRect(a, b, w, h) }

const hechos = new Map<string, HTMLCanvasElement>()
function guarda(k: string, w: number, h: number, f: (x: X) => void) {
  let c = hechos.get(k); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); if (hechos.size > 900) hechos.clear(); hechos.set(k, c) } return c
}
const claves = new WeakMap<string[], number>(); let sigue = 0
const clave = (f: string[]) => { let n = claves.get(f); if (n === undefined) claves.set(f, n = sigue++); return n + '|' }
/** Un mosaico o dibujo escrito como filas de números. `giro` lo da vuelta en cuartos hacia la derecha. */
export function mosaico(x: X, filas: string[], a: number, b: number, C: Tono, giro = 0) {
  const w = filas[0].length, h = filas.length
  x.drawImage(guarda(clave(filas) + C[0] + C[3] + giro, w, h, k => filas.forEach((f, j) => [...f].forEach((c, i) => {
    if (c === '.') return; k.fillStyle = C[+c]; const [p, q] = giro === 1 ? [w - 1 - j, i] : giro === 2 ? [w - 1 - i, h - 1 - j] : giro === 3 ? [j, h - 1 - i] : [i, j]; k.fillRect(p, q, 1, 1)
  }))), a, b)
}
/** Letra de 8 x 8. La tilde va en las filas de arriba, para que la mayúscula no se achique. */
export function texto(x: X, s: string, a: number, b: number, c: string) {
  ;[...s].forEach((l, i) => { if (l !== ' ') x.drawImage(guarda('letra' + l + c, 8, 11, k => { const tilde = /[ÁÉÍÓÚ]/.test(l); letras(k, tilde ? l.normalize('NFD')[0] : l, 0, 3, c); if (tilde) { caja(k, c, 4, 0, 2, 1); caja(k, c, 3, 1, 2, 1) } }), a + i * 8, b - 3) })
}
export const centrado = (x: X, s: string, a: number, b: number, c: string) => texto(x, s, Math.round(a - s.length * 4), b, c)
export const alFinal = (x: X, s: string, a: number, b: number, c: string) => texto(x, s, a - s.length * 8, b, c)
/** Recuadro claro de esquinas redondas y borde doble. */
export function recuadro(x: X, C: Tono, a: number, b: number, w: number, h: number) {
  caja(x, C[3], a + 2, b, w - 4, h); caja(x, C[3], a, b + 2, w, h - 4); caja(x, C[3], a + 1, b + 1, w - 2, h - 2)
  caja(x, C[0], a + 2, b + 1, w - 4, h - 2); caja(x, C[0], a + 1, b + 2, w - 2, h - 4)
  caja(x, C[2], a + 3, b + 2, w - 6, 1); caja(x, C[2], a + 3, b + h - 3, w - 6, 1); caja(x, C[2], a + 2, b + 3, 1, h - 6); caja(x, C[2], a + w - 3, b + 3, 1, h - 6)
}
/** El botón que parte y pausa: en el teclado es Enter; en la consola, Start. */
export const BOTON = TACTIL ? 'START' : 'ENTER'
export const cifras = (n: number, l = 6) => String(Math.min(n, 10 ** l - 1)).padStart(l, '0')
