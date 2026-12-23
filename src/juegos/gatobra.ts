import type { Idioma, Tono } from '../config'
import { alFinal, ALTO, ANCHO, BOTON, caja, centrado, mosaico, recuadro, texto } from './dibujo'
import type { Crea, Tecla } from './tipos'

/* GATOBRA. El juego de los bloques que caen, como en las portátiles de 1989: foso de 10 x 18,
   siete piezas que giran sobre su centro sin acomodarse solas, y la misma velocidad y puntaje por nivel. */
const W = 10, H = 18, CPS = 59.73
/** Cuadros que tarda en bajar una fila, del nivel 0 al 20. */
const CAIDA = [53, 49, 45, 41, 37, 33, 28, 22, 17, 11, 10, 9, 8, 7, 6, 6, 5, 5, 4, 4, 3]
const PUNTOS = [0, 40, 100, 300, 1200]
type Celda = [x: number, y: number]
export type Tipo = 'I' | 'O' | 'T' | 'J' | 'L' | 'S' | 'Z'
/** Cada pieza en todas sus posiciones, girando hacia la derecha. */
const PIEZAS: Record<Tipo, Celda[][]> = {
  I: [[[0, 1], [1, 1], [2, 1], [3, 1]], [[1, 0], [1, 1], [1, 2], [1, 3]]],
  O: [[[1, 1], [2, 1], [1, 2], [2, 2]]],
  T: [[[0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [1, 1], [1, 2], [0, 1]], [[0, 1], [1, 1], [2, 1], [1, 0]], [[1, 0], [1, 1], [1, 2], [2, 1]]],
  J: [[[0, 1], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [1, 2], [0, 2]], [[0, 1], [1, 1], [2, 1], [0, 0]], [[1, 0], [1, 1], [1, 2], [2, 0]]],
  L: [[[0, 1], [1, 1], [2, 1], [0, 2]], [[1, 0], [1, 1], [1, 2], [0, 0]], [[0, 1], [1, 1], [2, 1], [2, 0]], [[1, 0], [1, 1], [1, 2], [2, 2]]],
  S: [[[1, 1], [2, 1], [0, 2], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]]],
  Z: [[[0, 1], [1, 1], [1, 2], [2, 2]], [[1, 0], [1, 1], [0, 1], [0, 2]]],
}
const TIPOS = Object.keys(PIEZAS) as Tipo[]
/** Cada pieza se reconoce por el dibujo de sus bloques. La larga se dibuja de corrido. */
const B: Record<string, string[]> = {
  O: ['33333333', '30000003', '30333303', '30300303', '30300303', '30333303', '30000003', '33333333'],
  T: ['33333333', '31111113', '31333313', '31300313', '31300313', '31333313', '31111113', '33333333'],
  J: ['33333333', '30000003', '30111103', '30111103', '30111103', '30111103', '30000003', '33333333'],
  L: ['33333333', '32222223', '32002223', '32022223', '32222223', '32222223', '32222223', '33333333'],
  S: ['33333333', '31111113', '31000013', '31000013', '31000013', '31000013', '31111113', '33333333'],
  Z: ['33333333', '32222223', '32000023', '32033023', '32033023', '32000023', '32222223', '33333333'],
  '<': ['33333333', '31211121', '31112112', '32111211', '31121111', '31211121', '31112112', '33333333'],
  '=': ['33333333', '11211121', '12112112', '11111211', '21121111', '11211121', '12112112', '33333333'],
  '>': ['33333333', '11211123', '12112113', '11111213', '21121113', '11211123', '12112113', '33333333'],
  '^': ['33333333', '31211123', '31112113', '32111213', '31121113', '31211123', '31112113', '32111213'],
  '|': ['31121113', '31211123', '31112113', '32111213', '31121113', '31211123', '31112113', '32111213'],
  v: ['31121113', '31211123', '31112113', '32111213', '31121113', '31211123', '31112113', '33333333'],
}
const LADRILLO = ['33333333', '30000113', '30111123', '30111123', '31111223', '31122223', '33333333', '22222222']
const bloque = (t: Tipo, g: number, i: number) => t !== 'I' ? t : g ? '^||v'[i] : '<==>'[i]
const FX = 16, PX = 105
/** Una pieza suelta, para la portada. `a` y `b` en pixeles. */
export const piezaSuelta = (x: CanvasRenderingContext2D, C: Tono, t: Tipo, g: number, a: number, b: number) => PIEZAS[t][g].forEach(([i, j], k) => mosaico(x, B[bloque(t, g, k)], a + i * 8, b + j * 8, C))

export const creaGatobra: Crea = (suena, inicial) => {
  const foso: (string | null)[][] = Array.from({ length: H }, () => Array(W).fill(null))
  const azar = () => TIPOS[Math.floor(Math.random() * 7)]
  let t: Tipo = azar(), giro = 0, px = 3, py = -1, sig: Tipo = azar(), cae = 0, filas = 0, corridas = 0, bajando = false, muestra = true, borra: number[] = [], tBorra = 0, cierre = 0
  const manos: Partial<Record<Tecla, number>> = {}
  const choca = (g: number, x: number, y: number) => PIEZAS[t][g].some(([a, b]) => { const i = x + a, j = y + b; return i < 0 || i >= W || j >= H || (j >= 0 && !!foso[j][i]) })
  const nueva = () => {
    t = sig; for (let k = 0; k < 3; k++) { sig = azar(); if (sig !== t) break } // que se repita poco, sin prohibirlo
    giro = 0; px = 3; py = -1; cae = corridas = 0; bajando = false; if (choca(0, px, py)) { g.fin = true; suena('fin') }
  }
  const mueve = (d: number) => { if (choca(giro, px + d, py)) return false; px += d; suena('mueve'); return true }
  const rota = (d: number) => { const l = PIEZAS[t].length, n = (giro + d + l) % l; if (n !== giro && !choca(n, px, py)) { giro = n; suena('gira') } }
  const fija = () => {
    let fuera = false; PIEZAS[t][giro].forEach(([a, b], i) => { if (py + b < 0) fuera = true; else foso[py + b][px + a] = bloque(t, giro, i) })
    g.puntos += corridas; suena('fija'); if (fuera) { g.fin = true; suena('fin'); return }
    borra = foso.flatMap((f, j) => f.every(Boolean) ? [j] : []); if (!borra.length) { nueva(); return }
    tBorra = 0; g.puntos += PUNTOS[borra.length] * (g.nivel + 1); filas += borra.length; suena(borra.length === 4 ? 'cuatro' : 'linea')
  }
  const g = {
    puntos: 0, nivel: inicial, fin: false,
    pulsa(k: Tecla) {
      manos[k] = 0; if (g.fin || borra.length) return
      if (k === 'izq') mueve(-1); if (k === 'der') mueve(1); if (k === 'a' || k === 'arr') rota(1); if (k === 'b') rota(-1); if (k === 'aba') { bajando = true; cae = 9 } if (k === 'select') muestra = !muestra
    },
    suelta(k: Tecla) { delete manos[k]; if (k === 'aba') { bajando = false; corridas = 0 } },
    avanza(dt: number) {
      if (g.fin) { cierre += dt; return }
      if (borra.length) { // las filas parpadean y después cae lo de arriba
        tBorra += dt; if (tBorra < 1.05) return
        for (const j of borra) { foso.splice(j, 1); foso.unshift(Array(W).fill(null)) } borra = []; const n = Math.max(g.nivel, Math.floor(filas / 10)); if (n > g.nivel) { g.nivel = n; suena('nivel') } nueva(); return
      }
      for (const [k, d] of [['izq', -1], ['der', 1]] as const) if (manos[k] !== undefined) { manos[k]! += dt * CPS; while (manos[k]! > 16) { manos[k]! -= 6; if (!mueve(d)) { manos[k] = 10; break } } }
      const paso = bajando ? 3 : CAIDA[Math.min(20, g.nivel)]; cae += dt * CPS
      while (cae >= paso && !g.fin && !borra.length) { cae -= paso; if (choca(giro, px, py + 1)) { fija(); break } py++; if (bajando) corridas++ }
    },
    pinta(x: CanvasRenderingContext2D, C: Tono, i: Idioma, pausa: boolean) {
      const es = i === 'es', celda = (k: string, a: number, b: number) => mosaico(x, B[k], FX + a * 8, b * 8, C)
      caja(x, C[2], 0, 0, ANCHO, ALTO); for (let b = 0; b < ALTO; b += 4) for (let a = (b / 4) % 2 ? 105 : 109; a < ANCHO; a += 8) caja(x, C[3], a, b, 2, 2); caja(x, C[3], 0, 0, 7, ALTO)
      caja(x, C[0], FX, 0, W * 8, ALTO); for (let b = 0; b < H; b++) { mosaico(x, LADRILLO, 8, b * 8, C); mosaico(x, LADRILLO, 96, b * 8, C) }
      // costado: puntos, nivel, filas y la pieza que viene
      const dato = (n: string, v: number, b: number) => { recuadro(x, C, PX, b, 54, 28); texto(x, n, PX + 3, b + 6, C[3]); alFinal(x, String(v), PX + 50, b + 16, C[3]) }
      dato(es ? 'PUNTOS' : 'SCORE', Math.min(g.puntos, 999999), 2); dato(es ? 'NIVEL' : 'LEVEL', g.nivel, 33); dato(es ? 'FILAS' : 'LINES', filas, 64)
      recuadro(x, C, 110, 97, 44, 44); if (muestra && !pausa && !g.fin) PIEZAS[sig][0].forEach(([a, b], k) => mosaico(x, B[bloque(sig, 0, k)], 116 + a * 8 + (sig === 'I' || sig === 'O' ? 0 : 4), 103 + b * 8 + (sig === 'I' ? 4 : 0), C))
      const cx = FX + W * 4
      if (pausa) { [es ? 'PAUSA' : 'PAUSED', '', BOTON, es ? 'PARA' : 'TO', es ? 'SEGUIR' : 'CONTINUE'].forEach((s, k) => centrado(x, s, cx, 36 + k * 14, C[3])); return }
      const tapadas = g.fin ? Math.min(H, Math.floor((cierre - 0.5) * 26)) : 0
      foso.forEach((f, b) => { const va = borra.includes(b), luz = Math.floor(tBorra / 0.15); f.forEach((k, a) => { if (!k) return; if (va && luz % 2 === 0) caja(x, C[1], FX + a * 8, b * 8, 8, 8); else if (!va || luz < 6) celda(k, a, b) }) })
      if (!borra.length) PIEZAS[t][giro].forEach(([a, b], k) => { if (py + b >= 0) celda(bloque(t, giro, k), px + a, py + b) })
      if (tapadas <= 0) return
      const claras = Math.min(H, Math.floor((cierre - 1.35) * 26)); for (let b = 0; b < tapadas; b++) for (let a = 0; a < W; a++) celda('L', a, H - 1 - b)
      if (claras > 0) caja(x, C[0], FX, ALTO - claras * 8, W * 8, claras * 8)
      if (claras >= H) { recuadro(x, C, FX + 8, 20, 64, 36); centrado(x, es ? 'FIN DEL' : 'GAME', cx, 28, C[3]); centrado(x, es ? 'JUEGO' : 'OVER', cx, 41, C[3]); if (Math.floor(cierre * 2) % 2) [BOTON, es ? 'PARA' : 'TO', es ? 'JUGAR' : 'PLAY', es ? 'OTRA VEZ' : 'AGAIN'].forEach((s, k) => centrado(x, s, cx, 76 + k * 13, C[3])) }
    },
  }
  nueva(); return g
}
