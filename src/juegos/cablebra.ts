import type { Idioma, Tono } from '../config'
import { alFinal, ALTO, ANCHO, BOTON, caja, centrado, mosaico, recuadro, texto } from './dibujo'
import type { Crea, Tecla } from './tipos'

/* CABLEBRA. La culebra de siempre: avanza sola, crece un cuadro con cada manzana
   y pierde si choca con el borde o consigo misma. Campo de 19 x 15 cuadros de 8 pixeles. */
const W = 19, H = 15, X0 = 4, Y0 = 20
type P = { x: number; y: number }
const DIR: Partial<Record<Tecla, P>> = { izq: { x: -1, y: 0 }, der: { x: 1, y: 0 }, arr: { x: 0, y: -1 }, aba: { x: 0, y: 1 } }
const MANZANA = ['....33..', '...3....', '.333333.', '31122223', '31222223', '32222223', '.322223.', '..3333..']
const CABEZA = ['.33333..', '3222223.', '32200323', '32222223', '32222223', '32200323', '3222223.', '.33333..']
const MUERTA = ['.33333..', '3222223.', '32030323', '32203223', '32203223', '32030323', '3222223.', '.33333..']

/** La culebra de cabeza a cola, en pixeles: contorno y relleno unidos de cuadro en cuadro; la cola se afina. */
export function culebra(x: CanvasRenderingContext2D, C: Tono, l: (readonly [number, number])[], dir: P, bultos: number[] = [], muerta = false, lengua = false) {
  const n = l.length, une = (k: number, m: number, c: string) => { const [a, b] = l[k], [d, e] = l[k - 1], f = k === n - 1 ? 1 : 0; caja(x, c, Math.min(a, d) + m + (a < d ? f : 0), Math.min(b, e) + m + (b < e ? f : 0), Math.abs(a - d) + 8 - m * 2 - (a !== d ? f : 0), Math.abs(b - e) + 8 - m * 2 - (b !== e ? f : 0)) }
  for (let k = n - 1; k > 0; k--) une(k, 1, C[3]); for (const k of bultos) if (k) caja(x, C[3], l[k][0], l[k][1], 8, 8)
  for (let k = n - 1; k > 0; k--) une(k, 2, C[2]); for (const k of bultos) if (k) caja(x, C[2], l[k][0] + 1, l[k][1] + 1, 6, 6)
  for (let k = 1; k < n; k++) caja(x, C[1], l[k][0] + 3, l[k][1] + 3, 2, 2)
  const [hx, hy] = l[0]; mosaico(x, muerta ? MUERTA : CABEZA, hx, hy, C, dir.x > 0 ? 0 : dir.y > 0 ? 1 : dir.x < 0 ? 2 : 3)
  if (lengua) caja(x, C[3], hx + (dir.x > 0 ? 8 : dir.x < 0 ? -3 : 3), hy + (dir.y > 0 ? 8 : dir.y < 0 ? -3 : 3), dir.x ? 3 : 1, dir.y ? 3 : 1)
}
export const manzanaSuelta = (x: CanvasRenderingContext2D, C: Tono, a: number, b: number) => mosaico(x, MANZANA, a, b, C)

export const creaCablebra: Crea = (suena, inicial) => {
  const cuerpo: P[] = [9, 8, 7, 6].map(x => ({ x, y: 7 })), cola: P[] = []; let dir: P = { x: 1, y: 0 }, acum = 0, crece = 0, comidas = 0, bultos: number[] = [], manzana: P = { x: 14, y: 7 }, listos = 1.1, muere = 0, late = 0
  const libre = (): P => { const l: P[] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!cuerpo.some(c => c.x === x && c.y === y)) l.push({ x, y }); return l[Math.floor(Math.random() * l.length)] ?? { x: -9, y: -9 } }
  const paso = () => 0.21 - (Math.min(9, g.nivel) - 1) * 0.0165
  const g = {
    puntos: 0, nivel: inicial, fin: false,
    pulsa(t: Tecla) { const d = DIR[t]; if (!d || g.fin) return; const u = cola[cola.length - 1] ?? dir; if (cola.length < 2 && d.x !== -u.x && d.y !== -u.y) { cola.push(d); suena('mueve') } },
    suelta() { /* cada toque es una vuelta */ },
    avanza(dt: number) {
      late += dt; if (g.fin) { muere += dt; return } if (listos > 0) { listos -= dt; return }
      acum += dt; if (acum < paso()) return; acum = Math.min(acum - paso(), paso() * 0.5)
      dir = cola.shift() ?? dir; const c = { x: cuerpo[0].x + dir.x, y: cuerpo[0].y + dir.y }
      if (c.x < 0 || c.y < 0 || c.x >= W || c.y >= H || cuerpo.slice(0, crece ? undefined : -1).some(b => b.x === c.x && b.y === c.y)) { g.fin = true; suena('fin'); return }
      cuerpo.unshift(c); if (crece) crece--; else cuerpo.pop(); bultos = bultos.map(b => b + 1).filter(b => b < cuerpo.length - 1)
      if (c.x !== manzana.x || c.y !== manzana.y) return
      g.puntos += 10 * g.nivel; crece++; comidas++; bultos.push(0); suena('come'); manzana = libre(); if (comidas % 5 === 0 && g.nivel < 9) { g.nivel++; suena('nivel') }
    },
    pinta(x: CanvasRenderingContext2D, C: Tono, i: Idioma, pausa: boolean) {
      const es = i === 'es', en = (p: P) => [X0 + p.x * 8, Y0 + p.y * 8] as const
      caja(x, C[0], 0, 0, ANCHO, ALTO); texto(x, es ? 'PUNTOS' : 'SCORE', 4, 5, C[2]); texto(x, String(g.puntos), es ? 60 : 52, 5, C[3]); const nv = es ? 'NIVEL' : 'LEVEL'; alFinal(x, nv, 140, 5, C[2]); alFinal(x, String(g.nivel), 156, 5, C[3])
      caja(x, C[3], 0, 16, ANCHO, 128); caja(x, C[1], 1, 17, ANCHO - 2, 126); caja(x, C[3], 3, 19, ANCHO - 6, 122); caja(x, C[0], X0, Y0, W * 8, H * 8)
      const [mx, my] = en(manzana); manzanaSuelta(x, C, mx, my - (Math.floor(late * 2.5) % 2))
      if (!g.fin || muere > 1.1 || Math.floor(muere * 9) % 2 === 0) {
        culebra(x, C, cuerpo.map(en), dir, bultos, g.fin, !g.fin && late % 1.6 < 0.24)
      }
      const aviso = (l: string[]) => { const w = Math.max(...l.map(s => s.length)) * 8 + 16, h = l.length * 13 + 9, y = Math.round(80 - h / 2); recuadro(x, C, 80 - w / 2, y, w, h); l.forEach((s, k) => centrado(x, s, 80, y + 8 + k * 13, C[3])) }
      if (pausa) aviso(es ? ['PAUSA', `${BOTON} PARA`, 'SEGUIR'] : ['PAUSED', `${BOTON} TO`, 'CONTINUE']); else if (listos > 0.15) aviso([es ? '¿LISTO?' : 'READY?'])
      if (g.fin && muere > 1.1) aviso([es ? 'FIN DEL JUEGO' : 'GAME OVER', `${es ? 'PUNTOS' : 'SCORE'} ${g.puntos}`, Math.floor(muere * 2) % 2 ? es ? `${BOTON}: OTRA VEZ` : `${BOTON}: AGAIN` : ' '])
    },
  }
  return g
}
