import * as THREE from 'three'
import gsap from 'gsap'
import { medida } from './medida'
import { comun } from './pixelMaterial'

/** Cámara ortográfica. Inclinación 30° y giro 45° dan líneas 2:1 perfectas. */
export const camara = {
  x: 0, y: 0, z: 0, az: 45, el: 30, w: 30, h: 17,
  /** Alto (fracción de pantalla) que ocupa la interfaz abajo. */ abajo: 0,
  /** Corrimiento horizontal en fracción de pantalla. */ lado: 0,
  zoom: 1,
}
export const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260)
;(cam as unknown as { manual: boolean }).manual = true
const dir = new THREE.Vector3(), der = new THREE.Vector3(), arr = new THREE.Vector3(), foco = new THREE.Vector3()
let quieta = 0, antes = ''

/* Lo que mueve la persona se suma a la toma de cada etapa, siempre suavizado. */
export const mano = { az: 0, el: 0, zoom: 1, x: 0, z: 0 }, meta = { az: 0, el: 0, zoom: 1, x: 0, z: 0 }
let ancla: { x: number; z: number } | null = null
const tope = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const EL = [12, 88] as const
/** Mientras se arrastra, la vista va pegada al puntero; al soltarla sigue un poco con el impulso. */
export const agarre = { v: false }
const impulso = { az: 0, el: 0 }
export const impulsa = (az: number, el: number) => { impulso.az = az; impulso.el = el }
export function centra(ya = false) { impulsa(0, 0); Object.assign(meta, { az: 0, el: 0, zoom: 1, x: 0, z: 0 }); ancla = null; mano.az = ((mano.az + 540) % 360) - 180; if (ya) Object.assign(mano, meta) }
/** Gira la vista. Arrastrando se puede pasar un poco del límite, con resistencia, y al soltar vuelve. */
export function orbita(az: number, el: number) {
  const a = EL[0] - camara.el, b = EL[1] - camara.el, n = meta.el + el; meta.az += az
  meta.el = agarre.v ? tope(n < a || n > b ? meta.el + el * 0.2 : n, a - 5, b + 1) : tope(n, a, b)
}
/** Acerca o aleja; si recibe un punto de la pantalla, ese punto se queda quieto. */
export function acerca(k: number, x?: number, y?: number, min = 0.7, max = 5) {
  meta.zoom = tope(meta.zoom * k, min, max); ancla = null
  if (x === undefined || y === undefined) return
  rayo(x, y, rz); const t = (camara.y - rz.ray.origin.y) / rz.ray.direction.y; if (t > 0 && t < 400) ancla = { x: rz.ray.origin.x + rz.ray.direction.x * t, z: rz.ray.origin.z + rz.ray.direction.z * t }
}
/** Corre la vista en pixeles de la pantalla. */
export function corre(dx: number, dy: number) {
  const k = 1 / pxPorCm(), a = THREE.MathUtils.degToRad(camara.az + mano.az), e = Math.sin(THREE.MathUtils.degToRad(camara.el + mano.el)), u = -dx * k, v = -dy * k / Math.max(e, 0.2)
  meta.x += u * Math.cos(a) + v * Math.sin(a); meta.z += -u * Math.sin(a) + v * Math.cos(a); ancla = null
}
export function avanzaCamara(dt: number) {
  const k = 1 - Math.exp(-dt * (agarre.v ? 34 : 13))
  if (agarre.v) impulsa(0, 0); else { if (Math.hypot(impulso.az, impulso.el) > 3) { orbita(impulso.az * dt, impulso.el * dt); const g = Math.exp(-dt * 5); impulsa(impulso.az * g, impulso.el * g) } else impulsa(0, 0); orbita(0, 0) }
  meta.x = tope(meta.x, -20 - camara.x, 20 - camara.x); meta.z = tope(meta.z, -15 - camara.z, 15 - camara.z)
  for (const a of ['az', 'el', 'x', 'z'] as const) { const d = meta[a] - mano[a]; mano[a] = Math.abs(d) < 0.004 ? meta[a] : mano[a] + d * k }
  const z0 = mano.zoom, z1 = Math.abs(meta.zoom - z0) < 0.0008 ? meta.zoom : z0 * (meta.zoom / z0) ** k; mano.zoom = z1
  if (ancla && z1 !== z0) { const r = 1 - z0 / z1; for (const a of ['x', 'z'] as const) { const d = (ancla[a] - camara[a] - mano[a]) * r; mano[a] += d; meta[a] += d } }
}
/** Giro de una cámara con esta orientación, sin depender de dónde va la animación. */
export const giroCamara = (az = 45, el = 30) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(az)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -THREE.MathUtils.degToRad(el)))

export const encuadra = (o: Partial<typeof camara>, dur = 1, ease = 'power2.inOut') => {
  gsap.killTweensOf(camara, Object.keys(o).join(','))
  if (o.az !== undefined) { camara.az = ((camara.az - o.az + 540) % 360) - 180 + o.az } // por el camino corto
  if (dur <= 0) Object.assign(camara, o); else gsap.to(camara, { ...o, duration: dur, ease })
}
export function actualizaCamara() {
  const c = { ...camara, x: camara.x + mano.x, z: camara.z + mano.z, az: camara.az + mano.az, el: camara.el + mano.el, zoom: camara.zoom * mano.zoom }, az = THREE.MathUtils.degToRad(c.az), el = THREE.MathUtils.degToRad(c.el)
  const { w, h } = medida
  let ppu = Math.min(w / c.w, (h * (1 - c.abajo)) / c.h) * c.zoom
  const firma = [c.x, c.y, c.z, c.az, c.el, c.w, c.h, c.zoom].map(n => n.toFixed(4)).join()
  quieta = firma === antes ? quieta + 1 : 0; antes = firma
  if (quieta > 2) ppu = Math.round(ppu * 8) / 8
  dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
  foco.set(c.x, c.y, c.z)
  cam.position.copy(foco).addScaledVector(dir, 110); cam.up.set(0, 1, 0); cam.lookAt(foco)
  cam.updateMatrixWorld()
  der.setFromMatrixColumn(cam.matrixWorld, 0); arr.setFromMatrixColumn(cam.matrixWorld, 1)
  if (quieta > 2) { // ajusta a la grilla de pixeles para que los bordes no tiemblen
    const px = 1 / ppu, a = cam.position.dot(der), b = cam.position.dot(arr)
    cam.position.addScaledVector(der, Math.round(a / px) * px - a).addScaledVector(arr, Math.round(b / px) * px - b)
    cam.updateMatrixWorld()
  }
  const dx = Math.round(c.lado * w) / ppu, dy = Math.round((c.abajo / 2) * h) / ppu
  cam.left = -w / 2 / ppu - dx; cam.right = w / 2 / ppu - dx; cam.top = h / 2 / ppu - dy; cam.bottom = -h / 2 / ppu - dy
  cam.updateProjectionMatrix(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
  comun.uFoco.value.copy(foco); comun.uHaciaCam.value.set(Math.sin(az), Math.cos(az))
}

const ndc = new THREE.Vector2(), v = new THREE.Vector3(), rz = new THREE.Raycaster()
/** Rayo desde un punto de la pantalla (px CSS). */
export function rayo(x: number, y: number, r: THREE.Raycaster) {
  const lx = (x * medida.dpr) / medida.factor, H = Math.round(innerHeight * medida.dpr)
  const ly = (H - y * medida.dpr) / medida.factor
  ndc.set((lx / medida.w) * 2 - 1, (ly / medida.h) * 2 - 1); r.setFromCamera(ndc, cam); return r
}
/** Punto del mundo a pantalla (px CSS). */
export function aPantalla(p: THREE.Vector3) {
  v.copy(p).project(cam)
  return { x: ((v.x + 1) / 2) * medida.w * medida.factor / medida.dpr, y: innerHeight - ((v.y + 1) / 2) * medida.h * medida.factor / medida.dpr }
}
/** Pixeles CSS por centímetro. */
export const pxPorCm = () => (medida.h / (cam.top - cam.bottom)) * medida.factor / medida.dpr
