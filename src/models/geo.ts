import * as THREE from 'three'

/** Una pieza se arma con trozos: cada uno lleva su color (pal) y su región (sub), que define las líneas internas. */
export type Trozo = { g: THREE.BufferGeometry; pal?: number; sub?: number }

export function une(trozos: Trozo[], centro: [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  let n = 0
  const partes = trozos.map(t => { const g = t.g.index ? t.g.toNonIndexed() : t.g; n += g.attributes.position.count; return g })
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), pal = new Float32Array(n), sub = new Float32Array(n)
  let o = 0
  partes.forEach((g, i) => {
    const c = g.attributes.position.count
    pos.set(g.attributes.position.array.slice(0, c * 3), o * 3)
    nor.set(g.attributes.normal.array.slice(0, c * 3), o * 3)
    pal.fill(trozos[i].pal ?? 0, o, o + c); sub.fill(trozos[i].sub ?? i, o, o + c)
    o += c
  })
  const r = new THREE.BufferGeometry()
  r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  r.setAttribute('aPal', new THREE.BufferAttribute(pal, 1)); r.setAttribute('aSub', new THREE.BufferAttribute(sub, 1))
  r.translate(-centro[0], -centro[1], -centro[2])
  r.computeBoundingBox(); r.computeBoundingSphere()
  return r
}

type R4 = [number, number, number, number]
/** Rectángulo de esquinas redondas. Radios: arriba izq, arriba der, abajo der, abajo izq. */
export function rr(x0: number, y0: number, x1: number, y1: number, r: number | R4): THREE.Shape {
  const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r
  const s = new THREE.Shape()
  s.moveTo(x0 + bl, y0); s.lineTo(x1 - br, y0)
  if (br) s.absarc(x1 - br, y0 + br, br, -Math.PI / 2, 0, false)
  s.lineTo(x1, y1 - tr); if (tr) s.absarc(x1 - tr, y1 - tr, tr, 0, Math.PI / 2, false)
  s.lineTo(x0 + tl, y1); if (tl) s.absarc(x0 + tl, y1 - tl, tl, Math.PI / 2, Math.PI, false)
  s.lineTo(x0, y0 + bl); if (bl) s.absarc(x0 + bl, y0 + bl, bl, Math.PI, Math.PI * 1.5, false)
  return s
}
export function circulo(x: number, y: number, r: number): THREE.Shape {
  const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2, false); return s
}
/** Cápsula inclinada, centrada en (x, y). */
export function capsula(x: number, y: number, largo: number, r: number, ang: number): THREE.Shape {
  const s = new THREE.Shape(), c = Math.cos(ang), n = Math.sin(ang), m = largo / 2 - r
  s.absarc(x + c * m, y + n * m, r, ang - Math.PI / 2, ang + Math.PI / 2, false)
  s.absarc(x - c * m, y - n * m, r, ang + Math.PI / 2, ang + Math.PI * 1.5, false)
  s.closePath(); return s
}
export function cruz(x: number, y: number, l: number, a: number): THREE.Shape {
  const s = new THREE.Shape()
  const p: [number, number][] = [[-a, -l], [a, -l], [a, -a], [l, -a], [l, a], [a, a], [a, l], [-a, l], [-a, a], [-l, a], [-l, -a], [-a, -a]]
  p.forEach(([u, v], i) => (i ? s.lineTo(x + u, y + v) : s.moveTo(x + u, y + v))); s.closePath(); return s
}
export function poli(p: [number, number][]): THREE.Shape {
  const s = new THREE.Shape(); p.forEach(([u, v], i) => (i ? s.lineTo(u, v) : s.moveTo(u, v))); s.closePath(); return s
}
export const con = (s: THREE.Shape, ...h: THREE.Shape[]) => { s.holes.push(...h.map(k => new THREE.Path(k.getPoints(6)))); return s }

export function ext(s: THREE.Shape, z0: number, z1: number, bisel = 0, curva = 6): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(s, {
    depth: z1 - z0 - bisel * 2, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 1, curveSegments: curva,
  })
  g.translate(0, 0, z0 + bisel); return g
}
export function caja(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0))
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g
}
/** Cilindro a lo largo de z. r1 es el radio en z1. */
export function cil(x: number, y: number, r0: number, z0: number, z1: number, r1 = r0, lados = 18): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r1, r0, z1 - z0, lados); g.rotateX(Math.PI / 2); g.translate(x, y, (z0 + z1) / 2); return g
}
/** Cilindro a lo largo de y. */
export function cilY(x: number, z: number, r0: number, y0: number, y1: number, r1 = r0, lados = 14): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, lados); g.translate(x, (y0 + y1) / 2, z); return g
}
export const esfera = (x: number, y: number, z: number, r: number, s = 1, l = 12, a = 8) => {
  const g = new THREE.SphereGeometry(r, l, a); g.scale(1, s, 1); g.computeVertexNormals(); g.translate(x, y, z); return g
}
export const gira = (g: THREE.BufferGeometry, x: number, y: number, z: number) => { g.rotateX(x); g.rotateY(y); g.rotateZ(z); return g }
export const mueve = (g: THREE.BufferGeometry, x: number, y: number, z: number) => { g.translate(x, y, z); return g }
