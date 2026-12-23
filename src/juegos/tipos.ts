import type { Idioma, Tono } from '../config'

export type Tecla = 'izq' | 'der' | 'arr' | 'aba' | 'a' | 'b' | 'start' | 'select'
export type Evento = 'mueve' | 'gira' | 'fija' | 'linea' | 'cuatro' | 'nivel' | 'come' | 'fin'
export interface Partida {
  puntos: number; nivel: number; fin: boolean
  pulsa(t: Tecla): void
  suelta(t: Tecla): void
  avanza(dt: number): void
  /** Dibuja en 160 x 144 con cuatro tonos, del más claro al más oscuro. */
  pinta(x: CanvasRenderingContext2D, C: Tono, i: Idioma, pausa: boolean): void
}
export type Crea = (suena: (e: Evento) => void, nivel: number) => Partida
/** Niveles en que se puede partir. */
export const NIVELES = { gatobra: [0, 9], cablebra: [1, 9] } as const
