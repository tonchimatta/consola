import * as THREE from 'three'
import gsap from 'gsap'
import { camara, cam, centra, encuadra, giroCamara, pxPorCm, rayo } from '../engine/camara'
import { comun } from '../engine/pixelMaterial'
import { post } from '../engine/pipeline'
import { explosion, vivas } from '../engine/poses'
import { pintaNombre } from '../models/calcos'
import { geometria } from '../models/consola'
import type { PiezaId } from '../parts'
import { flecha, garra, herramienta, siluetas } from '../scene/Extras'
import { mundo } from '../scene/Mundo'
import { guardaStickers } from '../scene/Stickers'
import { materiales } from '../scene/Piezas'
import { estado, reducido } from '../store'
import { LED, LED_APAGADO, tonoFrente } from '../tonos'
import { hex } from '../engine/pixelMaterial'

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
/** Altura a la que flota la consola terminada, y dónde la espera el gato. */
export const ALTURA = 5.2, EN_PASTO = { x: 1.6, z: -10.6 }
export const alto = () => innerWidth < innerHeight
/** Toma que deja libre la franja de abajo, donde va la interfaz. */
export const mide = (w: number, h: number, abajo = 0.25) => alto() ? { w: w * 0.86, h, abajo: abajo + 0.01 } : { w, h, abajo }
/** Orientación de frente a la cámara en su toma normal. */
export const deFrente = (inclina = 0) => giroCamara().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(inclina, 0, 0)))
export function sacude(n = 1, veces = 3) { if (reducido) return; let i = 0; const f = () => { post.uSacude.value.set(i % 2 ? n : -n, i % 3 ? -n : n); if (++i <= veces) setTimeout(f, 45); else post.uSacude.value.set(0, 0) }; f() }
export function led(si: boolean) { const m = materiales.lente; if (m) (si ? LED : LED_APAGADO).forEach((c, j) => (m.uniforms.uPal.value as THREE.Vector3[])[8 + j].copy(hex(c))) }

export function base() {
  gsap.killTweensOf([mundo, post.uNoche, comun.uClaro, explosion, camara]); siluetas.lista = []; flecha.id = null; flecha.plana = false; herramienta.visible = false; garra.visible = false; guardaStickers(); centra(); camara.zoom = 1
  estado().set({ ocupado: false, rotulo: null, ensena: false, partida: null, tarjeta: null })
  const s = estado(); pintaNombre(s.etapa === 'revelar' || s.retoque ? s.nombre : '', tonoFrente(s.diseno)[3])
}
export { encuadra }

const ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), caja = new THREE.Box3(), hit = new THREE.Vector3(), r2 = new THREE.Ray()
export type Toque = { id: PiezaId; p: THREE.Vector3; d: number }
/** Pieza bajo el puntero, con un margen generoso. Si es `justo`, las piezas grandes no se agrandan: alrededor queda lugar para mover la vista. `p` va en coordenadas de la pieza. */
export function bajoPuntero(x: number, y: number, ids: PiezaId[], margen = 12, justo = false): Toque | null {
  rayo(x, y, ray); let mejor: Toque | null = null; const cm = pxPorCm()
  for (const id of ids) {
    const o = vivas[id].obj; if (!o || !o.visible) continue
    inv.copy(o.matrixWorld).invert(); r2.copy(ray.ray).applyMatrix4(inv); caja.copy(geometria(id).boundingBox!); caja.getSize(hit); const e = (hit.x + hit.y + hit.z - Math.min(hit.x, hit.y, hit.z) - Math.max(hit.x, hit.y, hit.z)) * vivas[id].escala * cm / 2; caja.expandByScalar((justo ? Math.max(Math.min(margen, 2), Math.min(margen, margen + 10 - e)) : margen) / cm)
    if (r2.intersectBox(caja, hit)) { const p = hit.clone(), d = hit.applyMatrix4(o.matrixWorld).distanceTo(ray.ray.origin); if (!mejor || d < mejor.d) mejor = { id, p, d } }
  }
  return mejor
}
const plano = new THREE.Plane()
/** Punto donde el puntero cruza un plano horizontal. */
export function enPlano(x: number, y: number, alto: number, r = new THREE.Vector3()) { rayo(x, y, ray); plano.set(V(0, 1, 0), -alto); return ray.ray.intersectPlane(plano, r) }
export const haciaCamara = (n: number) => cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(-n)
