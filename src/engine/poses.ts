import * as THREE from 'three'
import gsap from 'gsap'
import { PIEZA, PIEZAS, POLO, type PiezaId } from '../parts'
import { DIFICULTAD as D } from '../config'
import { geometria } from '../models/consola'

/* Cada pieza vive en un marco (mesa, mitad frontal, mitad trasera, consola flotante)
   y mezcla su posición libre con la de ensamblaje. Así una pieza encajada sigue a su mitad
   cuando se da vuelta, y la misma lógica sirve para armar, explotar y revelar. */
export type Marco = 'mundo' | 'frente' | 'atras' | 'heroe'
export const marcos: Record<Marco, { p: THREE.Vector3; q: THREE.Quaternion; s: number }> = {
  mundo: { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }, frente: { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 },
  atras: { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }, heroe: { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 },
}
export type Viva = {
  marco: Marco; p: THREE.Vector3; q: THREE.Quaternion; mezcla: number
  /** Tornillo: 1 afuera, 0 a fondo. */ sale: number
  /** Botón apretado. */ aprieta: number
  /** Cartucho: distancia por deslizar. */ desliza: number
  /** Salto extra hacia arriba durante un viaje. */ arco: number
  /** Pilas: medias vueltas. */ giro: number
  /** Pila al revés: cuánto queda levantada. */ chueca: number
  escala: number; visible: boolean
  /** El enchufe del cable cuelga de la placa principal hasta que se conecta. */ cuelga: boolean
  obj: THREE.Object3D | null
}
export const vivas = Object.fromEntries(PIEZAS.map(p => [p.id, {
  marco: 'heroe', p: new THREE.Vector3(), q: new THREE.Quaternion(), mezcla: 1, sale: 0, aprieta: 0, desliza: 0, arco: 0, giro: 0, chueca: 0, escala: 1, visible: true, cuelga: false, obj: null,
} satisfies Viva as Viva])) as Record<PiezaId, Viva>

export const explosion = { v: 0 }
export const ARRIBA = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
export const ABAJO = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI).multiply(ARRIBA)
const Z = new THREE.Vector3(0, 0, 1)
const X = new THREE.Vector3(1, 0, 0)
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _c = new THREE.Vector3()
/** Dónde queda la punta suelta del cable, medida desde la placa principal. */
export const colgado = { v: new THREE.Vector3(-5.3, -0.9, 0.5) }
export const COLGADO = { afuera: new THREE.Vector3(-5.3, -0.9, 0.5), adentro: new THREE.Vector3(-2.2, -2.6, 0.5) }

/** Posición de ensamblaje, en coordenadas de la consola. */
export function local(id: PiezaId, v: Viva, p: THREE.Vector3, q: THREE.Quaternion) {
  const d = PIEZA[id]
  const e = explosion.v
  p.set(d.final[0] + d.explota[0] * e, d.final[1] + d.explota[1] * e + v.desliza, d.final[2] + d.explota[2] * e - v.sale * 0.95 - v.aprieta * 0.2)
  if (d.tornillo) q.setFromAxisAngle(Z, -v.sale * Math.PI * 2 * D.vueltasTornillo)
  else if (POLO[id] !== undefined) { // la pila al revés choca con el resorte: queda levantada de un lado
    q.setFromAxisAngle(Z, v.giro * Math.PI); if (v.chueca) { p.z -= 0.34 * v.chueca * (1 - e); q.premultiply(_q.setFromAxisAngle(X, (POLO[id] ? 1 : -1) * 0.13 * v.chueca * (1 - e))) }
  } else q.identity()
}
/** Posición sobre la mesa. */
export function mesa(id: PiezaId, p: THREE.Vector3, q: THREE.Quaternion) {
  const m = PIEZA[id].mesa
  q.copy(m.cara === 'frente' ? ARRIBA : ABAJO).premultiply(_q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(m.giro)))
  const b = geometria(id).boundingBox!
  p.set(m.x, 0.06 + (m.cara === 'frente' ? -b.min.z : b.max.z), m.z)
  if (PIEZA[id].tornillo) p.y = 0.06 + b.max.z // de pie, con la cabeza arriba
  if (POLO[id] !== undefined) q.multiply(_q.setFromAxisAngle(Z, vivas[id].giro * Math.PI))
}

export function pose(id: PiezaId, P: THREE.Vector3, Q: THREE.Quaternion) {
  const v = vivas[id], m = marcos[v.marco]
  if (v.cuelga) { pose('placaPrincipal', P, Q); P.add(_c.copy(colgado.v).multiplyScalar(vivas.placaPrincipal.escala).applyQuaternion(Q)); return }
  local(id, v, P, Q)
  if (v.mezcla < 1) { P.lerp(_v.copy(v.p), 1 - v.mezcla); Q.slerp(v.q, 1 - v.mezcla) }
  P.multiplyScalar(m.s).applyQuaternion(m.q).add(m.p); P.y += v.arco
  Q.premultiply(m.q)
}
/** Viaje en curso de cada pieza: al soltarla se cancela, para que uno viejo no la mueva ni la esconda. */
const viajes: Partial<Record<PiezaId, gsap.core.Tween>> = {}
/** Cambia de marco sin que la pieza se mueva en pantalla; queda libre (mezcla 0). */
export function suelta(id: PiezaId, marco: Marco) {
  const v = vivas[id], P = new THREE.Vector3(), Q = new THREE.Quaternion()
  viajes[id]?.kill(); gsap.killTweensOf(v); pose(id, P, Q); v.arco = 0
  const m = marcos[marco]; _q.copy(m.q).invert()
  v.p.copy(P).sub(m.p).applyQuaternion(_q).divideScalar(m.s); v.q.copy(_q).multiply(Q); v.marco = marco; v.mezcla = 0; v.cuelga = false
}
/** Lleva la pieza a su lugar de ensamblaje dentro del marco. */
export function encaja(id: PiezaId, marco: Marco, dur = 0.35, o: { arco?: number; delay?: number; ease?: string; fin?: () => void } = {}) {
  suelta(id, marco); const v = vivas[id]
  gsap.to(v, { mezcla: 1, duration: dur, delay: o.delay ?? 0, ease: o.ease ?? 'power2.inOut', onComplete: o.fin })
  if (o.arco) gsap.to(v, { arco: o.arco, duration: dur / 2, delay: o.delay ?? 0, ease: 'sine.out', yoyo: true, repeat: 1 })
}
/** Lleva la pieza a un lugar libre del mundo. */
export function viaja(id: PiezaId, p: THREE.Vector3, q: THREE.Quaternion, dur = 0.5, o: { arco?: number; delay?: number; ease?: string; fin?: () => void } = {}) {
  suelta(id, 'mundo'); const v = vivas[id], p0 = v.p.clone(), q0 = v.q.clone(), k = { t: 0 }
  viajes[id] = gsap.to(k, { t: 1, duration: dur, delay: o.delay ?? 0, ease: o.ease ?? 'power2.inOut', onUpdate: () => { if (v.marco !== 'mundo') return; v.p.lerpVectors(p0, p, k.t); v.q.slerpQuaternions(q0, q, k.t) }, onComplete: o.fin })
  if (o.arco) gsap.to(v, { arco: o.arco, duration: dur / 2, delay: o.delay ?? 0, ease: 'sine.out', yoyo: true, repeat: 1 })
}
export function aLaMesa(id: PiezaId, dur = 0.5, o: { arco?: number; delay?: number; ease?: string; fin?: () => void } = {}) {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(); mesa(id, p, q); viaja(id, p, q, dur, o)
}
export function ponEnMesa(id: PiezaId) { const v = vivas[id]; viajes[id]?.kill(); gsap.killTweensOf(v); v.marco = 'mundo'; v.mezcla = 0; v.cuelga = false; v.arco = 0; v.sale = PIEZA[id].tornillo ? 1 : 0; v.desliza = 0; v.chueca = 0; mesa(id, v.p, v.q) }
export function ponEn(id: PiezaId, marco: Marco) { const v = vivas[id]; viajes[id]?.kill(); gsap.killTweensOf(v); v.marco = marco; v.mezcla = 1; v.cuelga = false; v.arco = 0; v.sale = 0; v.desliza = 0; v.chueca = 0 }
/** Mueve un marco completo. */
const enCurso: Partial<Record<Marco, gsap.core.Tween>> = {}
/** Deja un marco donde va, a medio camino. */
export const frenaMarco = (m: Marco) => { enCurso[m]?.kill() }
export function mueveMarco(m: Marco, p: THREE.Vector3, q: THREE.Quaternion, dur: number, o: { alto?: number; ease?: string; delay?: number; s?: number; fin?: () => void } = {}) {
  const k = marcos[m], p0 = k.p.clone(), q0 = k.q.clone(), s0 = k.s, a = { t: 0 }
  gsap.killTweensOf(k); enCurso[m]?.kill()
  enCurso[m] = gsap.to(a, { t: 1, duration: Math.max(dur, 0.001), delay: o.delay ?? 0, ease: o.ease ?? 'power2.inOut', onComplete: o.fin, onUpdate: () => {
    k.p.lerpVectors(p0, p, a.t); k.p.y += Math.sin(a.t * Math.PI) * (o.alto ?? 0); k.q.slerpQuaternions(q0, q, a.t); k.s = s0 + ((o.s ?? 1) - s0) * a.t
  } })
}

export function aplica() {
  for (const { id } of PIEZAS) {
    const v = vivas[id]; if (!v.obj) continue
    v.obj.visible = v.visible && v.escala > 0.01
    if (!v.obj.visible) continue
    pose(id, v.obj.position, v.obj.quaternion)
    v.obj.scale.setScalar(v.escala * marcos[v.marco].s)
    v.obj.updateMatrixWorld()
  }
}
