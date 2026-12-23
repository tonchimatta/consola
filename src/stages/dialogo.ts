import { estado } from '../store'
import { tuerca } from '../scene/Extras'

let n = 0, sigue: ((i: number) => void) | null = null, turno = 0, reloj: ReturnType<typeof setTimeout> | undefined
/** Muestra un cuadro y espera a que la persona siga o elija. */
export function di(texto: string, opciones?: string[], carta = false): Promise<number> {
  clearTimeout(reloj); return new Promise(r => { sigue = r; tuerca.habla = !carta; estado().set({ dialogo: { texto, opciones, espera: true, n: ++n, carta } }) })
}
/** Deja un texto en pantalla sin detener el juego. Con `dura`, se va solo. */
export function dice(texto: string, dura = 0) {
  clearTimeout(reloj); sigue = null; tuerca.habla = true; const k = ++n; estado().set({ dialogo: { texto, espera: false, n: k } })
  if (dura) reloj = setTimeout(() => { if (estado().dialogo?.n === k) calla() }, dura * 1000 + texto.length * 45)
}
export function calla() { clearTimeout(reloj); sigue = null; tuerca.habla = false; estado().set({ dialogo: null }) }
export function responde(i = 0) { const r = sigue; sigue = null; if (r) r(i) }
/** Cada etapa toma un turno; si otra empieza, la anterior deja de avanzar. */
export const nuevoTurno = () => ++turno
export const vigente = (t: number) => t === turno
export const espera = (s: number) => new Promise<void>(r => setTimeout(r, s * 1000))
