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

export const encuadra = (o: Partial<typeof camara>, dur = 1, ease = 'power2.inOut') => {
  gsap.killTweensOf(camara, Object.keys(o).join(','))
  if (o.az !== undefined) { camara.az = ((camara.az - o.az + 540) % 360) - 180 + o.az } // por el camino corto
  if (dur <= 0) Object.assign(camara, o); else gsap.to(camara, { ...o, duration: dur, ease })
}
export function actualizaCamara() {
  const c = camara, az = THREE.MathUtils.degToRad(c.az), el = THREE.MathUtils.degToRad(c.el)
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

const ndc = new THREE.Vector2(), v = new THREE.Vector3()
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
