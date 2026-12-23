import * as THREE from 'three'
import gsap from 'gsap'
import { suena, vibra } from '../audio'
import { encuadra } from '../engine/camara'
import { sprites } from '../engine/sprites'
import { cuchillo, TRAMOS } from '../scene/Cortacarton'
import { tuerca } from '../scene/Extras'
import { CAJA, regalo } from '../scene/Regalo'
import { reducido, t as tx } from '../store'
import { enPlano, mide, sacude, V } from './comun'
import { dice, espera, vigente } from './dialogo'

/* EL CORTACARTÓN: sin papel, la caja se pone de lado y la cinta queda horizontal. Se toma el cortacartón
   (o se aprieta cualquier parte de la caja) y se arrastra por la cinta. Lo cortado queda cortado. */
const TAPA = CAJA.y - 0.03, L = CAJA.z, RAPIDEZ = 30
const FILO = base3(V(0.12, 0.74, -0.66)), PLANO = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0.16, 0, -0.987), V(-0.987, 0, -0.16), V(0, 1, 0)))
const REPOSO = V(3.1, TAPA + 0.45, 4)
/** Orientación con el mango hacia `x`, el lado plano hacia quien mira y el filo hacia abajo. */
function base3(x: THREE.Vector3) { const a = x.normalize(), y = V(0, 1, 0).addScaledVector(a, -a.y).normalize(), z = a.clone().cross(y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, y, z)) }

let fase: 'no' | 'llega' | 'listo' = 'no', donde: 'mesa' | 'aire' | 'cinta' = 'mesa', sujeto = false, meta = 0, avisado = false, fin: () => void = () => {}, avance: (k: number) => void = () => {}
const mano = V(0, 0, 0), p = V(0, 0, 0)
export const cortando = () => fase !== 'no'
const listos = () => cuchillo.tramos.filter(Boolean).length
/** Punto de la pantalla en coordenadas de la caja, a la altura de la cinta. */
function enCaja(x: number, y: number) { const o = regalo.obj; if (!o || !enPlano(x, y, TAPA, p)) return null; return o.worldToLocal(p) }
const mundo = (v: THREE.Vector3) => regalo.obj ? regalo.obj.localToWorld(v.clone()) : v.clone()

const cajon = new THREE.Box3(V(-CAJA.x - 1, 0, -L - 1), V(CAJA.x + 1, CAJA.y + 2.5, L + 1)), inv = new THREE.Matrix4(), r2 = new THREE.Ray()
/** La caja está girada: se mide en sus propias coordenadas. */
export function sobreCaja(r: THREE.Ray) { return !!regalo.obj && r2.copy(r).applyMatrix4(inv.copy(regalo.obj.matrixWorld).invert()).intersectsBox(cajon) }

export function limpiaCorte() { fase = 'no'; sujeto = false; donde = 'mesa'; gsap.killTweensOf([cuchillo, cuchillo.p]); Object.assign(cuchillo, { visible: false, hoja: 0, tramos: [], guia: false }) }
export async function iniciaCorte(t: number, alAvanzar: (k: number) => void, alTerminar: () => void) {
  const d = reducido ? 0.01 : 1; limpiaCorte(); fase = 'llega'; avance = alAvanzar; fin = alTerminar; avisado = false; cuchillo.tramos = Array(TRAMOS).fill(false)
  await espera(0.7 * d); if (!vigente(t)) return
  // la caja salta y gira; la cámara se acerca y mira más desde arriba
  gsap.killTweensOf(regalo.giro); gsap.to(regalo.giro, { x: 0, y: -Math.PI / 4, z: 0, duration: 0.5 * d, ease: 'power2.inOut' }); gsap.to(regalo, { alto: 2.4, duration: 0.25 * d, yoyo: true, repeat: 1, ease: 'power2.out' }); suena.voltea()
  encuadra({ x: 0, z: 0, y: 6, el: 42, ...mide(26, 17) }, 0.9 * d); await espera(0.5 * d); if (!vigente(t)) return; suena.golpe(0); sacude(1, 3)
  // Tuerca lo lanza: da vueltas en el aire y cae sobre la caja
  const a = regalo.obj!.worldToLocal(V(tuerca.x, 6, tuerca.z)), k = { t: 0 }, g = new THREE.Quaternion(); if (!reducido) gsap.fromTo(tuerca, { salto: 0 }, { salto: 1.6, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' })
  cuchillo.visible = true; suena.salta(); await new Promise<void>(r => gsap.to(k, { t: 1, duration: 0.62 * d, ease: 'none', onUpdate: () => { cuchillo.p.lerpVectors(a, REPOSO, k.t); cuchillo.p.y += Math.sin(k.t * Math.PI) * 5; cuchillo.q.copy(PLANO).multiply(g.setFromAxisAngle(V(0, 0, 1), (1 - k.t) * -Math.PI * 4)) }, onComplete: r })); if (!vigente(t)) return
  suena.choca(); sacude(1, 2); vibra(20); cuchillo.p.copy(REPOSO); cuchillo.q.copy(PLANO); fase = 'listo'; cuchillo.guia = true; tuerca.mira.copy(mundo(REPOSO)); dice(tx('corta')); invita()
}
function invita() { if (reducido || donde !== 'mesa' || sujeto) return; gsap.killTweensOf(cuchillo.p); gsap.fromTo(cuchillo.p, { y: REPOSO.y }, { y: REPOSO.y + 0.8, duration: 0.16, yoyo: true, repeat: 3, repeatDelay: 0.02, ease: 'sine.out', delay: 0.5, onComplete: () => { if (!sujeto && fase === 'listo' && donde === 'mesa') gsap.delayedCall(2.6, invita) } }) }

/** Se toma tocando el cortacartón o cualquier parte de la caja. */
export function agarraCorte(x: number, y: number) {
  if (fase !== 'listo') return; sujeto = true; gsap.killTweensOf(cuchillo.p); suena.toma(); vibra(8); if (cuchillo.hoja < 1) { suena.gira(1); gsap.to(cuchillo, { hoja: 1, duration: 0.12 }) } mueveCorte(x, y)
}
export function mueveCorte(x: number, y: number) {
  const m = enCaja(x, y); if (!m || !sujeto || fase !== 'listo') return; mano.copy(m)
  if (Math.abs(m.x) < (donde === 'cinta' ? 4.5 : 2.3) && Math.abs(m.z) < L + 3) { if (donde !== 'cinta') { donde = 'cinta'; suena.iman() } meta = Math.max(-L, Math.min(L, m.z)) } else donde = 'aire'
}
export function sueltaCorte() {
  if (!sujeto) return; sujeto = false; if (donde === 'aire') { donde = 'mesa'; gsap.to(cuchillo, { hoja: 0, duration: 0.2 }) }
  if (!avisado && listos() > TRAMOS * 0.3) gsap.delayedCall(0.6, () => { if (fase === 'listo' && !sujeto) { avisado = true; dice(tx('cortaMas')) } })
}
/** Con el teclado, cada toque corta un octavo de la cinta. */
export function avanzaCorte() {
  if (fase !== 'listo') return; gsap.killTweensOf(cuchillo.p); cuchillo.hoja = 1; const i = cuchillo.tramos.lastIndexOf(false); if (i < 0) return
  if (donde !== 'cinta') { donde = 'cinta'; cuchillo.p.set(0, TAPA, zDe(i) + L / TRAMOS) } meta = Math.max(-L, zDe(i) - (2 * L) / 8)
}
const zDe = (i: number) => -L + ((i + 0.5) * 2 * L) / TRAMOS
function corta(a: number, b: number) {
  const lo = Math.min(a, b) - L / TRAMOS, hi = Math.max(a, b) + L / TRAMOS; let n = 0
  for (let i = 0; i < TRAMOS; i++) if (!cuchillo.tramos[i] && zDe(i) >= lo && zDe(i) <= hi) { cuchillo.tramos[i] = true; n++ }
  if (!n) return; const k = listos() / TRAMOS; suena.corta(k); vibra(7); avance(k); sprites.lanza('polvo', mundo(cuchillo.p), 2 + n, { colores: ['#fff6d8', '#e6bd7e', '#bd8653'], fuerza: 5, sube: 6, vida: 0.5, radio: 0.3 })
  if (k > 0.94) termina()
}
function termina() {
  fase = 'llega'; sujeto = false; cuchillo.tramos.fill(true); cuchillo.guia = false; avance(1); suena.gira(0); sacude(1, 2)
  const p0 = cuchillo.p.clone(), q0 = cuchillo.q.clone(), k = { t: 0 }, g = new THREE.Quaternion(), a = regalo.obj!.worldToLocal(V(tuerca.x, 5, tuerca.z)) // vuelve donde Tuerca
  gsap.to(cuchillo, { hoja: 0, duration: 0.12 }); gsap.to(k, { t: 1, duration: reducido ? 0.01 : 0.55, ease: 'power1.in', onUpdate: () => { cuchillo.p.lerpVectors(p0, a, k.t); cuchillo.p.y += Math.sin(k.t * Math.PI) * 5; cuchillo.q.copy(q0).multiply(g.setFromAxisAngle(V(0, 0, 1), k.t * Math.PI * 3)) }, onComplete: () => { cuchillo.visible = false } })
  fase = 'no'; fin()
}
export function cuadroCorte(dt: number) {
  if (fase !== 'listo') return; const c = cuchillo, k = 1 - Math.exp(-dt * 20)
  if (donde === 'cinta') {
    c.q.slerp(FILO, k); const lejos = Math.hypot(c.p.x, c.p.y - TAPA)
    if (lejos > 0.35) { c.p.lerp(p.set(0, TAPA, meta), k); return } // baja hasta la cinta antes de cortar
    const z0 = c.p.z, d = meta - z0, z = Math.abs(d) < RAPIDEZ * dt ? meta : z0 + Math.sign(d) * RAPIDEZ * dt; c.p.set(0, TAPA, z); corta(z0, z)
  } else if (donde === 'aire') { c.q.slerp(FILO, k); c.p.lerp(p.set(mano.x, TAPA + 1, mano.z), k) }
  else if (!gsap.isTweening(c.p)) { c.q.slerp(PLANO, k); c.p.lerp(REPOSO, k) }
  if (donde !== 'mesa') tuerca.mira.copy(mundo(c.p))
}
