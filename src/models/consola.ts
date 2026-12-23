import * as THREE from 'three'
import type { PiezaId } from '../parts'
import { PIEZA, PILAS, POLO } from '../parts'
import { caja, capsula, cil, cilY, circulo, con, cruz, ext, poli, rr, une, type Trozo } from './geo'

/* Geometría procedural de cada pieza, en coordenadas de la consola terminada.
   Cada función es independiente: para usar un modelo de Blender basta con
   poner `glb` en parts.ts y esa función deja de llamarse. */

const R: [number, number, number, number] = [0.4, 0.4, 2.1, 0.4]
const RI: [number, number, number, number] = [0.2, 0.2, 1.88, 0.2]
const contorno = () => rr(-4.5, -7.4, 4.5, 7.4, R)
const interior = () => rr(-4.28, -7.18, 4.28, 7.18, RI)
const ANG = 0.49 // inclinación de A/B, Start y Select

const modelos: Record<string, () => Trozo[]> = {
  carcasaFrontal() {
    const frente = con(contorno(),
      rr(-2.78, 0.66, 2.68, 5.64, 0.1), cruz(-2.8, -2.7, 1.24, 0.5), circulo(1.8, -3.17, 0.66), circulo(3.25, -2.4, 0.66),
      capsula(-0.95, -5.5, 1.1, 0.22, ANG), capsula(0.5, -5.5, 1.1, 0.22, ANG),
      ...[0, 1, 2, 3, 4, 5].map(i => capsula(1.5 + i * 0.44, -6.45 + i * 0.2, 1.3, 0.12, 2.05)))
    const t: Trozo[] = [
      { g: ext(frente, 1.3, 1.6, 0.08), pal: 0, sub: 0 },
      { g: ext(con(contorno(), interior()), 0, 1.45), pal: 0, sub: 0 },
      { g: ext(poli([[0.7, -5.9], [3.6, -4.6], [4.2, -5.4], [3.6, -6.6], [2.6, -7.1], [0.9, -7.1]]), 1.36, 1.44), pal: 2, sub: 0 },
      // hendiduras de los botones: un tono más oscuro, como en un dibujo
      { g: ext(con(circulo(-2.8, -2.7, 1.52), cruz(-2.8, -2.7, 1.24, 0.5)), 1.55, 1.605, 0, 9), pal: 1, sub: 0 },
      { g: ext(con(capsula(2.525, -2.785, 3.55, 0.98, ANG), circulo(1.8, -3.17, 0.66), circulo(3.25, -2.4, 0.66)), 1.55, 1.605, 0, 8), pal: 1, sub: 0 },
      { g: ext(con(capsula(-0.95, -5.5, 1.36, 0.35, ANG), capsula(-0.95, -5.5, 1.1, 0.22, ANG)), 1.55, 1.605), pal: 1, sub: 0 },
      { g: ext(con(capsula(0.5, -5.5, 1.36, 0.35, ANG), capsula(0.5, -5.5, 1.1, 0.22, ANG)), 1.55, 1.605), pal: 1, sub: 0 },
      // interruptor y ruedas laterales
      { g: caja(-2.9, 7.35, 0.5, -1.5, 7.52, 0.95), pal: 2, sub: 3 },
      { g: caja(4.4, 2.2, 0.25, 4.62, 3.5, 0.75), pal: 2, sub: 3 }, { g: caja(-4.62, 3.0, 0.25, -4.4, 4.2, 0.75), pal: 2, sub: 3 },
      // nervios interiores
      { g: ext(con(rr(-3.1, 0.35, 3.0, 5.95, 0.1), rr(-2.95, 0.5, 2.85, 5.8, 0.1)), 0.95, 1.32), pal: 0, sub: 4 },
    ]
    for (const [x, y] of [[-3.6, 6.35], [3.6, 6.35], [-3.6, -6.35], [0.45, -6.45]]) t.push({ g: cil(x, y, 0.3, 0.76, 1.32, 0.3, 10), pal: 0, sub: 5 }, { g: cil(x, y, 0.14, 0.7, 0.765, 0.14, 8), pal: 2, sub: 6 })
    return t
  },
  carcasaTrasera() {
    const s = new THREE.Shape() // contorno con la ranura del cartucho abierta arriba
    s.moveTo(-4.1, -7.4); s.lineTo(2.4, -7.4); s.absarc(2.4, -5.3, 2.1, -Math.PI / 2, 0, false)
    s.lineTo(4.5, 7); s.absarc(4.1, 7, 0.4, 0, Math.PI / 2, false); s.lineTo(3.05, 7.4); s.lineTo(3.05, 1.5); s.lineTo(-3.05, 1.5); s.lineTo(-3.05, 7.4); s.lineTo(-4.1, 7.4)
    s.absarc(-4.1, 7, 0.4, Math.PI / 2, Math.PI, false); s.lineTo(-4.5, -7); s.absarc(-4.1, -7, 0.4, Math.PI, Math.PI * 1.5, false)
    const postes: [number, number][] = [[-3.75, 6.5], [3.75, 6.5], [-3.75, 0.2], [3.75, 0.2], [-3.75, -6.5], [3.82, -4.5]]
    con(s, rr(-3.12, -6.72, 3.12, -1.33, 0.15), ...postes.map(([x, y]) => circulo(x, y, 0.35)))
    const c = new THREE.Shape() // pared en C para la parte de la ranura
    c.moveTo(3.05, 7.4); c.lineTo(4.1, 7.4); c.absarc(4.1, 7, 0.4, Math.PI / 2, 0, true); c.lineTo(4.5, -5.3); c.absarc(2.4, -5.3, 2.1, 0, -Math.PI / 2, true)
    c.lineTo(-4.1, -7.4); c.absarc(-4.1, -7, 0.4, -Math.PI / 2, -Math.PI, true); c.lineTo(-4.5, 7); c.absarc(-4.1, 7, 0.4, Math.PI, Math.PI / 2, true); c.lineTo(-3.05, 7.4); c.lineTo(-3.05, 7.18)
    c.lineTo(-4.28, 7.18); c.lineTo(-4.28, -7.18); c.lineTo(2.4, -7.18); c.absarc(2.4, -5.3, 1.88, -Math.PI / 2, 0, false); c.lineTo(4.28, 7.18); c.lineTo(3.05, 7.18); c.closePath()
    const t: Trozo[] = [
      { g: ext(s, -1.6, -1.36, 0.06), pal: 0, sub: 0 },
      { g: ext(c, -1.47, -0.62), pal: 0, sub: 0 },
      { g: ext(con(contorno(), interior()), -0.62, 0), pal: 0, sub: 0 },
      // rieles del cartucho y separación de baterías
      { g: caja(-3.2, 1.4, -1.4, -3.05, 7.1, -0.62), pal: 0, sub: 2 }, { g: caja(3.05, 1.4, -1.4, 3.2, 7.1, -0.62), pal: 0, sub: 2 }, { g: caja(-3.2, 1.35, -1.4, 3.2, 1.5, -0.62), pal: 0, sub: 2 },
      { g: caja(-3.3, -1.3, -1.4, 3.3, -1.15, -0.55), pal: 0, sub: 3 }, { g: caja(-3.3, -6.9, -1.4, 3.3, -6.75, -0.55), pal: 0, sub: 3 },
      { g: caja(-3.3, -6.8, -1.4, -3.15, -1.2, -0.55), pal: 0, sub: 3 }, { g: caja(3.15, -6.8, -1.4, 3.3, -1.2, -0.55), pal: 0, sub: 3 },
      // fondo del compartimiento de pilas y separadores
      { g: caja(-3.16, -6.76, -0.2, 3.16, -1.28, -0.12), pal: 4, sub: 8 },
      ...[-1.4, 0, 1.4].map((x, i) => ({ g: caja(x - 0.05, -6.62, -0.62, x + 0.05, -1.34, -0.18), pal: 2, sub: 40 + i })),
    ]
    for (let i = 0; i < 7; i++) for (const l of [-1, 1]) t.push({ g: caja(l * 4.45, -4.3 + i * 0.42, -1.25, l * 4.58, -4.12 + i * 0.42, -0.3), pal: 1, sub: 7 })
    PILAS.forEach((id, i) => { // en cada carril: resorte en el negativo, contacto en el positivo y su marca en el fondo
      const x = PIEZA[id].final[0], s = POLO[id] ? -1 : 1, y = (d: number) => -4.05 + s * d, c = (a: number, b: number, w: number, z0: number, z1: number, sub: number) => t.push({ g: caja(x - w, Math.min(y(a), y(b)), z0, x + w, Math.max(y(a), y(b)), z1), pal: 3, sub })
      for (let k = 0; k < 3; k++) { const a = y(-2.58 + k * 0.16); t.push({ g: cilY(x, -0.86, 0.46 - k * 0.09, a - 0.045, a + 0.045, 0.46 - k * 0.09, 12), pal: 3, sub: 10 + i * 4 + k }) }
      c(2.5, 2.68, 0.42, -1.3, -0.42, 13 + i * 4); c(1.72, 1.86, 0.34, -0.24, -0.19, 26 + i); c(1.45, 2.13, 0.08, -0.24, -0.19, 26 + i); c(-1.72, -1.86, 0.34, -0.24, -0.19, 30 + i)
    })
    for (const [x, y] of postes) t.push({ g: ext(con(circulo(x, y, 0.52), circulo(x, y, 0.3)), -1.4, -0.12, 0, 5), pal: 0, sub: 5 })
    return t
  },
  lente() {
    return [
      { g: ext(con(rr(-3.9, 0.3, 3.9, 6.15, [0.35, 0.35, 1.5, 0.35]), rr(-2.63, 0.8, 2.53, 5.5, 0.04)), 1.58, 1.74), pal: 0, sub: 0 },
      { g: ext(con(rr(-2.75, 0.68, 2.65, 5.62, 0.1), rr(-2.63, 0.8, 2.53, 5.5, 0.04)), 1.7, 1.752), pal: 1, sub: 0 },
      { g: caja(-3.42, 3.5, 1.7, -3.0, 3.92, 1.8), pal: 2, sub: 2 },
    ]
  },
  pantalla() {
    return [
      { g: ext(rr(-2.95, 0.55, 2.85, 5.75, 0.1), 1.02, 1.2), pal: 1, sub: 0 },
      { g: caja(-2.7, 0.74, 1.18, 2.6, 5.56, 1.56), pal: 0, sub: 1 },
      { g: caja(-1.6, 0.35, 1.04, 1.5, 0.65, 1.1), pal: 2, sub: 2 },
    ]
  },
  cruceta() {
    return [
      { g: cil(-2.8, -2.7, 1.45, 1.14, 1.28, 1.45, 20), pal: 0, sub: 0 },
      { g: ext(cruz(-2.8, -2.7, 1.16, 0.42), 1.2, 2.02, 0.09), pal: 0, sub: 1 },
      { g: cil(-2.8, -2.7, 0.26, 2.0, 2.03, 0.26, 8), pal: 1, sub: 1 },
      ...([[0, 0.78], [0.78, 0], [0, -0.78], [-0.78, 0]] as const).map(([x, y]) => ({ g: caja(-2.8 + x - 0.1, -2.7 + y - 0.1, 2.0, -2.8 + x + 0.1, -2.7 + y + 0.1, 2.035), pal: 1, sub: 1 })),
    ]
  },
  botonB: () => boton(1.8, -3.17),
  botonA: () => boton(3.25, -2.4),
  select: () => largo(-0.95), start: () => largo(0.5),
  membCruceta() {
    return [{ g: ext(rr(-4.15, -4.05, -1.45, -1.35, 0.5), 0.86, 0.98), pal: 0, sub: 0 },
      ...[[0, 0.75], [0.75, 0], [0, -0.75], [-0.75, 0]].map(([x, y]) => ({ g: cil(-2.8 + x, -2.7 + y, 0.33, 0.96, 1.13, 0.24, 10), pal: 0, sub: 1 })),
      ...[[0, 0.75], [0.75, 0], [0, -0.75], [-0.75, 0]].map(([x, y]) => ({ g: cil(-2.8 + x, -2.7 + y, 0.2, 0.8, 0.87, 0.2, 8), pal: 1, sub: 2 }))]
  },
  membAB() {
    return [{ g: ext(capsula(2.525, -2.785, 3.2, 0.82, ANG), 0.86, 0.98), pal: 0, sub: 0 },
      ...[[1.8, -3.17], [3.25, -2.4]].flatMap(([x, y]) => [{ g: cil(x, y, 0.55, 0.96, 1.1, 0.42, 14), pal: 0, sub: 1 }, { g: cil(x, y, 0.3, 0.8, 0.87, 0.3, 8), pal: 1, sub: 2 }])]
  },
  membSS() {
    return [{ g: ext(rr(-1.75, -6.05, 1.3, -4.95, 0.4), 0.86, 0.98), pal: 0, sub: 0 },
      ...[-0.95, 0.5].flatMap(x => [{ g: ext(capsula(x, -5.5, 1.05, 0.24, ANG), 0.96, 1.16), pal: 0, sub: 1 }, { g: ext(capsula(x, -5.5, 0.8, 0.14, ANG), 0.8, 0.87), pal: 1, sub: 2 }])]
  },
  placaFrontal() {
    const s = poli([[-4.05, 6.9], [-1, 6.9], [-1, 6.5], [1, 6.5], [1, 6.9], [4.05, 6.9], [4.05, 1.2], [3.7, 0.9], [3.7, -0.4], [4.05, -0.7], [4.05, -3.95], [1.0, -3.95], [0.95, -6.9], [-4.05, -6.9], [-4.05, -4.9], [-3.8, -4.7], [-3.8, 0], [-4.05, 0.3]])
    con(s, circulo(-3.6, 6.35, 0.16), circulo(3.6, 6.35, 0.16), circulo(-3.6, -6.35, 0.16), circulo(0.45, -6.45, 0.16))
    const oro = (x: number, y: number, w: number, h: number): Trozo => ({ g: caja(x - w, y - h, 0.72, x + w, y + h, 0.77), pal: 1, sub: 3 })
    return [
      { g: ext(s, 0.62, 0.74), pal: 0, sub: 0 },
      oro(-2.8, -1.95, 0.24, 0.24), oro(-2.8, -3.45, 0.24, 0.24), oro(-2.05, -2.7, 0.24, 0.24), oro(-3.55, -2.7, 0.24, 0.24),
      oro(1.8, -3.17, 0.36, 0.36), oro(3.25, -2.4, 0.36, 0.36), oro(-0.95, -5.5, 0.36, 0.16), oro(0.4, -5.5, 0.36, 0.16),
      // cara trasera: chips, conector y condensadores
      { g: caja(-2.4, 2.4, 0.42, 0.2, 5, 0.63), pal: 2, sub: 5 }, { g: caja(1.2, 3.2, 0.46, 2.9, 4.5, 0.63), pal: 2, sub: 6 },
      { g: caja(-3, -2.4, 0.46, -1.4, -1.5, 0.63), pal: 2, sub: 7 },
      { g: caja(-3.65, 0.8, 0.4, -2.95, 2.6, 0.63), pal: 3, sub: 8 },
      { g: cil(0.4, -2.3, 0.32, 0.1, 0.63, 0.32, 10), pal: 4, sub: 9 }, { g: cil(-0.5, -3.3, 0.26, 0.2, 0.63, 0.26, 10), pal: 4, sub: 10 }, { g: caja(-2.6, -5.7, 0.4, -1.2, -5.1, 0.63), pal: 1, sub: 11 },
    ]
  },
  parlante() {
    return [
      { g: cil(2.5, -5.55, 1.28, 0.74, 1.05, 1.28, 22), pal: 0, sub: 0 }, { g: cil(2.5, -5.55, 1.02, 1.0, 1.1, 1.02, 20), pal: 1, sub: 1 },
      { g: cil(2.5, -5.55, 0.66, 1.05, 1.14, 0.66, 16), pal: 0, sub: 2 }, { g: cil(2.5, -5.55, 0.3, 1.1, 1.2, 0.2, 10), pal: 2, sub: 3 },
      { g: cil(2.5, -5.55, 0.72, 0.42, 0.75, 0.8, 16), pal: 0, sub: 4 }, { g: cil(2.5, -5.55, 0.4, 0.36, 0.43, 0.4, 12), pal: 2, sub: 5 },
    ]
  },
  placaPrincipal() {
    const s = poli([[-3.95, 6.0], [-3.2, 6.6], [3.2, 6.6], [3.95, 6.0], [3.95, 0.9], [3.35, 0.7], [3.35, -0.95], [-3.35, -0.95], [-3.35, 0.7], [-3.95, 0.9]])
    return [
      { g: ext(s, -0.15, -0.03), pal: 0, sub: 0 },
      { g: caja(-2.6, 3.4, -0.04, -0.2, 5.8, 0.14), pal: 2, sub: 2 }, { g: caja(0.7, 4.3, -0.04, 2.9, 5.7, 0.12), pal: 2, sub: 3 }, { g: caja(0.7, 2.3, -0.04, 2.9, 3.6, 0.12), pal: 2, sub: 4 },
      { g: caja(-2.5, 0.5, -0.04, -1.3, 1.9, 0.1), pal: 1, sub: 5 }, { g: cil(-0.7, 1.5, 0.34, -0.04, 0.34, 0.34, 10), pal: 4, sub: 6 }, { g: cil(0.2, 0.6, 0.28, -0.04, 0.3, 0.28, 10), pal: 4, sub: 7 },
      { g: caja(-3.65, 0.95, -0.04, -2.95, 2.75, 0.14), pal: 3, sub: 8 }, { g: caja(1.2, -0.6, -0.04, 2.8, 0.4, 0.1), pal: 1, sub: 11 },
      { g: caja(-2.7, 1.6, -0.9, 2.7, 2.25, -0.14), pal: 5, sub: 9 },
      ...Array.from({ length: 9 }, (_, i) => ({ g: caja(-2.35 + i * 0.55, 2.2, -0.75, -2.05 + i * 0.55, 2.32, -0.4), pal: 1, sub: 10 })),
    ]
  },
  cable() { // solo el enchufe; la cinta se dibuja aparte porque se dobla
    return [{ g: caja(-3.55, 0.85, 0.28, -3.05, 2.55, 0.5), pal: 0, sub: 0 }, { g: caja(-3.62, 1.0, 0.24, -3.4, 2.4, 0.46), pal: 1, sub: 1 }]
  },
  tornillo() {
    return [
      { g: cil(0, 0, 0.36, -0.06, 0.08, 0.36, 12), pal: 0, sub: 0 }, { g: cil(0, 0, 0.13, 0.05, 0.85, 0.05, 8), pal: 0, sub: 1 },
      { g: caja(-0.2, -0.04, -0.085, 0.2, 0.04, -0.05), pal: 1, sub: 2 }, { g: caja(-0.04, -0.2, -0.085, 0.04, 0.2, -0.05), pal: 1, sub: 2 },
    ]
  },
  tapa() {
    return [
      { g: ext(rr(-3.08, -6.68, 3.08, -1.37, 0.12), -1.6, -1.47, 0.03), pal: 0, sub: 0 },
      { g: caja(-0.7, -1.42, -1.56, 0.7, -1.18, -1.48), pal: 0, sub: 1 },
    ]
  },
  cartucho() {
    const s = poli([[-2.85, 1.6], [2.85, 1.6], [2.85, 7.1], [2.6, 7.1], [2.6, 7.6], [-2.85, 7.6]])
    return [
      { g: ext(s, -1.55, -0.78, 0.05), pal: 0, sub: 0 },
      { g: ext(rr(-2.3, 2.75, 2.3, 6.35, 0.15), -1.58, -1.5), pal: 1, sub: 1 },
      { g: caja(-2.3, 1.48, -1.2, 2.3, 1.65, -0.95), pal: 2, sub: 2 },
    ]
  },
}
function boton(x: number, y: number): Trozo[] {
  return [{ g: cil(x, y, 0.74, 1.12, 1.27, 0.74, 14), pal: 0, sub: 0 }, { g: cil(x, y, 0.57, 1.2, 1.84, 0.57, 16), pal: 0, sub: 1 }, { g: cil(x, y, 0.57, 1.84, 1.94, 0.46, 16), pal: 0, sub: 1 }]
}
function largo(x: number): Trozo[] {
  return [{ g: ext(capsula(x, -5.5, 1.36, 0.3, ANG), 1.14, 1.27), pal: 0, sub: 0 }, { g: ext(capsula(x, -5.5, 0.98, 0.16, ANG), 1.2, 1.8, 0.03), pal: 0, sub: 1 }]
}
/** Todas las pilas son iguales, con el positivo hacia arriba; la vuelta se la da quien arma. */
function bateria(x: number): Trozo[] {
  const y = -4.05
  return [
    { g: cilY(x, -0.86, 0.6, y - 2.1, y + 2.1), pal: 0, sub: 0 }, { g: cilY(x, -0.86, 0.612, y + 0.95, y + 2.11), pal: 1, sub: 1 },
    { g: cilY(x, -0.86, 0.24, y + 2.08, y + 2.36), pal: 2, sub: 2 }, { g: cilY(x, -0.86, 0.5, y - 2.16, y - 2.08), pal: 2, sub: 3 },
  ]
}

const cache = new Map<string, THREE.BufferGeometry>()
export function geometria(id: PiezaId): THREE.BufferGeometry {
  const clave = PIEZA[id].tornillo ? 'tornillo' : id.startsWith('bat') ? 'pila' : id === 'cartucho2' ? 'cartucho' : id
  let g = cache.get(clave)
  if (!g) {
    if (clave === 'tornillo') g = une(modelos.tornillo())
    else if (clave === 'pila') g = une(bateria(PIEZA[id].final[0]), PIEZA[id].final)
    else g = une(modelos[clave](), PIEZA[id].final)
    cache.set(clave, g)
  }
  return g
}

const ESTRIAS = [[-2.2, 6.75, 2.2, 6.75], [-2.2, 7.05, 2.2, 7.05], [-2.2, 7.32, 2.2, 7.32]]
/** Líneas de un pixel dibujadas sobre la cara de la pieza [x0, y0, x1, y1], en coordenadas de la consola. */
export const LINEAS: Partial<Record<PiezaId, { cara: number; oscuro?: boolean; seg: number[][] }>> = {
  carcasaFrontal: { cara: 1, seg: [[-4.42, 6.62, 4.42, 6.62], [-3.85, 6.62, -3.85, 7.32], [3.85, 6.62, 3.85, 7.32]] },
  lente: { cara: 1, seg: [[-3.4, 5.78, -1.7, 5.78], [2.3, 5.78, 3.4, 5.78], [-1.4, 5.78, -0.9, 5.78], [-0.6, 5.78, -0.3, 5.78], [0, 5.78, 1.2, 5.78], [1.5, 5.78, 2, 5.78], [-3.45, 3.1, -2.95, 3.1]] },
  tapa: { cara: -1, oscuro: true, seg: [[-2.2, -2.2, 2.2, -2.2], [-2.2, -2.7, 2.2, -2.7], [-2.2, -3.2, 2.2, -3.2], [-2.2, -3.7, 2.2, -3.7], [-0.6, -1.75, 0, -1.55], [0, -1.55, 0.6, -1.75]] },
  cartucho: { cara: -1, oscuro: true, seg: ESTRIAS }, cartucho2: { cara: -1, oscuro: true, seg: ESTRIAS },
  ...Object.fromEntries(PILAS.map(id => { const x = PIEZA[id].final[0]; return [id, { cara: -1, oscuro: true, seg: [[x - 0.22, -2.5, x + 0.22, -2.5], [x, -2.72, x, -2.28], [x - 0.22, -5.6, x + 0.22, -5.6]] }] })),
  carcasaTrasera: { cara: -1, seg: [[-2.6, 0.9, 2.6, 0.9]] },
}
