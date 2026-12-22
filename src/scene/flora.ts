import * as THREE from 'three'
import { MUNDO, type Tono } from '../config'
import { une, type Trozo } from '../models/geo'

/* Selva de componentes: plantas que también son electrónica. Hongos-joystick, flores-LED,
   lianas-cable, orugas-resistencia, escarabajos-chip y helechos-antena. Todo en una sola malla. */
export const SUELO_Y = -3.4
export const MESA_X = 20.5, MESA_Z = 15.2

export const TONOS_FLORA: Tono[] = [
  MUNDO.hoja, MUNDO.hojaMedia, MUNDO.hojaOscura, MUNDO.metal,
  ['#ff7ab8', '#d2418f', '#7f2366', '#7f2366'], ['#ffd45c', '#e59a2f', '#8f5a22', '#8f5a22'], ['#8fe3f2', '#3f9fc4', '#275c8d', '#275c8d'], ['#f4f7d0', '#c3d27c', '#7f9e46', '#5f8436'],
]
export type Parte = { g: THREE.BufferGeometry; pal: number }
type V = THREE.Vector3
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** Cinta plana que sigue una línea; `ancho` por punto. Se ve por ambos lados. */
export function cinta(p: V[], ancho: number[], lado: V, pliegue = 0): THREE.BufferGeometry {
  const t: number[] = []
  const pto = (i: number, s: number) => p[i].clone().addScaledVector(lado, s * ancho[i])
  const cen = (i: number) => p[i].clone().add(V(0, -pliegue * ancho[i], 0))
  const tri = (a: V, b: V, c: V) => t.push(...a.toArray(), ...b.toArray(), ...c.toArray())
  for (let i = 0; i < p.length - 1; i++) {
    if (pliegue) for (const s of [-1, 1]) {
      const a = pto(i, s), b = pto(i + 1, s), c = cen(i), d = cen(i + 1)
      if (s > 0) { tri(c, a, d); tri(a, b, d) } else { tri(a, c, d); tri(a, d, b) }
    } else { const a = pto(i, -1), b = pto(i, 1), c = pto(i + 1, -1), d = pto(i + 1, 1); tri(a, b, c); tri(b, d, c) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); g.computeVertexNormals(); return g
}
export function tubo(p: V[], r: number, lados = 5): THREE.BufferGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), Math.max(4, p.length * 4), r, lados)
}
const cilindro = (r0: number, r1: number, y0: number, y1: number, l = 10) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, l); g.translate(0, (y0 + y1) / 2, 0); return g }
const bola = (r: number, x = 0, y = 0, z = 0, sy = 1, l = 10, a = 7) => { const g = new THREE.SphereGeometry(r, l, a); g.scale(1, sy, 1); g.translate(x, y, z); g.computeVertexNormals(); return g }
const cubo = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g }

let sem = 4242
const r = () => { sem = (sem * 16807) % 2147483647; return (sem - 1) / 2147483646 }
const entre = (a: number, b: number) => a + r() * (b - a)

export function hierba(h: number, ang: number, pal = 0, x = 0, z = 0, w = 0.17): Parte {
  const d = V(Math.cos(ang), 0, Math.sin(ang)), c = entre(0.3, 0.75) * h, l = V(-0.7071, 0, 0.7071)
  const p = [0, 0.35, 0.7, 1].map(t => V(x + d.x * c * t * t, h * (t - 0.18 * t * t), z + d.z * c * t * t))
  return { g: cinta(p, [w, w * 1.05, w * 0.8, 0.02], l), pal }
}
export const mata = (n: number, h: number): Parte[] => Array.from({ length: n }, (_, i) => hierba(h * entre(0.6, 1.1), entre(0, 6.28), i % 3 === 2 ? 1 : 0, entre(-0.45, 0.45), entre(-0.45, 0.45)))
export function hojaGrande(l: number, w: number, ang: number, alza: number, pal = 0): Parte[] {
  const d = V(Math.cos(ang), 0, Math.sin(ang)), lado = V(-d.z, 0, d.x)
  const p = [0, 0.12, 0.3, 0.52, 0.74, 0.9, 1].map(t => V(d.x * l * t, alza * l * Math.sin(t * 2.1) * 0.62 + 0.1, d.z * l * t))
  return [{ g: cinta(p, [0.05, 0.12 * w, 0.75 * w, w, 0.72 * w, 0.34 * w, 0.02], lado, 0.42), pal }]
}
export const plantaHojas = (n: number, l: number, pal = 0): Parte[] => { const a = entre(0, 6.28); return Array.from({ length: n }, (_, i) => hojaGrande(l * entre(0.75, 1.1), l * 0.24, a + (i * 6.28) / n + entre(-0.25, 0.25), entre(0.7, 1.35), i % 2 ? pal : Math.min(pal + 1, 2))).flat() }
/** Helecho-antena: varilla con travesaños que se acortan hacia la punta. */
export function antena(h: number, pal = 1): Parte[] {
  const t: Parte[] = [{ g: cilindro(0.1, 0.07, 0, h, 5), pal: 2 }]
  for (let i = 0; i < 6; i++) { const y = h * (0.35 + i * 0.12), l = (1 - i / 7) * h * 0.34; const g = cubo(l * 2, 0.13, 0.13, 0, y, 0); g.rotateY(-0.785); t.push({ g, pal: i % 2 ? 0 : pal }) }
  t.push({ g: bola(0.2, 0, h + 0.1, 0), pal: 0 }); return t
}
/** Hongo-joystick. */
export const hongo = (e: number, pal = 4): Parte[] => [
  { g: cilindro(0.95 * e, 0.8 * e, 0, 0.34 * e, 10), pal: 2 }, { g: cilindro(0.62 * e, 0.44 * e, 0.3 * e, 0.62 * e, 10), pal: 1 }, { g: cilindro(0.48 * e, 0.3 * e, 0.6 * e, 0.88 * e, 10), pal: 2 },
  { g: cilindro(0.15 * e, 0.15 * e, 0.85 * e, 1.7 * e, 7), pal: 7 }, { g: bola(0.62 * e, 0, 2 * e, 0, 0.92, 12, 8), pal }]
/** Flor-LED: dos patas metálicas y una cúpula de color. */
export function flor(h: number, pal: number): Parte[] {
  return [{ g: cubo(0.1, h * 0.95, 0.1, -0.14, h * 0.47, 0.14), pal: 7 }, { g: cubo(0.1, h * 0.8, 0.1, 0.14, h * 0.55, -0.14), pal: 7 },
    { g: cilindro(0.42, 0.42, h, h + 0.14, 10), pal }, { g: cilindro(0.34, 0.34, h + 0.1, h + 0.5, 10), pal }, { g: bola(0.34, 0, h + 0.5, 0, 1, 10, 6), pal }, hierba(h * 0.5, 0.6, 0), hierba(h * 0.45, 3.4, 1)]
}
/** Oruga-resistencia. */
export function oruga(): Parte[] {
  const t: Parte[] = []; const R = 0.62
  for (let i = 0; i < 6; i++) t.push({ g: bola(i === 0 || i === 5 ? R * 1.18 : R, i * 0.78 - 2, R * 1.05 + (i % 2) * 0.1, 0, 0.98, 10, 8), pal: [3, 4, 3, 5, 3, 3][i] })
  for (const s of [-1, 1]) t.push({ g: tubo([V(s * 2.4, 0.7, 0), V(s * 3.1, 0.75, 0), V(s * 3.3, 0.35, 0), V(s * 3.35, 0, 0)], 0.09), pal: 7 }, { g: bola(0.13, 2.35, 1.05, s * 0.35), pal: 2 })
  return t
}
/** Escarabajo-chip: un integrado con patas y antenas. */
export function escarabajo(): Parte[] {
  const t: Parte[] = [{ g: cubo(2.8, 0.75, 1.9, 0, 0.85, 0), pal: 2 }, { g: cubo(0.12, 0.05, 1.9, -0.2, 1.24, 0), pal: 1 }, { g: cilindro(0.2, 0.2, 1.2, 1.27, 8), pal: 0 }]
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { t.push({ g: cubo(0.2, 0.12, 0.45, -1 + i * 0.66, 0.85, s * 1.12), pal: 7 }, { g: cubo(0.2, 0.75, 0.12, -1 + i * 0.66, 0.42, s * 1.32), pal: 7 }) }
  for (const s of [-1, 1]) t.push({ g: bola(0.2, 1.42, 1.05, s * 0.5), pal: 0 })
  return t
}
/** Tocón-condensador, con la cruz de alivio arriba. */
export const tocon = (e: number): Parte[] => [
  { g: cilindro(2.5 * e, 2.5 * e, 0, 2.3 * e, 20), pal: 1 }, { g: cilindro(2.72 * e, 2.72 * e, 2 * e, 2.7 * e, 20), pal: 0 }, { g: cilindro(2.1 * e, 2.1 * e, 2.66 * e, 2.74 * e, 18), pal: 1 },
  { g: cubo(3 * e, 0.05, 0.3 * e, 0, 2.76 * e, 0), pal: 2 }, { g: cubo(0.3 * e, 0.05, 3 * e, 0, 2.76 * e, 0), pal: 2 }, { g: cilindro(2.53 * e, 2.53 * e, 0.45 * e, 0.62 * e, 20), pal: 2 }]
/** Liana-cable que termina en enchufe. */
export function liana(p: [number, number, number][]): Parte[] {
  const v = p.map(q => V(...q)), f = v[v.length - 1], a = v[v.length - 2], g = new THREE.Group(); g.position.copy(f); g.lookAt(f.clone().multiplyScalar(2).sub(a)); g.updateMatrix()
  const pz = (x: THREE.BufferGeometry) => x.applyMatrix4(g.matrix)
  return [{ g: tubo(v, 0.2, 6), pal: 1 }, { g: pz(cubo(0.75, 0.75, 0.9, 0, 0, 0.45)), pal: 0 }, { g: pz(cubo(0.12, 0.3, 0.7, -0.2, 0, 1.2)), pal: 7 }, { g: pz(cubo(0.12, 0.3, 0.7, 0.2, 0, 1.2)), pal: 7 }]
}
export const arbusto = (e: number): Parte[] => [[0, 0.8, 0, 1.2], [1.1, 0.6, 0.5, 0.9], [-0.9, 0.55, 0.7, 0.85], [0.3, 0.5, 1.1, 0.8], [-0.4, 1.4, -0.2, 0.8]].map(([x, y, z, q], i) => ({ g: bola(q * e, x * e, y * e, z * e, 0.85, 7, 5), pal: i % 2 ? 1 : 2 }))

/* ---- siembra ---- */
type Item = { t: Parte[]; x: number; z: number; y?: number; giro?: number; e?: number; florece?: number; claro?: boolean; vaiven?: number }
const items: Item[] = []
/** Se deja libre el rincón donde se asoma Tuerca. */
const pon = (t: Parte[], x: number, z: number, o: Partial<Item> = {}) => { if (o.claro || (!x && !z) || Math.hypot(x + 23, z + 3.6) > 4.4) items.push({ t, x, z, ...o }) }

// Marco alrededor de la mesa, denso hacia los bordes.
for (let i = 0; i < 210; i++) {
  const a = r() * Math.PI * 2, k = 1.12 + Math.pow(r(), 1.5) * 1.15
  const cx = Math.cos(a), cz = Math.sin(a), m = 1 / Math.max(Math.abs(cx) / MESA_X, Math.abs(cz) / MESA_Z)
  const x = cx * m * k + entre(-1, 1), z = cz * m * k + entre(-1, 1), t = r()
  if (t < 0.56) pon(mata(3 + Math.floor(r() * 3), entre(1.3, 2.4)), x, z, { vaiven: 0.02 })
  else if (t < 0.74) pon(plantaHojas(3 + Math.floor(r() * 3), entre(2.6, 5), r() > 0.5 ? 0 : 1), x, z, { vaiven: 0.01 })
  else if (t < 0.82) pon(antena(entre(3, 5)), x, z, { vaiven: 0.012 })
  else if (t < 0.9) pon(arbusto(entre(1, 1.6)), x, z)
  else pon(hongo(entre(0.7, 1.2), 0), x, z)
}
// Personajes del paisaje, visibles en la toma inicial.
pon(tocon(1.25), -13, -26); pon(oruga(), 26.5, -9, { giro: 0.8 }); pon(escarabajo(), -27, 6, { giro: -0.4, e: 1.3 }); pon(tocon(0.8), 28, -20); pon(escarabajo(), 4, 23, { giro: 2.4, e: 1.1 })
pon(liana([[-30, 0.3, -8], [-26, 0.3, -11], [-25, 0.3, -5], [-23, 0.35, -8]]), 0, 0); pon(liana([[12, 0.3, -30], [9, 0.3, -24], [15, 0.3, -23], [12, 0.35, -19.5]]), 0, 0); pon(liana([[24, 0.3, 20], [18, 0.3, 21], [20, 0.3, 17.5], [14, 0.35, 18.8]]), 0, 0)
// Lo que florece con cada paso del armado.
for (let i = 0; i < 34; i++) {
  const a = i * 2.39996, k = 1.1 + (i % 5) * 0.09, cx = Math.cos(a), cz = Math.sin(a), m = 1 / Math.max(Math.abs(cx) / MESA_X, Math.abs(cz) / MESA_Z)
  pon(i % 3 === 2 ? hongo(entre(0.8, 1.2), 4 + (i % 3)) : flor(entre(1.6, 3), 4 + (i % 3)), cx * m * k, cz * m * k, { florece: 0.03 + (i / 34) * 0.9, vaiven: 0.015 })
}
// El claro: aparece cuando se va la mesa. Compuesto alrededor de la consola, con espacio para que gire.
const claro = { claro: true }
pon(tocon(1), -13.2, -11.6, claro); pon(oruga(), 14.5, -6.5, { ...claro, giro: 0.5 }); pon(escarabajo(), 13, 3.6, { ...claro, giro: 0.6 }); pon(hongo(1.9, 4), -11.8, 5.2, claro); pon(hongo(1.2, 5), -9.6, 8.4, claro); pon(hongo(0.9, 6), -13.8, 7.6, claro)
pon(plantaHojas(4, 5.2, 0), 2.6, -13.4, claro); pon(plantaHojas(3, 4, 0), 9, 10.6, claro); pon(antena(5.4), -6.4, -14, claro); pon(antena(4), 17.6, -1, claro); pon(liana([[-19, 0.3, 1], [-15, 0.3, -2], [-16, 0.3, 3], [-12.4, 0.35, 0.6]]), 0, 0, claro)
for (let i = 0; i < 62; i++) {
  const a = r() * 6.28, d = entre(10, 18); const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.95
  pon(i % 6 === 5 ? flor(entre(1.3, 2.4), 4 + (Math.floor(i / 6) % 3)) : mata(3 + Math.floor(r() * 3), entre(1.1, 2.1)), x, z, { ...claro, vaiven: 0.02 })
}
for (const [x, z] of [[4.6, 6.8], [-4.8, 8.6], [5.4, -3.4], [-5.6, -1.2], [5.1, 1.4], [-5.2, 4], [1.2, 8.8], [-1.6, -8.6]]) pon(mata(3, entre(1.1, 1.8)), x, z, { ...claro, vaiven: 0.02 })

export function mallaFlora(): THREE.BufferGeometry {
  const tr: Trozo[] = [], raiz: number[] = [], fase: number[] = []
  items.forEach((it, i) => it.t.forEach(p => {
    const g = (p.g.index ? p.g.toNonIndexed() : p.g.clone())
    if (it.e) g.scale(it.e, it.e, it.e)
    if (it.giro) g.rotateY(it.giro)
    g.translate(it.x, SUELO_Y + (it.y ?? 0), it.z); g.computeBoundingBox()
    const alto = g.boundingBox!.max.y - SUELO_Y, n = g.attributes.position.count
    for (let k = 0; k < n; k++) { raiz.push(it.x, SUELO_Y, it.z); fase.push(it.florece ?? 0, it.claro ? 1 : 0, it.vaiven ?? 0, alto) }
    tr.push({ g, pal: p.pal, sub: (i * 7 + tr.length) % 250 })
  }))
  const g = une(tr)
  g.setAttribute('aRaiz', new THREE.Float32BufferAttribute(raiz, 3)); g.setAttribute('aFase', new THREE.Float32BufferAttribute(fase, 4))
  return g
}
/** Hojas enormes sin contorno, casi negras, que enmarcan el claro. */
export function mallaSiluetas(): THREE.BufferGeometry {
  const tr: Trozo[] = [], raiz: number[] = [], fase: number[] = []; sem = 99
  for (let i = 0; i < 54; i++) {
    const a = (i / 54) * 6.28 + entre(-0.05, 0.05), d = entre(34, 44), x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d
    for (const p of plantaHojas(5, entre(8, 13), 0)) {
      const g = p.g.clone(); g.translate(x, SUELO_Y, z); const n = g.attributes.position.count
      for (let k = 0; k < n; k++) { raiz.push(x, SUELO_Y, z); fase.push(0, 0, 0.006, 9) }
      tr.push({ g, pal: 0, sub: 0 })
    }
  }
  const g = une(tr)
  g.setAttribute('aRaiz', new THREE.Float32BufferAttribute(raiz, 3)); g.setAttribute('aFase', new THREE.Float32BufferAttribute(fase, 4))
  return g
}
