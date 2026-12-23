import type { Tono } from '../config'
import { mini, sprite } from '../models/calcos'
import type { Crea, Tecla } from './tipos'

/* CABLEBRA. Un cable con enchufe que crece cada vez que se come una pila.
   Cada cinco pilas aparece una luz: vale más mientras antes la alcance. */
const W = 19, H = 15, X0 = 2, Y0 = 10
type P = { x: number; y: number }
const DIR: Partial<Record<Tecla, P>> = { izq: { x: -1, y: 0 }, der: { x: 1, y: 0 }, arr: { x: 0, y: -1 }, aba: { x: 0, y: 1 } }
const PILA = ['.kk.', 'klmk', 'klmk', 'kkkk']

export const creaCablebra: Crea = suena => {
  let cuerpo: P[] = [6, 5, 4, 3].map(x => ({ x, y: 7 })), dir: P = { x: 1, y: 0 }, cola: P[] = [], acum = 0, crece = 0, comidas = 0, bultos: number[] = [], pila: P = { x: 13, y: 7 }, luz: { p: P; t: number } | null = null, muere = 0, espera = 0.7
  const ocupado = (p: P) => cuerpo.some(c => c.x === p.x && c.y === p.y)
  const libre = (): P => { for (let i = 0; i < 400; i++) { const p = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) }; if (!ocupado(p) && !(p.x === pila.x && p.y === pila.y) && !(luz && p.x === luz.p.x && p.y === luz.p.y)) return p } return { x: 0, y: 0 } }
  const ritmo = () => Math.max(0.065, 0.185 - (g.nivel - 1) * 0.011)
  const g = {
    puntos: 0, nivel: 1, fin: false,
    pulsa(t: Tecla) { const d = DIR[t]; if (!d || g.fin) return; const u = cola[cola.length - 1] ?? dir; if (cola.length < 2 && (d.x !== -u.x || d.y !== -u.y) && (d.x !== u.x || d.y !== u.y)) { cola.push(d); suena('mueve') } },
    suelta() { /* cada toque es una vuelta */ },
    avanza(dt: number) {
      if (g.fin) { muere += dt; return }
      if (espera > 0) { espera -= dt; return }
      if (luz) { luz.t -= dt; if (luz.t <= 0) luz = null }
      acum += dt; if (acum < ritmo()) return; acum = 0
      dir = cola.shift() ?? dir; const c = { x: cuerpo[0].x + dir.x, y: cuerpo[0].y + dir.y }
      if (c.x < 0 || c.y < 0 || c.x >= W || c.y >= H || cuerpo.slice(0, crece ? undefined : -1).some(b => b.x === c.x && b.y === c.y)) { g.fin = true; suena('fin'); return }
      cuerpo.unshift(c); if (crece) crece--; else cuerpo.pop(); bultos = bultos.map(b => b + 1).filter(b => b < cuerpo.length)
      if (c.x === pila.x && c.y === pila.y) {
        g.puntos += 10 * g.nivel; crece += 2; comidas++; bultos.push(0); suena('come'); pila = libre()
        if (comidas % 5 === 0) { g.nivel++; suena('nivel'); luz = { p: libre(), t: 6 } }
      }
      if (luz && c.x === luz.p.x && c.y === luz.p.y) { g.puntos += Math.ceil(luz.t) * 15 * g.nivel; luz = null; bultos.push(0); suena('bono') }
    },
    pinta(x: CanvasRenderingContext2D, C: Tono, t: number, i: 'es' | 'en') {
      const r = (c: string, a: number, b: number, w: number, h: number) => { x.fillStyle = c; x.fillRect(a, b, w, h) }
      r(C[0], 0, 0, 80, 72); r(C[3], 0, 0, 80, 8); mini(x, String(g.puntos), 3, 2, C[0]); const nv = (i === 'es' ? 'NIVEL ' : 'LEVEL ') + g.nivel; mini(x, nv, 78 - nv.length * 4, 2, C[1])
      r(C[3], 0, 8, 80, 64); r(C[0], X0, Y0, W * 4, H * 4); for (let j = 0; j < H; j++) for (let a = 0; a < W; a++) if (a % 3 === 1 && j % 3 === 1) r(C[1], X0 + a * 4 + 1, Y0 + j * 4 + 1, 1, 1)
      const en = (p: P) => [X0 + p.x * 4, Y0 + p.y * 4] as const, [px, py] = en(pila); sprite(x, PILA, px, py - (Math.floor(t * 3) % 2), { k: C[3], l: C[0], m: C[2] })
      if (luz && (luz.t > 2 || Math.floor(t * 8) % 2)) { const [a, b] = en(luz.p); sprite(x, ['.kk.', 'kllk', 'kllk', '.kk.'], a, b, { k: C[3], l: C[Math.floor(t * 6) % 2 ? 0 : 1] }); if (Math.floor(t * 6) % 2) { r(C[2], a - 1, b - 1, 1, 1); r(C[2], a + 4, b - 1, 1, 1); r(C[2], a - 1, b + 4, 1, 1); r(C[2], a + 4, b + 4, 1, 1) } r(C[1], 34, 3, Math.ceil(luz.t * 2), 2) }
      if (g.fin && Math.floor(muere * 8) % 2 && muere < 1.2) return
      // cable: contorno, relleno y brillo, unidos de casilla en casilla
      const une = (a: P, b: P, m: number, c: string) => { const [x1, y1] = en(a), [x2, y2] = en(b); r(c, Math.min(x1, x2) + m, Math.min(y1, y2) + m, Math.abs(x1 - x2) + 4 - m * 2, Math.abs(y1 - y2) + 4 - m * 2) }
      cuerpo.forEach((b, k) => { if (k) une(b, cuerpo[k - 1], 0.5, C[3]) }); x.imageSmoothingEnabled = false
      cuerpo.forEach((b, k) => { if (k) une(b, cuerpo[k - 1], 1, k % 6 < 3 ? C[1] : C[2]) })
      bultos.forEach(k => { const b = cuerpo[k]; if (b) { const [a, c] = en(b); r(C[3], a - 1, c - 1, 6, 6); r(C[1], a, c, 4, 4) } })
      const [hx, hy] = en(cuerpo[0]); r(C[3], hx - 1, hy - 1, 6, 6); r(C[0], hx, hy, 4, 4); const d = dir
      if (d.x) { const fx = d.x > 0 ? hx + 5 : hx - 3; r(C[2], fx, hy, 2, 1); r(C[2], fx, hy + 3, 2, 1); r(C[3], hx + (d.x > 0 ? 2 : 1), hy, 1, 1); r(C[3], hx + (d.x > 0 ? 2 : 1), hy + 3, 1, 1) }
      else { const fy = d.y > 0 ? hy + 5 : hy - 3; r(C[2], hx, fy, 1, 2); r(C[2], hx + 3, fy, 1, 2); r(C[3], hx, hy + (d.y > 0 ? 2 : 1), 1, 1); r(C[3], hx + 3, hy + (d.y > 0 ? 2 : 1), 1, 1) }
    },
  }
  return g
}
