import type { Tono } from '../config'
import { GATO, mini, sprite } from '../models/calcos'
import type { Crea, Tecla } from './tipos'

/* GATOBRA. Caen piezas de obra y las filas completas desaparecen. Cada tanto cae
   el gatito: se escurre hasta el hueco más hondo de su columna y lo tapa. */
const W = 10, H = 17, C4 = 4
const FORMAS: number[][][] = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]]]
const CARA_GATO = 8, CADA_GATO = 11
const giraM = (m: number[][]) => m[0].map((_, i) => m.map(f => f[i]).reverse())

export const creaGatobra: Crea = suena => {
  const foso: number[][] = Array.from({ length: H }, () => Array(W).fill(0))
  let bolsa: number[] = [], n = 0, filas = 0, pieza = { m: FORMAS[0], k: 1, x: 0, y: 0 }, sig = 1, cae = 0, apoyo = 0, toques = 0, borra: number[] = [], tBorra = 0, alegre = 0, cierre = -1
  const manos: Partial<Record<Tecla, number>> = {}
  const saca = () => { n++; if (n % CADA_GATO === 0) return CARA_GATO; if (!bolsa.length) { bolsa = [1, 2, 3, 4, 5, 6, 7]; for (let i = 6; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]] } } return bolsa.pop()! }
  const forma = (k: number) => k === CARA_GATO ? [[1]] : FORMAS[k - 1]
  const choca = (m: number[][], px: number, py: number) => m.some((f, j) => f.some((v, i) => v && (px + i < 0 || px + i >= W || py + j >= H || (py + j >= 0 && foso[py + j][px + i]))))
  const nueva = () => { const k = sig; sig = saca(); const m = forma(k); pieza = { m, k, x: Math.floor((W - m[0].length) / 2), y: k === CARA_GATO ? 0 : -m.length + 1 }; cae = apoyo = toques = 0; if (choca(m, pieza.x, Math.max(0, pieza.y))) { g.fin = true; cierre = 0; suena('fin') } }
  const ritmo = () => Math.max(0.06, 0.78 * 0.85 ** (g.nivel - 1))
  const mueve = (dx: number) => { if (!choca(pieza.m, pieza.x + dx, pieza.y)) { pieza.x += dx; if (toques++ < 10) apoyo = 0; suena('mueve'); return true } return false }
  const rota = (d: number) => {
    if (pieza.k === CARA_GATO || pieza.k === 2) return; let m = giraM(pieza.m); if (d < 0) m = giraM(giraM(m))
    const cx = Math.round((pieza.m[0].length - m[0].length) / 2), cy = Math.round((pieza.m.length - m.length) / 2)
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, -1], [2, 0], [-2, 0], [1, -1], [-1, -1]]) if (!choca(m, pieza.x + cx + a, pieza.y + cy + b)) { pieza.m = m; pieza.x += cx + a; pieza.y += cy + b; if (toques++ < 10) apoyo = 0; suena('gira'); return }
  }
  const fija = () => {
    if (pieza.k === CARA_GATO) { // el gatito baja por dentro hasta el hueco más hondo
      let y = pieza.y; for (let j = H - 1; j > pieza.y; j--) if (!foso[j][pieza.x]) { y = j; break }
      if (foso.slice(0, y).some(f => f[pieza.x])) { g.puntos += 50 * g.nivel; alegre = 1 } foso[y][pieza.x] = CARA_GATO; suena('gato')
    } else { let fuera = false; pieza.m.forEach((f, j) => f.forEach((v, i) => { if (!v) return; if (pieza.y + j < 0) fuera = true; else foso[pieza.y + j][pieza.x + i] = pieza.k })); suena('fija'); if (fuera) { g.fin = true; cierre = 0; suena('fin'); return } }
    borra = foso.flatMap((f, j) => f.every(Boolean) ? [j] : [])
    if (borra.length) { tBorra = 0.34; suena('linea'); alegre = 1 + borra.length * 0.4; g.puntos += [0, 100, 300, 500, 800][borra.length] * g.nivel; filas += borra.length } else nueva()
  }
  const suelta = () => { let k = 0; while (!choca(pieza.m, pieza.x, pieza.y + 1)) { pieza.y++; k++ } g.puntos += k; suena('cae'); fija() }
  const g = {
    puntos: 0, nivel: 1, fin: false,
    pulsa(t: Tecla) { if (g.fin || borra.length) { manos[t] = 0; return } manos[t] = 0; if (t === 'izq') mueve(-1); if (t === 'der') mueve(1); if (t === 'a' || t === 'arr') rota(1); if (t === 'b') suelta() },
    suelta(t: Tecla) { delete manos[t] },
    avanza(dt: number) {
      alegre = Math.max(0, alegre - dt)
      if (g.fin) { cierre = Math.min(H, cierre + dt * 22); return }
      if (borra.length) { tBorra -= dt; if (tBorra <= 0) { for (const j of borra) { foso.splice(j, 1); foso.unshift(Array(W).fill(0)) } borra = []; const v = 1 + Math.floor(filas / 8); if (v > g.nivel) { g.nivel = v; suena('nivel') } nueva() } return }
      for (const [k, d] of [['izq', -1], ['der', 1]] as const) if (manos[k] !== undefined) { manos[k]! += dt; while (manos[k]! > 0.2) { manos[k]! -= 0.055; if (!mueve(d)) { manos[k] = 0.15; break } } }
      const rapido = manos.aba !== undefined, r = rapido ? Math.min(0.045, ritmo()) : ritmo(); cae += dt
      while (cae >= r) { cae -= r; if (choca(pieza.m, pieza.x, pieza.y + 1)) { cae = 0; break } pieza.y++; apoyo = 0; if (rapido) g.puntos++ }
      if (choca(pieza.m, pieza.x, pieza.y + 1)) { apoyo += dt * (rapido ? 4 : 1); if (apoyo > 0.42) fija() }
    },
    pinta(x: CanvasRenderingContext2D, C: Tono, t: number, i: 'es' | 'en') {
      const r = (c: string, a: number, b: number, w: number, h: number) => { x.fillStyle = c; x.fillRect(a, b, w, h) }
      const celda = (k: number, a: number, b: number) => {
        if (k === CARA_GATO) { sprite(x, ['k..k', 'kkkk', 'klkl', 'kkkk'], a, b, { k: C[3], l: C[0] }); return }
        r(C[3], a, b, 4, 4)
        if (k === 1) { r(C[1], a, b, 3, 3); r(C[0], a, b, 3, 1) } else if (k === 2) { r(C[2], a, b, 3, 3); r(C[0], a + 1, b + 1, 1, 1) } else if (k === 3) r(C[1], a, b, 3, 3)
        else if (k === 4) { r(C[0], a, b, 3, 3); r(C[2], a + 1, b + 1, 2, 2) } else if (k === 5) { r(C[2], a, b, 3, 3); r(C[1], a, b, 2, 2) } else if (k === 6) { r(C[0], a, b, 3, 3); r(C[1], a + 1, b, 1, 3) } else { r(C[1], a, b, 3, 3); r(C[3], a + 1, b + 1, 1, 1) }
      }
      r(C[0], 0, 0, 80, 72); r(C[2], 0, 0, 2, 72); r(C[2], 42, 0, 2, 72); for (let j = 1; j < 72; j += 6) { r(C[3], 0, j, 2, 1); r(C[3], 42, j, 2, 1) }
      r(C[2], 0, 68, 44, 4); for (let a = 0; a < 44; a += 4) r(C[a % 8 ? 1 : 3], a, 69, 2, 2)
      for (let j = 0; j < H; j++) for (let a = 0; a < W; a++) if ((a + j) % 2) r(C[1], 3 + a * C4, 1 + j * C4, 1, 1)
      foso.forEach((f, j) => { const va = borra.includes(j) && Math.floor(tBorra * 14) % 2 === 0; f.forEach((v, a) => { if (v) { if (va) r(C[0], 2 + a * C4, j * C4, 4, 4); else celda(v, 2 + a * C4, j * C4) } }) })
      if (!g.fin && !borra.length) {
        let s = pieza.y; while (!choca(pieza.m, pieza.x, s + 1)) s++
        pieza.m.forEach((f, j) => f.forEach((v, a) => { if (!v) return; const px = 2 + (pieza.x + a) * C4; if (s + j >= 0 && s > pieza.y) { r(C[2], px + 1, (s + j) * C4 + 1, 1, 1); r(C[2], px + 2, (s + j) * C4 + 2, 1, 1) } if (pieza.y + j >= 0) celda(pieza.k, px, (pieza.y + j) * C4) }))
      }
      if (g.fin) for (let j = 0; j < cierre; j++) for (let a = 0; a < W; a++) celda(6, 2 + a * C4, (H - 1 - j) * C4)
      const T = i === 'es' ? ['PUNTOS', 'NIVEL', 'SIGUE'] : ['SCORE', 'LEVEL', 'NEXT']
      mini(x, T[0], 47, 2, C[2]); mini(x, String(g.puntos), 47, 9, C[3]); mini(x, T[1], 47, 18, C[2]); mini(x, String(g.nivel), 71, 18, C[3]); mini(x, T[2], 47, 28, C[2])
      r(C[3], 47, 35, 22, 14); r(C[0], 48, 36, 20, 12); const m = forma(sig), ax = 58 - m[0].length * 2, ay = 42 - m.length * 2; m.forEach((f, j) => f.forEach((v, a) => { if (v) celda(sig, ax + a * 4, ay + j * 4) }))
      const y = alegre > 0 ? Math.round(Math.abs(Math.sin(alegre * 9)) * 6) : 0; r(C[2], 47, 68, 32, 1); sprite(x, y ? GATO.s : Math.floor(t * 2) % 2 ? GATO.a : GATO.b, 58, 56 - y, { k: C[3], l: C[0], m: C[1] })
    },
  }
  sig = saca(); nueva(); return g
}
