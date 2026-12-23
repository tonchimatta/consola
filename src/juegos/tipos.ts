import type { Idioma, Tono } from '../config'

export type Tecla = 'izq' | 'der' | 'arr' | 'aba' | 'a' | 'b' | 'start' | 'select'
export type Evento = 'mueve' | 'gira' | 'cae' | 'fija' | 'linea' | 'gato' | 'nivel' | 'come' | 'bono' | 'fin'
export interface Partida {
  puntos: number; nivel: number; fin: boolean
  pulsa(t: Tecla): void
  suelta(t: Tecla): void
  avanza(dt: number): void
  /** Dibuja en 80 x 72 con cuatro tonos, del más claro al más oscuro. */
  pinta(x: CanvasRenderingContext2D, C: Tono, t: number, i: Idioma): void
}
export type Crea = (suena: (e: Evento) => void) => Partida
