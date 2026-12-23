import * as THREE from 'three'
import gsap from 'gsap'
import { suena, vibra } from '../audio'
import { centra, encuadra, giroCamara } from '../engine/camara'
import { comun } from '../engine/pixelMaterial'
import { medida } from '../engine/medida'
import { post } from '../engine/pipeline'
import { ABAJO, ARRIBA, explosion, marcos, ponEn, viaja, vivas } from '../engine/poses'
import { sprites } from '../engine/sprites'
import { geometria } from '../models/consola'
import { apagada } from '../models/pantalla'
import { ORDEN, PIEZAS, RANURA, RANURAS, type PiezaId, type Ranura } from '../parts'
import { EN_MESA, garra, tuerca } from '../scene/Extras'
import { mundo } from '../scene/Mundo'
import { regalo } from '../scene/Regalo'
import { estado, reducido } from '../store'
import { base as sinMarca, esTranslucido, tonoPantalla, type Diseno } from '../tonos'
import { bajoPuntero, base, led, V } from './comun'
import { iniciaArmar } from './armar'
import { calla, nuevoTurno, vigente } from './dialogo'
import { iniciaRevelar } from './revelar'

/* LOS COLORES, PIEZA POR PIEZA. Una grúa levanta una pieza y la cuelga de frente, grande,
   al centro. Las flechas la devuelven a la mesa y traen la siguiente. */
type Muestra = { x: number; z: number; e: number; cara: 'frente' | 'atras'; r: Ranura }
const MUESTRA = new Map<PiezaId, Muestra>(RANURAS.flatMap(r => r.piezas.map(p => [p.id, { ...p, r: r.id }] as const)))
const EXPUESTAS = [...MUESTRA.keys()]
const FOCO = V(0.4, 0.6, 0.4), EL = 60
/** Orientación de una pieza que mira a la cámara, y sus ejes en pantalla. */
const FRENTE = giroCamara(0, EL), DORSO = FRENTE.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI))
const SUBE = V(0, 1, 0).applyQuaternion(FRENTE), HACIA = V(0, 0, 1).applyQuaternion(FRENTE)
/** Lugar donde cuelga la pieza: delante de todo lo que hay en la mesa. */
const CUELGA = FOCO.clone().addScaledVector(HACIA, 11).addScaledVector(SUBE, -0.7)
/** El gato opera la grúa desde la esquina. */
const PUESTO = { x: -14.4, z: 9.4 }

let lista = false, enGarra: PiezaId | null = null, agarrada = false, ancho = 0, largo = 0, tapado = 0, cuadros = 0
const alza = Object.fromEntries(EXPUESTAS.map(id => [id, { t: 0, pop: 0, gx: 0, gy: 0 }])) as Record<PiezaId, { t: number; pop: number; gx: number; gy: number }>
const paso = { k: 1 }, desde = V(0, 0, 0), punta = V(0, 0, 0), antes = V(0, 0, 0)
const vaiven = { a: 0, v: 0, vx: 0 }, giro = { x: 0, y: 0, mx: 0, my: 0, vx: 0, vy: 0, mano: false }
const P = V(0, 0, 0), Q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), u = V(0, 0, 0), eu = new THREE.Euler()

/* Las piezas chicas cuelgan más ampliadas que las grandes. */
const caja = (id: PiezaId) => geometria(id).boundingBox!
const escalaEn = (id: PiezaId) => { const b = caja(id), t = Math.max((b.max.x - b.min.x) * 1.12, b.max.y - b.min.y); return (4.9 * t ** 0.355) / t }
function casa(id: PiezaId, p: THREE.Vector3, q: THREE.Quaternion) { const m = MUESTRA.get(id)!, b = caja(id); p.set(m.x, 0.08 + (m.cara === 'frente' ? -b.min.z : b.max.z) * m.e, m.z); q.copy(m.cara === 'frente' ? ARRIBA : ABAJO) }
/** Dónde está, a lo ancho, el punto más alto de una pieza: las que van inclinadas no lo tienen al centro. */
const cumbres = new Map<PiezaId, number>()
function cumbre(id: PiezaId) {
  let x = cumbres.get(id); if (x !== undefined) return x; const p = geometria(id).attributes.position, alto = caja(id).max.y - 0.06; let a = Infinity, z = -Infinity
  for (let i = 0; i < p.count; i++) if (p.getY(i) > alto) { a = Math.min(a, p.getX(i)); z = Math.max(z, p.getX(i)) }
  x = (a + z) / 2; cumbres.set(id, x); return x
}
/** Punto de donde la toma la pinza: el borde de arriba. */
const borde = (id: PiezaId, p: THREE.Vector3) => { const v = vivas[id], b = caja(id); return p.set(cumbre(id), b.max.y, (b.max.z + b.min.z) / 2).multiplyScalar(v.escala).applyQuaternion(v.q).add(v.p) }

/** Parte de la pantalla que tapa el panel. */
const franja = () => { const e = document.querySelector('.panel.elegir'); return e ? Math.min(0.56, (innerHeight - e.getBoundingClientRect().top) / innerHeight) : innerWidth < 720 ? 0.46 : 0.28 }
function toma(d: number) {
  ancho = innerWidth; largo = innerHeight; const abajo = tapado = franja(), chica = ancho < 720, w = chica ? 14.4 : 42.6, h = chica ? 19 : 20.6
  encuadra({ x: FOCO.x, y: FOCO.y, z: FOCO.z, az: 0, el: EL, lado: 0, w, h, abajo }, d)
  const ppu = Math.min(medida.w / w, (medida.h * (1 - abajo)) / h) * medida.factor / medida.dpr, r = document.documentElement.style
  r.setProperty('--lado', `${Math.round(Math.min(ancho / 2 - 34, ppu * 5.8))}px`); r.setProperty('--medio', `${Math.round((largo * (1 - abajo)) / 2)}px`)
}

export function iniciaElegir(anim = true) {
  const t = nuevoTurno(), s = estado(); s.set({ etapa: 'elegir', fin: 'sube', explota: 0, previo: null, ...(anim ? { ranura: 'frente' as Ranura } : {}) }); base(); calla(); regalo.visible = false; lista = false; enGarra = null; agarrada = false
  apagada(tonoPantalla(s.diseno)); led(false); const d = anim && !reducido ? 1.1 : 0
  gsap.to(post.uNoche, { value: 0, duration: d * 0.8, ease: 'none' }); gsap.to(mundo, { mesa: 0, duration: d * 0.8, ease: 'none' }); mundo.adornos = 1; mundo.bandejas = 1; gsap.to(comun.uClaro, { value: 0, duration: d }); suena.noche(false)
  gsap.killTweensOf(tuerca); if (d) gsap.to(tuerca, { ...PUESTO, duration: 0.5, ease: 'power1.inOut' }); else Object.assign(tuerca, PUESTO); Object.assign(tuerca, { y: EN_MESA.y, visible: true, curioso: true }); tuerca.mira.copy(CUELGA)
  garra.visible = false; garra.abre = 1; garra.q.copy(FRENTE); punta.copy(CUELGA).addScaledVector(SUBE, 24); garra.p.copy(punta); Object.assign(vaiven, { a: 0, v: 0, vx: 0 }); Object.assign(giro, { x: 0, y: 0, mx: 0, my: 0, vx: 0, vy: 0, mano: false })
  PIEZAS.forEach((p, i) => {
    const v = vivas[p.id], m = MUESTRA.get(p.id); if (v.marco !== 'heroe') ponEn(p.id, 'heroe'); if (!d) v.escala = m ? m.e : 0; v.visible = true; gsap.killTweensOf(v)
    if (!m) { viaja(p.id, V(v.obj?.position.x ?? 0, -4, v.obj?.position.z ?? 0), v.obj?.quaternion.clone() ?? ARRIBA, d * 0.7 || 0.01, { fin: () => { v.visible = false } }); gsap.to(v, { escala: 0.01, duration: d * 0.6 }); return }
    gsap.killTweensOf(alza[p.id]); alza[p.id].t = 0; alza[p.id].pop = 0; casa(p.id, P, Q)
    viaja(p.id, P.clone(), Q.clone(), d * 0.75 || 0.01, { arco: d ? 3 : 0, delay: d * 0.2 + (d ? i * 0.02 : 0) }); gsap.to(v, { escala: m.e, duration: d * 0.8 || 0.01, delay: d * 0.2 })
  })
  toma(d); setTimeout(() => { if (vigente(t)) { lista = true; explosion.v = 0; marcos.heroe.s = 1; garra.visible = true; toma(0.3); levanta(RANURA[estado().ranura].piezas[0].id) } }, d * 1000 + 420)
}

/** La pinza suelta lo que lleva, baja a buscar otra pieza y la cuelga al centro. */
function levanta(id: PiezaId) {
  if (enGarra === id) return; const d = reducido ? 0.01 : 1; if (enGarra) Object.assign(alza[enGarra], { gx: giro.x, gy: giro.y }); enGarra = id; agarrada = false
  for (const k of EXPUESTAS) if (k !== id && (alza[k].t > 0 || gsap.isTweening(alza[k]))) { gsap.killTweensOf(alza[k]); gsap.to(alza[k], { t: 0, duration: 0.3 * d, ease: 'power2.in' }) }
  Object.assign(giro, { x: 0, y: 0, mx: 0, my: 0, vx: 0, vy: 0 }); centra(); desde.copy(punta); gsap.killTweensOf([paso, garra, alza[id]]); paso.k = 0; const t = alza[id].t; if (t > 0) gsap.to(alza[id], { t: 0, duration: 0.15 * d })
  gsap.to(garra, { abre: 1, duration: 0.08 * d })
  gsap.to(paso, { k: 1, duration: 0.24 * d, ease: 'power2.inOut', onComplete: () => {
    if (enGarra !== id) return; agarrada = true; suena.toma(); vibra(8); gsap.killTweensOf(alza[id]); gsap.to(garra, { abre: 0, duration: 0.08 * d }); gsap.to(alza[id], { t: 1, duration: 0.42 * d, delay: 0.05 * d, ease: 'power2.out' })
  } })
}
export function eligeRanura(r: Ranura) {
  if (estado().rotulo) estado().set({ rotulo: null })
  if (estado().ranura === r) { empuja(); return } suena.menu(); estado().set({ ranura: r }); if (lista) levanta(RANURA[r].piezas[0].id)
}
/** Pasa a la pieza anterior o a la siguiente. En los extremos la pieza se menea y no sigue. */
export function pasaRanura(d: number) { const i = ORDEN.indexOf(estado().ranura) + d; if (i < 0 || i >= ORDEN.length) { suena.choca(); empuja(d); return } eligeRanura(ORDEN[i]) }
export function sobreMuestra(x: number, y: number): Ranura | null { if (!lista) return null; const h = bajoPuntero(x, y, EXPUESTAS, 6); return h ? MUESTRA.get(h.id)!.r : null }
export function tocaMuestra(x: number, y: number) { const r = sobreMuestra(x, y); if (r) { eligeRanura(r); vibra(8) } }
/** Arrastrar gira la pieza que cuelga, para verla por todos lados. Queda como se deja hasta pasar a otra. */
export function giraMuestra(dx: number, dy: number) { giro.mx += dx * 0.011; giro.my = Math.max(-1.4, Math.min(1.4, giro.my + dy * 0.009)) }
export const tomaMuestra = () => { giro.mano = true; giro.vx = giro.vy = 0 }
export const sueltaMuestra = (vx: number, vy: number) => { giro.mano = false; giro.vx = vx; giro.vy = vy }
const empuja = (d = 1) => { if (!reducido) vaiven.v += 2.4 * d }

/* ---------- pintar ---------- */
function celebra(r: Ranura, color: string) {
  for (const { id } of RANURA[r].piezas) {
    const v = vivas[id], a = alza[id]; if (id === enGarra) { if (!reducido) { gsap.killTweensOf(a, 'pop'); gsap.fromTo(a, { pop: 0 }, { pop: 0.1, duration: 0.08, yoyo: true, repeat: 1, ease: 'sine.out' }); vaiven.v += Math.random() < 0.5 ? 0.7 : -0.7 } }
    else if (!reducido) { gsap.killTweensOf(v, 'arco'); gsap.fromTo(v, { arco: 0 }, { arco: 1.4, duration: 0.12, yoyo: true, repeat: 1, ease: 'sine.out' }) }
  }
  const p = enGarra && MUESTRA.get(enGarra)!.r === r ? vivas[enGarra].p.clone().addScaledVector(HACIA, 2) : V(RANURA[r].piezas[0].x, 2, RANURA[r].piezas[0].z)
  sprites.lanza('brillo', p, 10, { colores: ['#ffffff', color], fuerza: 9, sube: 5, radio: 3, g: 0, vida: 0.6 })
}
export function eligeColor(id: string) {
  const s = estado(), r = s.ranura, o = RANURA[r].opciones.find(k => k.id === id); if (!o) return
  s.pinta({ [r]: id + (RANURA[r].plastico && esTranslucido(s.diseno[r]) ? '*' : '') } as Partial<Diseno>); s.set({ previo: null }); suena.elige(); vibra(10); celebra(r, o.tono[0])
}
/** Con las flechas de arriba y abajo se recorren los colores. */
export function pasaColor(d: number) { const s = estado(), l = RANURA[s.ranura].opciones, i = l.findIndex(o => o.id === sinMarca(s.diseno[s.ranura])); eligeColor(l[(i + d + l.length) % l.length].id) }
export function eligeAcabado(translucido: boolean) { const s = estado(), r = s.ranura; if (!RANURA[r].plastico) return; s.pinta({ [r]: sinMarca(s.diseno[r]) + (translucido ? '*' : '') } as Partial<Diseno>); s.set({ previo: null }); suena.elige(); celebra(r, '#fff0a0') }
const saltan = (l: Ranura[], cada: number) => { if (!reducido) l.flatMap(r => RANURA[r].piezas).filter(p => p.id !== enGarra).forEach(({ id }, i) => { const v = vivas[id]; gsap.killTweensOf(v, 'arco'); gsap.fromTo(v, { arco: 0 }, { arco: 1.8, duration: 0.14, delay: i * cada, yoyo: true, repeat: 1, ease: 'sine.out' }) }) }
/** Copia el color de esta pieza a todas las de su grupo. */
export function usaEnGrupo() { const s = estado(), g = RANURA[s.ranura].grupo; if (!g) return; s.set({ previo: s.diseno }); s.pinta(Object.fromEntries(g.ids.map(k => [k, s.diseno[s.ranura]])) as Partial<Diseno>); suena.elige(); empuja(0.6); saltan(g.ids, 0.07) }
export function sorprende() {
  const de = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)], d: Record<string, string> = {}, casco = de(RANURA.frente.opciones).id + (Math.random() < 0.45 ? '*' : ''), teclas = de(RANURA.a.opciones).id, s = estado()
  for (const r of RANURAS) { let v = de(r.opciones).id; if (['atras', 'tapa'].includes(r.id) && Math.random() < 0.7) v = casco; else if (r.id === 'frente') v = casco; else if (['a', 'b', 'start', 'select'].includes(r.id) && Math.random() < 0.55) v = teclas; else if (r.plastico && Math.random() < 0.3) v += '*'; d[r.id] = v }
  s.set({ previo: s.previo ?? s.diseno }); s.pinta(d as Partial<Diseno>); suena.elige(); empuja(); saltan(ORDEN, 0.018)
  sprites.lanza('confeti', CUELGA.clone(), 30, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#b684f2'], fuerza: 16, sube: 13, radio: 8, vida: 1.2 })
}
export function deshace() { const s = estado(); if (!s.previo) return; s.pinta(s.previo); s.set({ previo: null }); suena.vuelve(); saltan(ORDEN, 0.012) }
export function terminaElegir() { suena.elige(); lista = false; enGarra = null; garra.visible = false; EXPUESTAS.forEach(id => gsap.killTweensOf(alza[id])); gsap.killTweensOf([paso, garra]); centra(); if (estado().retoque) void iniciaRevelar(false); else iniciaArmar(true) }

/* ---------- cada cuadro ---------- */
export function cuadroElegir(dt: number) {
  if (innerWidth !== ancho || innerHeight !== largo || (lista && ++cuadros % 12 === 0 && Math.abs(franja() - tapado) > 0.004)) toma(0.25)
  if (!lista) return
  // la pieza se mece con el tirón de la grúa y se calma sola
  const vx = dt > 0 ? (punta.x - antes.x) / dt : 0; vaiven.v += -(vx - vaiven.vx) * 0.055; vaiven.vx = vx; antes.copy(punta)
  vaiven.v += (-52 * vaiven.a - 6.8 * vaiven.v) * dt; vaiven.a = Math.max(-0.5, Math.min(0.5, vaiven.a + vaiven.v * dt)); if (reducido) vaiven.a = vaiven.v = 0
  if (!giro.mano && Math.hypot(giro.vx, giro.vy) > 3) { giraMuestra(giro.vx * dt, giro.vy * dt); const g = Math.exp(-dt * 3.6); giro.vx *= g; giro.vy *= g }
  const k = 1 - Math.exp(-dt * 26); giro.x += (giro.mx - giro.x) * k; giro.y += (giro.my - giro.y) * k
  for (const id of EXPUESTAS) {
    const a = alza[id], m = MUESTRA.get(id)!, v = vivas[id]; if (id !== enGarra && a.t === 0) { if (v.escala !== m.e) { casa(id, v.p, v.q); v.escala = m.e } continue }
    const g = escalaEn(id), b = caja(id), t = a.t; casa(id, P, Q); v.escala = (m.e + (g - m.e) * t) * (1 + a.pop)
    u.copy(CUELGA).addScaledVector(SUBE, -((b.max.y + b.min.y) / 2) * g); v.p.lerpVectors(P, u, t); v.p.y += Math.sin(t * Math.PI) * 1.2
    // de frente, con un cuarto de perfil para que se note el volumen
    const s = m.cara === 'frente' ? 1 : -1; q1.copy(m.cara === 'frente' ? FRENTE : DORSO).multiply(Q2.setFromEuler(eu.set((0.1 + (id === enGarra ? giro.y : a.gy)) * s + (id === 'tt1' ? -0.75 : 0), 0.2 + (id === enGarra ? giro.x : a.gx), 0, 'XYZ'))); v.q.slerpQuaternions(Q, q1, t)
    if (id === enGarra && vaiven.a) { borde(id, u); Q2.setFromAxisAngle(HACIA, vaiven.a * t); v.p.sub(u).applyQuaternion(Q2).add(u); v.q.premultiply(Q2) }
  }
  if (enGarra) { borde(enGarra, u); if (agarrada) punta.copy(u); else { punta.lerpVectors(desde, u, paso.k); punta.addScaledVector(SUBE, Math.sin(paso.k * Math.PI) * 2.4) } }
  garra.p.copy(punta).addScaledVector(HACIA, 1.4); garra.q.copy(FRENTE); if (enGarra && vaiven.a) garra.q.premultiply(Q2.setFromAxisAngle(HACIA, vaiven.a * 0.35))
  tuerca.mira.copy(punta)
}
