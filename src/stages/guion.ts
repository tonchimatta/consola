import * as THREE from 'three'
import gsap from 'gsap'
import { DIFICULTAD as D, FIRMA, MENSAJE, NOMBRE } from '../config'
import { suena, vibra } from '../audio'
import { aPantalla, cam, camara, encuadra, pxPorCm, rayo } from '../engine/camara'
import { medida } from '../engine/medida'
import { comun } from '../engine/pixelMaterial'
import { post } from '../engine/pipeline'
import { ABAJO, aLaMesa, ARRIBA, encaja, explosion, local, marcos, mueveMarco, ponEn, ponEnMesa, pose, suelta, viaja, vivas, type Viva } from '../engine/poses'
import { sprites } from '../engine/sprites'
import { etiquetaCalco, pintaEtiqueta, pintaNombre } from '../models/calcos'
import { geometria } from '../models/consola'
import { apagada, enciende, juego, planta, quiere, salta } from '../models/pantalla'
import { ORDEN_IDS, PASOS, PIEZA, PIEZAS, RANURA, ULTIMO_PASO, type PiezaId, type Ranura } from '../parts'
import { cable, herramienta, siluetas, tuerca } from '../scene/Extras'
import { mundo } from '../scene/Mundo'
import { materiales } from '../scene/Piezas'
import { CAJA, papeles, regalo, reiniciaRegalo, rompe } from '../scene/Regalo'
import { SUELO_Y } from '../scene/flora'
import { codifica, disponibles, estado, reducido } from '../store'
import { carcasaDe, tonoCartucho, tonoPantalla } from '../tonos'
import { calla, di, dice, espera, nuevoTurno, vigente } from './dialogo'

/** Tuerca, asomado al borde de la mesa. */ const EN_MESA = { x: -21.9, y: 1.9, z: -3.6, visible: true }
const TACTIL = matchMedia('(pointer: coarse)').matches
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), P2 = new THREE.Vector3()
const alto = () => innerWidth < innerHeight
const ANGOSTO = () => innerWidth < 720
/** Orientación de frente a la cámara. */
export function deFrente(inclina = 0) {
  const m = new THREE.Matrix4().extractRotation(cam.matrixWorld); return new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(inclina, 0, 0)))
}
function sacude(n = 1, veces = 3) { if (reducido) return; let i = 0; const f = () => { post.uSacude.value.set(i % 2 ? n : -n, i % 3 ? -n : n); if (++i <= veces) setTimeout(f, 45); else post.uSacude.value.set(0, 0) }; f() }
const colorear = (id: PiezaId, gris: boolean) => { const m = materiales[id]; if (m) m.uniforms.uGris.value = gris ? 1 : 0; if (id === 'cable') cable.gris = gris ? 1 : 0 }
function base() {
  gsap.killTweensOf([mundo, post.uNoche, comun.uClaro, explosion, camara]); siluetas.lista = []; herramienta.id = null
  estado().set({ tornillo: null, ocupado: false, pista: false, aviso: '' }); camara.zoom = 1
  const s = estado(); pintaNombre(s.etapa === 'revelar' ? s.nombre : '', carcasaDe(s.diseno, 'frente').tono[3])
}
const mide = (w: number, h: number) => alto() ? { w: w * 0.86, h, abajo: 0.26 } : { w, h, abajo: 0.25 }

/* =============================== 1. EL REGALO =============================== */
let barra = 0, nivel = 0, ultimo = 0, ritmo = 1, toques = 0, abriendo = false
const FRASES = ['', 'Se soltó la cinta. Hay otro papel debajo.', 'Y otro más. Sigue, vas a la mitad.', 'Queda uno. No pares.']
export function iniciaRegalo() {
  const t = nuevoTurno(); base(); estado().set({ etapa: 'regalo', barra: 0, puestas: [], paso: 1, limpio: false, retoque: false, fin: 'sube', explota: 0 })
  barra = 0; nivel = 0; ultimo = 0; toques = 0; abriendo = false; reiniciaRegalo()
  mundo.mesa = 0; post.uNoche.value = 0; comun.uFlor.value = 0; comun.uClaro.value = 0; explosion.v = 1
  marcos.heroe.p.set(0, 12, 0); marcos.heroe.q.copy(ARRIBA); marcos.heroe.s = 1
  PIEZAS.forEach(p => { ponEn(p.id, 'heroe'); vivas[p.id].visible = false; colorear(p.id, false) }); apagada(tonoPantalla(estado().diseno))
  Object.assign(tuerca, { ...EN_MESA, salto: 0 })
  Object.assign(camara, { x: 0, y: 0, z: 0, az: 45, el: 30, w: 66, h: 40, lado: 0 }); const m = mide(39, 21)
  encuadra({ y: 3.2, ...m }, reducido ? 0 : 1.8, 'power3.inOut')
  regalo.alto = 26; gsap.to(regalo, { alto: 0, duration: reducido ? 0.01 : 0.9, delay: reducido ? 0 : 0.9, ease: 'bounce.out', onComplete: () => { if (vigente(t)) { sacude(1, 4); suena.golpe(0) } } })
  dice('Llegó un paquete para ti. ' + (TACTIL ? 'Rómpelo a toques: mientras más rápido, mejor.' : 'Rómpelo a clics: mientras más rápido, mejor.'))
}
export function toca(donde?: THREE.Vector3) {
  if (abriendo || regalo.alto > 1) return
  const t = performance.now() / 1000, dt = t - ultimo; ultimo = t; toques++
  ritmo = dt < 1 ? ritmo * 0.6 + (1 / Math.max(dt, 0.06)) * 0.4 : 1
  barra = Math.min(1, barra + D.subidaPorToque * (0.6 + 0.4 * Math.min(ritmo / D.ritmoIdeal, 1)))
  suena.golpe(toques); vibra(8)
  const p = donde ?? V(CAJA.x * (Math.random() - 0.3), CAJA.y * 0.8, CAJA.z)
  sprites.lanza('papel', p, 2, { colores: papeles[Math.min(3, nivel)].colores, fuerza: 7, sube: 9, vida: 0.9, piso: 0.1 })
  sprites.lanza('confeti', p, 2, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff'], fuerza: 8, sube: 11, vida: 1.1, piso: 0.1 })
  if (!reducido) {
    const s = toques % 2 ? 1 : -1; gsap.killTweensOf(regalo.giro); gsap.killTweensOf(regalo, 'aplasta')
    regalo.giro.set((Math.random() - 0.5) * 0.08, s * 0.07, s * 0.06); gsap.to(regalo.giro, { x: 0, y: 0, z: 0, duration: 0.5, ease: 'elastic.out(1.2, 0.3)' })
    regalo.aplasta = 0.1; gsap.to(regalo, { aplasta: 0, duration: 0.45, ease: 'elastic.out(1.3, 0.35)' })
  }
  const n = Math.min(4, Math.floor(barra * 4 + 1e-6)); if (n > nivel) subeNivel(n); muestraBarra()
}
function muestraBarra() { const b = Math.floor(barra * 20 + 1e-6) / 20; if (estado().barra !== b) estado().set({ barra: b }); regalo.rasga = nivel < 4 ? 0.16 + (barra * 4 - nivel) * 0.42 : 0 }
function subeNivel(n: number) {
  nivel = n; suena.rasga(); sacude(1, 5); vibra(40); rompe(n - 1); regalo.capa = n
  if (n === 1) gsap.to(regalo, { cinta: 1, duration: 0.5 })
  if (n < 4) dice(FRASES[n]); else void abre()
}
async function abre() {
  const t = nuevoTurno(); abriendo = true; estado().set({ ocupado: true, barra: 1 }); calla(); await espera(0.5); if (!vigente(t)) return
  suena.abre(); gsap.to(regalo, { aplasta: 0.22, duration: 0.35, ease: 'power2.out' }); await espera(0.4); if (!vigente(t)) return
  gsap.to(regalo, { aplasta: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.3)' }); gsap.to(regalo, { tapas: 1, duration: 0.5, ease: 'back.out(2)' }); sacude(2, 7); vibra(120)
  sprites.lanza('confeti', V(0, 8, 0), 90, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#a4e05a', '#b684f2'], fuerza: 16, sube: 26, radio: 4, vida: 2.4, piso: 0.1 })
  sprites.lanza('brillo', V(0, 10, 0), 26, { colores: ['#ffffff', '#fff0a0'], fuerza: 12, sube: 14, radio: 5, vida: 1.2, g: 2 })
  vuelanPiezas(); encuadra({ x: 0, z: 0, y: 12.4, ...mide(28, 24.5) }, 1.5)
  gsap.to(post.uNoche, { value: 1, duration: 1.1, delay: 0.5, ease: 'none' }); gsap.to(regalo, { disuelve: 1, duration: 0.8, delay: 0.8, ease: 'none', onComplete: () => { regalo.visible = false } })
  suena.noche(true); await espera(2.3); if (!vigente(t)) return
  await di('Dos carcasas, treinta piezas y ningún manual.'); if (!vigente(t)) return
  await di('Yo soy Tuerca, a cargo de este taller. Te ayudo, pero las manos las pones tú.'); if (!vigente(t)) return
  await di('Primero elige los colores de tu consola.'); if (!vigente(t)) return
  iniciaElegir()
}
function vuelanPiezas() {
  const o = V(0, 5, 0).sub(marcos.heroe.p).applyQuaternion(marcos.heroe.q.clone().invert())
  PIEZAS.forEach((p, i) => {
    const v = vivas[p.id]; ponEn(p.id, 'heroe'); v.visible = true; v.mezcla = 0; v.p.copy(o); v.q.setFromEuler(new THREE.Euler(Math.random() * 5, Math.random() * 5, Math.random() * 5)); v.escala = 0.05
    const d = 0.1 + (i * 7) % 32 * 0.028; gsap.to(v, { mezcla: 1, duration: 1.15, delay: d, ease: 'back.out(1.25)', onStart: () => suena.vuela(i) }); gsap.to(v, { escala: 1, duration: 0.7, delay: d, ease: 'power2.out' })
  })
}
function cuadroRegalo(dt: number) {
  if (abriendo) return
  const t = performance.now() / 1000
  if (ultimo && t - ultimo > D.pausaAntesDeBajar) { barra = Math.max(nivel / 4, barra - (barra > 0.75 ? D.bajadaFinal : D.bajada) * dt); muestraBarra() }
}

/* =============================== 2. ELEGIR =============================== */
export const bandeja = { visible: false, salto: Array.from({ length: 10 }, () => ({ v: 0 })), pos: V(0, 0, 0), sobre: -1 }
/** Lugares de la consola de muestra y de la bandeja, según la forma de la pantalla. */
function lugares() { const a = alto(); return a ? { c: V(-4.6, 5.4, -4.6), b: V(7.2, 0.5, 7.2) } : { c: V(-6.4, 4.4, 6.4), b: V(6.9, 0.5, -6.9) } }
export function iniciaElegir(anim = true) {
  const t = nuevoTurno(); base(); const s = estado(); s.set({ etapa: 'elegir', fin: 'sube', explota: 0 }); regalo.visible = false; pintaNombre(s.retoque ? s.nombre : '', carcasaDe(s.diseno, 'frente').tono[3])
  apagada(tonoPantalla(s.diseno)); PIEZAS.forEach(p => { const v = vivas[p.id]; if (v.marco !== 'heroe' || v.mezcla < 1) ponEn(p.id, 'heroe'); v.visible = true; v.escala = 1; colorear(p.id, false) })
  const d = anim && !reducido ? 1.2 : 0, l = lugares(); bandeja.pos.copy(l.b); bandeja.visible = true
  gsap.to(post.uNoche, { value: 0, duration: d * 0.8, ease: 'none' }); gsap.to(mundo, { mesa: 0, duration: d * 0.8, ease: 'none' }); gsap.to(comun.uClaro, { value: 0, duration: d })
  Object.assign(tuerca, EN_MESA)
  encuadra({ x: 0, y: alto() ? 3 : 1.6, z: 0, az: 45, el: 30, lado: 0, ...(alto() ? mide(27, 35) : mide(38, 19)) }, d); suena.noche(false)
  mueveMarco('heroe', l.c, ARRIBA.clone(), d); gsap.to(explosion, { v: 0, duration: d, ease: 'power2.inOut' })
  setTimeout(() => { if (vigente(t)) eligeRanura(estado().ranura, true) }, d * 1000 + 30); calla()
}
export function eligeRanura(r: Ranura, callado = false) {
  if (!callado) suena.menu(); estado().set({ ranura: r }); const def = RANURA[r]; bandeja.sobre = -1
  const l = lugares(); mueveMarco('heroe', l.c, (def.vista === 'atras' ? ABAJO : ARRIBA).clone(), reducido ? 0 : 0.55, { alto: 1.5 })
  gsap.to(explosion, { v: def.vista === 'abierta' ? 0.62 : 0, duration: 0.6, ease: 'power2.inOut', overwrite: true })
  bandeja.salto.forEach((k, i) => { gsap.killTweensOf(k); k.v = reducido ? 0 : 5; gsap.to(k, { v: 0, duration: 0.45, delay: i * 0.035, ease: 'bounce.out' }) })
}
export function eligeOpcion(i: number) {
  const s = estado(), def = RANURA[s.ranura], o = def.opciones[i]; if (!o) return
  const c: Record<string, unknown> = { [def.id]: o.id }; if (def.id === 'frente') c.frenteT = !!o.translucido; if (def.id === 'atras') c.atrasT = !!o.translucido
  s.pinta(c); suena.elige(); vibra(10); const k = bandeja.salto[i]; gsap.killTweensOf(k); if (!reducido) gsap.fromTo(k, { v: 0 }, { v: 2, duration: 0.16, yoyo: true, repeat: 1, ease: 'sine.out' })
  sprites.lanza('brillo', marcos.heroe.p.clone().add(V(0, 2, 0)), 12, { colores: ['#ffffff', o.tono[0]], fuerza: 13, sube: 5, radio: 5, g: 0, vida: 0.7 })
}
export function opcionActual() { const s = estado(), def = RANURA[s.ranura]; return def.opciones.findIndex(o => o.id === s.diseno[def.id]) }
export function sorprende() {
  const de = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)], d: Record<string, unknown> = {}
  for (const r of Object.values(RANURA)) { const o = de(r.opciones); d[r.id] = r.igual && Math.random() < 0.6 ? 'igual' : o.id; if (r.id === 'frente') d.frenteT = !!o.translucido || Math.random() < 0.15; if (r.id === 'atras') d.atrasT = !!o.translucido }
  estado().pinta(d); suena.elige(); const q = marcos.heroe
  if (!reducido) { const a = { t: 0 }, q0 = (RANURA[estado().ranura].vista === 'atras' ? ABAJO : ARRIBA).clone(), g = new THREE.Quaternion(); gsap.to(a, { t: 1, duration: 0.8, ease: 'power3.out', onUpdate: () => { q.q.copy(q0).premultiply(g.setFromAxisAngle(V(0, 1, 0), a.t * Math.PI * 2)) } }) }
  sprites.lanza('confeti', q.p.clone(), 30, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#b684f2'], fuerza: 12, sube: 13, radio: 4, vida: 1.2 })
}
export function terminaElegir() { bandeja.visible = false; suena.elige(); if (estado().retoque) iniciaRevelar(false); else iniciaArmar(true) }

/* =============================== 3. ARMAR =============================== */
const F0 = V(PIEZA.carcasaFrontal.mesa.x, 0.06, PIEZA.carcasaFrontal.mesa.z), F1 = V(F0.x, 1.82, F0.z), A0 = V(PIEZA.carcasaTrasera.mesa.x, 1.66, PIEZA.carcasaTrasera.mesa.z), C1 = V(1.2, 1.82, 0)
let avance = 0
export function iniciaArmar(anim: boolean) {
  const t = nuevoTurno(); const s = estado(); base(); s.set({ etapa: 'armar', ocupado: true }); regalo.visible = false; bandeja.visible = false; apagada(tonoPantalla(s.diseno)); pintaNombre('', '#000000')
  mundo.mesa = 0; post.uNoche.value = 0; comun.uClaro.value = 0; explosion.v = 0; Object.assign(tuerca, EN_MESA)
  const cerrada = s.paso > 8
  marcos.frente.p.copy(cerrada ? C1 : s.paso > 1 ? F1 : F0); marcos.frente.q.copy(s.paso > 1 ? ABAJO : ARRIBA); marcos.frente.s = 1
  marcos.atras.p.copy(cerrada ? C1 : A0); marcos.atras.q.copy(cerrada ? ABAJO : ARRIBA); marcos.atras.s = 1; comun.uFlor.value = (s.paso - 1) / ULTIMO_PASO
  PIEZAS.forEach((p, i) => {
    const v = vivas[p.id], enc = p.paso === 0 || s.puestas.includes(p.id); v.visible = true; v.escala = 1
    if (anim && !reducido) {
      const d = 0.15 + i * 0.045
      if (enc) encaja(p.id, p.mitad, 0.8, { arco: 3, delay: d }); else if (p.id === 'cable') { suelta('cable', 'mundo'); setTimeout(() => { if (vigente(t)) v.cuelga = true }, 600) } else aLaMesa(p.id, 0.8, { arco: 4, delay: d, fin: () => suena.vuela(i) })
    } else if (enc) ponEn(p.id, p.mitad); else { ponEnMesa(p.id); if (p.id === 'cable') v.cuelga = true }
  })
  void (async () => {
    encuadra({ x: 0, y: 0.5, z: 0, az: 45, el: 30, lado: 0, ...mide(46, 24) }, anim ? 1.4 : 0)
    if (anim) { await espera(reducido ? 0.3 : 2.4); if (!vigente(t)) return; await di('Cada paso enciende las piezas que toca usar. El resto espera en verde.'); if (!vigente(t)) return }
    comienza(estado().paso)
  })()
}
function repinta() { const s = estado(), d = disponibles(); PIEZAS.forEach(p => colorear(p.id, !(p.paso === 0 ? p.id === 'carcasaFrontal' || s.paso >= 7 : s.puestas.includes(p.id) || d.includes(p.id)))) }
function comienza(n: number) {
  estado().set({ paso: n, ocupado: false, pista: false }); avance = performance.now(); const p = PASOS[n], a = alto()
  encuadra({ x: p.camara.x, z: p.camara.z, y: 0.6, az: 45, el: 30, zoom: 1, ...mide(p.camara.w + (a ? 3 : 0), p.camara.h) }, 1); repinta(); dice(TACTIL ? p.ayuda.replace('el cursor', 'el dedo') : p.ayuda)
}
/** Lugar final de una pieza en el mundo (los tornillos, asomados; el cartucho, en su sitio). */
export function objetivo(id: PiezaId, p: THREE.Vector3, q: THREE.Quaternion) {
  const m = marcos[PIEZA[id].mitad]; local(id, { sale: PIEZA[id].tornillo ? 1 : 0, aprieta: 0, desliza: 0 } as Viva, p, q); p.applyQuaternion(m.q).add(m.p); q.premultiply(m.q)
}
siluetas.pose = objetivo
const familia = (id: PiezaId) => PIEZA[id].tornillo || id.startsWith('bat') ? id.slice(0, 2) : id
const iguales = (id: PiezaId) => disponibles().filter(k => familia(k) === familia(id))

type Agarre = { id: PiezaId; dx: number; dy: number; x: number; y: number; cerca: PiezaId | null }
let toma: Agarre | null = null
const ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), caja = new THREE.Box3(), plano = new THREE.Plane(), hit = new THREE.Vector3(), r2 = new THREE.Ray()
/** Pieza bajo el puntero, con un margen generoso para piezas chicas. */
export function bajoPuntero(x: number, y: number, ids: PiezaId[], margen = 12): { id: PiezaId; p: THREE.Vector3 } | null {
  rayo(x, y, ray); let mejor: { id: PiezaId; p: THREE.Vector3 } | null = null, d0 = 1e9; const m = margen / pxPorCm()
  for (const id of ids) {
    const o = vivas[id].obj; if (!o) continue
    inv.copy(o.matrixWorld).invert(); r2.copy(ray.ray).applyMatrix4(inv); caja.copy(geometria(id).boundingBox!).expandByScalar(m)
    if (r2.intersectBox(caja, hit)) { const loc = hit.clone(), w = hit.clone().applyMatrix4(o.matrixWorld), d = w.distanceTo(ray.ray.origin); if (d < d0) { d0 = d; mejor = { id, p: loc } } }
  }
  return mejor
}
export function agarra(x: number, y: number): boolean {
  const s = estado(); if (s.ocupado || s.tornillo) return false
  const libres = disponibles().filter(id => id !== 'cartucho' || s.limpio), h = bajoPuntero(x, y, libres)
  if (!h) {
    const otra = bajoPuntero(x, y, PIEZAS.filter(p => p.paso > s.paso && !s.puestas.includes(p.id)).map(p => p.id), 0)
    if (otra && !vivas[otra.id].cuelga) { const v = vivas[otra.id]; suena.vuelve(); gsap.killTweensOf(v); gsap.fromTo(v, { arco: 0 }, { arco: 0.7, duration: 0.1, yoyo: true, repeat: 1 }) }
    return false
  }
  const id = h.id; suelta(id, 'mundo'); const c = aPantalla(vivas[id].p); toma = { id, dx: c.x - x, dy: c.y - y, x, y, cerca: null }
  siluetas.lista = iguales(id); suena.toma(); vibra(8); return true
}
export const sePuedeTomar = (x: number, y: number) => !!bajoPuntero(x, y, disponibles().filter(id => id !== 'cartucho' || estado().limpio))
export function arrastra(x: number, y: number) { if (toma) { toma.x = x; toma.y = y } }
export const arrastrando = () => !!toma
export function suelta_() {
  const a = toma; toma = null; if (!a) return
  if (a.cerca) { cambia(a.id, a.cerca); void coloca(a.cerca) } else { siluetas.lista = []; suena.vuelve(); vuelveAMesa(a.id) }
}
function vuelveAMesa(id: PiezaId) {
  if (id !== 'cable') return aLaMesa(id, 0.5, { arco: 1 })
  const v = vivas.cable; suelta('cable', 'mundo'); const p0 = v.p.clone(), q0 = v.q.clone(); v.cuelga = true; pose('cable', P, Q); v.cuelga = false; v.p.copy(p0); v.q.copy(q0)
  viaja('cable', P.clone(), Q.clone(), 0.5, { arco: 1, fin: () => { if (toma?.id !== 'cable') v.cuelga = true } })
}
/** Tornillos y baterías son iguales entre sí: si va a otro lugar libre, intercambian identidad. */
function cambia(a: PiezaId, b: PiezaId) {
  if (a === b) return; const x = vivas[a], y = vivas[b]; gsap.killTweensOf([x, y])
  for (const k of ['p', 'q'] as const) { const t = (x[k] as THREE.Vector3).clone(); (x[k] as THREE.Vector3).copy(y[k] as THREE.Vector3); (y[k] as THREE.Vector3).copy(t) }
  const m = x.marco; x.marco = y.marco; y.marco = m; const z = x.mezcla; x.mezcla = y.mezcla; y.mezcla = z
}
const nivelDrag = 5
function cuadroArrastre(dt: number) {
  if (!toma) return; const v = vivas[toma.id], a = toma
  rayo(a.x + a.dx, a.y + a.dy, ray); plano.set(V(0, 1, 0), -nivelDrag); if (!ray.ray.intersectPlane(plano, hit)) return
  let mejor: PiezaId | null = null, d0 = D.imanPieza; const s = { x: a.x + a.dx, y: a.y + a.dy }
  for (const k of siluetas.lista) { objetivo(k, P, Q); const c = aPantalla(P), d = Math.hypot(c.x - s.x, c.y - s.y) / pxPorCm(); if (d < d0) { d0 = d; mejor = k } }
  if (mejor !== a.cerca) { if (mejor) { suena.iman(); vibra(6) } a.cerca = mejor }
  objetivo(mejor ?? a.id, P, Q)
  if (mejor) { P2.copy(P).add(cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(-2.4)); hit.lerp(P2, 0.72) } // el imán tira hacia la silueta
  const k = 1 - Math.exp(-dt * 20); v.p.lerp(hit, k); v.q.slerp(Q, 1 - Math.exp(-dt * 14))
}
async function coloca(id: PiezaId, solo = false): Promise<void> {
  const t = PIEZA[id], v = vivas[id]; siluetas.lista = []; avance = performance.now(); estado().set({ pista: false, ocupado: true })
  if (t.tornillo) v.sale = 1; if (t.entra === 'desliza') v.desliza = 3.6
  await new Promise<void>(r => encaja(id, t.mitad, solo ? 0.42 : 0.17, { ease: solo ? 'power2.inOut' : 'power2.in', arco: solo ? 3 : 0, fin: r }))
  if (t.tornillo) {
    herramienta.id = id; herramienta.alza = 5; gsap.to(herramienta, { alza: 0, duration: 0.25, ease: 'power2.in' }); suena.toma()
    if (solo) { await new Promise<void>(r => gsap.to(v, { sale: 0, duration: 0.42, ease: 'none', onComplete: r })) }
    else { estado().set({ tornillo: { id, p: 0 }, ocupado: false }); return }
  }
  if (t.entra === 'desliza') { suena.desliza(); await new Promise<void>(r => gsap.to(v, { desliza: 0, duration: 0.38, ease: 'power3.in', onComplete: r })) }
  await fijada(id, solo)
}
async function fijada(id: PiezaId, solo = false) {
  const s = estado(); suena.encaja(s.puestas.length); vibra(25); sacude(1, 1); s.coloca(id); pose(id, P, Q)
  sprites.lanza('brillo', P.clone().add(V(0, 1, 0)), 8, { colores: ['#ffffff', '#fff0a0'], fuerza: 8, sube: 4, g: 0, vida: 0.5, radio: 1 })
  if (herramienta.id === id) gsap.to(herramienta, { alza: 6, duration: 0.2, onComplete: () => { herramienta.id = null } })
  avance = performance.now(); const n = s.paso, falta = PIEZAS.some(p => p.paso === n && !estado().puestas.includes(p.id))
  if (falta) { if (!solo) { estado().set({ ocupado: false }); repinta(); if (disponibles().length && n === 5 && disponibles()[0] === 'placaFrontal') dice('Ahora la placa verde, encima de todo.'); if (n === 10 && disponibles()[0] === 'tapa') dice('Cuatro de cuatro. Cierra con la tapa.') } return }
  await terminaPaso(n)
}
async function terminaPaso(n: number) {
  const t = nuevoTurno(); estado().set({ ocupado: true }); gsap.to(comun.uFlor, { value: n / ULTIMO_PASO, duration: 1.2 }); calla(); await espera(0.45); if (!vigente(t)) return
  const sig = n + 1; estado().set({ paso: Math.min(sig, ULTIMO_PASO) }); const r = reducido ? 0 : 1
  if (n === 1) { suena.voltea(); await new Promise<void>(k => mueveMarco('frente', F1, ABAJO.clone(), 0.9 * r, { alto: 6, fin: k })); suena.golpe(1); sacude(1, 2) }
  if (n === 8) {
    encuadra({ x: -1, z: 0, y: 2, ...mide(29, 17) }, 0.8 * r); suena.voltea(); await new Promise<void>(k => mueveMarco('atras', F1, ABAJO.clone(), 1.3 * r, { alto: 7, fin: k })); if (!vigente(t)) return
    suena.cierra(); sacude(2, 5); vibra(60); sprites.lanza('polvo', F1.clone(), 24, { colores: ['#ffffff', '#fff0a0'], fuerza: 14, sube: 3, radio: 6, g: 2, vida: 0.7 }); await espera(0.5)
    mueveMarco('atras', C1, ABAJO.clone(), 0.7 * r); await new Promise<void>(k => mueveMarco('frente', C1, ABAJO.clone(), 0.7 * r, { fin: k }))
  }
  if (!vigente(t)) return
  if (n >= ULTIMO_PASO) { await espera(0.3); iniciaRevelar(true); return }
  comienza(sig)
}
/* Tornillos: girar en círculos suma vueltas; mantener presionado suma tiempo. */
let giro: { a: number; quieto: number } | null = null, tic = 0
export function empiezaGiro(x: number, y: number, donde = true): boolean {
  const s = estado(); if (!s.tornillo) return false; pose(s.tornillo.id, P, Q); const c = aPantalla(P)
  if (donde && Math.hypot(c.x - x, c.y - y) > Math.max(110, pxPorCm() * 6)) return false
  giro = { a: Math.atan2(y - c.y, x - c.x), quieto: 0 }; return true
}
export function sigueGiro(x: number, y: number) {
  const s = estado(); if (!giro || !s.tornillo) return; pose(s.tornillo.id, P, Q); const c = aPantalla(P); if (Math.hypot(c.x - x, c.y - y) < 8) return
  const a = Math.atan2(y - c.y, x - c.x); let d = a - giro.a; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; giro.a = a; if (Math.abs(d) > 0.02) giro.quieto = 0
  atornilla(Math.abs(d) / (Math.PI * 2 * D.vueltasTornillo))
}
export function terminaGiro() { giro = null }
export const girando = () => !!giro
function atornilla(q: number) {
  const s = estado(), t = s.tornillo; if (!t) return; const p = Math.min(1, t.p + q); vivas[t.id].sale = 1 - p; avance = performance.now()
  if (Math.floor(p * 12) !== tic) { tic = Math.floor(p * 12); suena.gira(p) }
  if (p >= 1) { s.set({ tornillo: null, ocupado: true }); giro = null; void fijada(t.id) } else s.set({ tornillo: { id: t.id, p } })
}
/* Limpieza del cartucho */
const manchas = new Uint8Array(64 * 48)
export function limpiaCartucho(x: number, y: number) {
  const s = estado(); if (s.etapa !== 'armar' || s.paso !== ULTIMO_PASO || s.limpio || s.ocupado) return
  const h = bajoPuntero(x, y, ['cartucho'], 0); if (!h) return
  const u = Math.round((1 - ((h.p.x - 0) / 4.3 + 0.5)) * 64), w = Math.round((0.5 - (h.p.y + 0.2) / 3.3) * 48); let n = 0
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (i * i + j * j < 62) { const a = u + i, b = w + j; if (a >= 0 && b >= 0 && a < 64 && b < 48 && !manchas[b * 64 + a]) { manchas[b * 64 + a] = 1; n++ } }
  if (!n) return
  avance = performance.now(); suena.polvo(); pose('cartucho', P, Q); sprites.lanza('polvo', P.clone().add(V(0, 0.6, 0)), 2, { colores: ['#b7ad8e', '#d8d0b0'], fuerza: 5, sube: 5, radio: 2, vida: 0.6 })
  pintaEtiqueta(s.etiqueta, tonoCartucho(s.diseno), 1, (i, j) => !!manchas[j * 64 + i]); etiquetaCalco.t.needsUpdate = true
  if (manchas.reduce((a, b) => a + b, 0) > 64 * 48 * 0.82) { s.set({ limpio: true }); suena.elige(); sprites.lanza('brillo', P.clone(), 14, { colores: ['#ffffff', '#fff0a0'], fuerza: 8, sube: 5, radio: 3, g: 0, vida: 0.7 }); dice('Como nuevo. Insértalo en la ranura.') }
}
/** Completa el paso actual. */
export async function armaPorMi() {
  const s = estado(); if (s.etapa !== 'armar' || s.ocupado) return; const n = s.paso; toma = null; siluetas.lista = []; giro = null
  const t = s.tornillo; s.set({ ocupado: true, tornillo: null, limpio: n === ULTIMO_PASO ? true : s.limpio })
  if (t) { await new Promise<void>(r => gsap.to(vivas[t.id], { sale: 0, duration: 0.3, ease: 'none', onComplete: r })); await fijada(t.id, true) }
  const lista = ORDEN_IDS.filter(id => PIEZA[id].paso === n && !estado().puestas.includes(id)); lista.forEach(id => colorear(id, false))
  for (const id of lista) await coloca(id, true)
}
function cuadroArmar(dt: number) {
  cuadroArrastre(dt)
  if (giro) { giro.quieto += dt; if (giro.quieto > 0.12) atornilla(dt / D.segundosTornillo) }
  const s = estado(); if (!s.ocupado && !s.pista && !toma && performance.now() - avance > D.segundosPista * 1000) { s.set({ pista: true }); if (!s.tornillo) { siluetas.lista = disponibles().filter((k, _, l) => familia(k) === familia(l[0])).slice(0, 6) } dice('Pista: ' + (s.tornillo ? 'gira en círculos alrededor del tornillo, o mantén presionado.' : PASOS[s.paso].pista.replace(/^./, c => c.toLowerCase()))) }
}

/* =============================== 4. LA REVELACIÓN =============================== */
export const libre = { vx: 0, vy: 0, base: 1.1, activo: false, zoom: 1 }
const E = [4.6, 7.6, 1.9]
function alturaSegura() { // la consola flota apenas sobre el pasto, sin tocarlo, en cualquier orientación
  const e = new THREE.Matrix4().makeRotationFromQuaternion(marcos.heroe.q).elements, y = Math.abs(e[1]) * E[0] + Math.abs(e[5]) * E[1] + Math.abs(e[9]) * E[2]
  return SUELO_Y + y + libre.base + explosion.v * (2 + Math.abs(e[9]) * 5)
}
export async function iniciaRevelar(anim: boolean) {
  const t = nuevoTurno(), s = estado(); const desde = s.etapa; s.set({ etapa: 'revelar', fin: 'sube', explota: 0, puestas: [...ORDEN_IDS] }); base(); s.set({ ocupado: true })
  regalo.visible = false; bandeja.visible = false; PIEZAS.forEach(p => { const v = vivas[p.id]; v.visible = true; v.escala = 1; colorear(p.id, false) }); comun.uFlor.value = 1; libre.activo = false; libre.vx = libre.vy = 0; libre.zoom = 1
  const tono = carcasaDe(s.diseno, 'frente').tono[3]; pintaNombre(s.nombre, tono); if (juego.estado !== 'apagada' && !s.nombre) apagada(tonoPantalla(s.diseno))
  Object.assign(tuerca, { visible: true })
  if (anim && !reducido) {
    marcos.heroe.p.copy(marcos.frente.p); marcos.heroe.q.copy(marcos.frente.q); marcos.heroe.s = 1; PIEZAS.forEach(p => ponEn(p.id, 'heroe')); explosion.v = 0; calla()
    encuadra({ x: 0, z: 0, y: 7, ...mide(27, 19) }, 1.4); suena.voltea()
    const a = { t: 0 }, p0 = marcos.heroe.p.clone(), q0 = marcos.heroe.q.clone(), g = new THREE.Quaternion()
    gsap.to(a, { t: 1, duration: 2.6, ease: 'power2.inOut', onUpdate: () => { const k = Math.min(1, a.t * 1.6); marcos.heroe.p.set(p0.x * (1 - k), p0.y + 6.5 * k, p0.z * (1 - k)); marcos.heroe.q.slerpQuaternions(q0, ARRIBA, a.t).premultiply(g.setFromAxisAngle(V(0, 1, 0), a.t * Math.PI * 4)) } })
    for (let i = 0; i < 5; i++) setTimeout(() => vigente(t) && sprites.lanza('brillo', marcos.heroe.p.clone(), 8, { colores: ['#ffffff', '#fff0a0', '#8fe3f2'], fuerza: 10, sube: 3, radio: 7, g: 0, vida: 0.8 }), i * 450)
    await espera(1.5); if (!vigente(t)) return
    gsap.to(mundo, { mesa: 1, duration: 1, ease: 'none' }); gsap.to(comun.uClaro, { value: 1, duration: 1.6, delay: 0.4, ease: 'none' }); await espera(1.2); if (!vigente(t)) return
  } else {
    PIEZAS.forEach(p => ponEn(p.id, 'heroe')); explosion.v = 0; const d = desde === 'elegir' && !reducido ? 1 : 0
    gsap.to(mundo, { mesa: 1, duration: d, ease: 'none' }); gsap.to(comun.uClaro, { value: 1, duration: d * 1.3, ease: 'none' }); gsap.to(post.uNoche, { value: 0, duration: d }); if (!d) { mundo.mesa = 1; comun.uClaro.value = 1; post.uNoche.value = 0; marcos.heroe.p.set(0, SUELO_Y + 3, 0) }
  }
  Object.assign(tuerca, { x: 1.2, y: -0.2, z: -11.2 })
  if (!s.nombre && NOMBRE) s.set({ nombre: NOMBRE })
  if (!estado().nombre && !s.visita) { await pideNombre(t); return }
  if (s.visita || s.retoque) { aLibre(true); enciende(estado().nombre, tonoPantalla(s.diseno)); s.set({ retoque: false }); return }
  await cierre(t)
}
function plantate(d = 1.1) { const q = deFrente(-0.14); encuadra({ x: 0, y: 5.2, z: 0, az: 45, el: 30, ...mide(23, 18.4) }, d); mueveMarco('heroe', V(0, 5.2, 0), q, d) }
async function pideNombre(t: number) { plantate(); await espera(1.1); if (!vigente(t)) return; estado().set({ fin: 'nombre', ocupado: false, dialogo: null }) }
/** Lo que se escribe aparece al tiro en la carcasa. */
export function pruebaNombre(n: string) { pintaNombre(n, carcasaDe(estado().diseno, 'frente').tono[3]) }
export async function confirmaNombre(n: string) {
  const t = nuevoTurno(), s = estado(); s.set({ nombre: n, fin: 'graba' }); const tono = carcasaDe(s.diseno, 'frente').tono[3]; pintaNombre('', tono)
  for (let i = 1; i <= n.length; i++) { await espera(reducido ? 0.04 : 0.2); if (!vigente(t)) return; pintaNombre(n, tono, i); suena.graba(i); sacude(1, 0); P.set(-3.6 + i * 0.64, -0.4, 1.8).applyQuaternion(marcos.heroe.q).add(marcos.heroe.p); sprites.lanza('brillo', P, 5, { colores: ['#ffffff', '#ffd45c'], fuerza: 5, sube: 4, g: 8, vida: 0.45 }) }
  post.uSacude.value.set(0, 0); await espera(0.4); if (vigente(t)) await cierre(t)
}
async function cierre(t: number) {
  const s = estado(); s.set({ fin: 'graba', dialogo: null, ocupado: true }); plantate(0.8); await espera(0.7); if (!vigente(t)) return
  // acercamiento: un pixel de la pantalla de la consola calza con un pixel de la escena
  P.set(-0.05, 3.15, 1.6).applyQuaternion(deFrente())
  encuadra({ x: P.x, y: 5.2 + P.y, z: P.z, abajo: 0, w: medida.w / 15.625, h: 1, zoom: 1 }, reducido ? 0 : 0.9); mueveMarco('heroe', V(0, 5.2, 0), deFrente(), reducido ? 0 : 0.9); await espera(reducido ? 0.1 : 0.95); if (!vigente(t)) return
  enciende(s.nombre, tonoPantalla(s.diseno)); await espera(1); if (!vigente(t)) return
  const d = suena.melodia(); setTimeout(() => { if (vigente(t)) plantate(1.4) }, 1000 * (0.9 + s.nombre.length * 0.16 + 1.1))
  sprites.lanza('confeti', V(0, 12, 0), 70, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#a4e05a', '#b684f2'], fuerza: 14, sube: 10, radio: 8, vida: 2.6, g: 12, piso: SUELO_Y + 0.1 })
  for (let i = 0; i < 6; i++) setTimeout(() => vigente(t) && sprites.lanza('nota', V((Math.random() - 0.5) * 8, 8, (Math.random() - 0.5) * 8), 2, { colores: ['#ffffff', '#fff0a0'], fuerza: 3, sube: 8, g: 2, vida: 1.3 }), i * 700)
  await espera(Math.max(3.4 + s.nombre.length * 0.16, Math.min(d, 5.6))); if (!vigente(t)) return; s.set({ fin: 'mensaje', ocupado: false })
  for (let i = 0; i < MENSAJE.length; i++) { await di(MENSAJE[i] + (i === MENSAJE.length - 1 ? `\n${FIRMA}` : ''), undefined, true); if (!vigente(t)) return }
  sprites.lanza('corazon', V(0, 8, 0), 26, { colores: ['#ff4d74', '#ff7ab8', '#ffffff'], fuerza: 9, sube: 9, radio: 5, g: 3, vida: 1.8 }); aLibre(false)
}
export function aLibre(rapido: boolean) { estado().set({ fin: 'libre', dialogo: null, ocupado: false }); vista('isometrica', rapido ? 0.01 : 1.1) }
export function releeMensaje() { const t = nuevoTurno(); estado().set({ explota: 0 }); suena.menu(); void (async () => { estado().set({ fin: 'mensaje' }); for (let i = 0; i < MENSAJE.length; i++) { await di(MENSAJE[i] + (i === MENSAJE.length - 1 ? `\n${FIRMA}` : ''), undefined, true); if (!vigente(t)) return } estado().set({ fin: 'libre', dialogo: null }) })() }
export function vista(v: 'isometrica' | 'frente' | 'atras', d = 0.7) {
  libre.activo = false; libre.vx = libre.vy = 0; const q = v === 'isometrica' ? ARRIBA.clone() : deFrente(); if (v === 'atras') q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI))
  mueveMarco('heroe', V(0, marcos.heroe.p.y, 0), q, reducido ? 0 : d, { fin: () => { libre.activo = true } }); gsap.to(libre, { zoom: 1, duration: d })
}
/** De frente las capas se tapan entre sí: al empezar a separar, la consola se acuesta. */
export function inclinaSiHaceFalta() { P.set(0, 0, 1).applyQuaternion(marcos.heroe.q); if (Math.abs(P.dot(cam.getWorldDirection(P2))) > 0.8) vista('isometrica') }
const EJE_X = new THREE.Vector3(), EJE_Y = new THREE.Vector3(), gq = new THREE.Quaternion()
export function giraConsola(dx: number, dy: number) { const k = 0.0085; EJE_X.setFromMatrixColumn(cam.matrixWorld, 0); EJE_Y.setFromMatrixColumn(cam.matrixWorld, 1); marcos.heroe.q.premultiply(gq.setFromAxisAngle(EJE_Y, dx * k)).premultiply(gq.setFromAxisAngle(EJE_X, dy * k)).normalize() }
function cuadroRevelar(dt: number) {
  const s = estado(); if (s.fin !== 'libre' && s.fin !== 'mensaje') return
  if (libre.activo && !sosteniendo.v && (Math.abs(libre.vx) > 2 || Math.abs(libre.vy) > 2)) { giraConsola(libre.vx * dt, libre.vy * dt); const f = Math.exp(-dt * 3.2); libre.vx *= f; libre.vy *= f }
  const e = s.explota; explosion.v += (e - explosion.v) * (1 - Math.exp(-dt * 9)); if (Math.abs(e - explosion.v) < 0.002) explosion.v = e
  const n = THREE.MathUtils.clamp((explosion.v - 0.12) / 0.3, 0, 1); post.uNoche.value = n
  if (s.fin === 'libre') {
    const y = alturaSegura(), k = 1 - Math.exp(-dt * 6), m = mide(25 + explosion.v * 5, 17.6 + explosion.v * 7.4); 
    marcos.heroe.p.y += (y - marcos.heroe.p.y) * k; const c = marcos.heroe.p.y + explosion.v * 0.4
    const f = (a: 'y' | 'w' | 'h' | 'zoom' | 'x' | 'z' | 'abajo', b: number) => { const d = b - camara[a]; camara[a] = Math.abs(d) < (a === 'abajo' ? 0.0005 : 0.01) ? b : camara[a] + d * k }
    f('x', 0); f('z', 0); f('y', c - 0.4); f('w', m.w); f('h', m.h); f('abajo', alto() ? 0.34 : m.abajo); f('zoom', libre.zoom)
  }
}
export const sosteniendo = { v: false }
/* Botones de la consola terminada */
const APRETABLES: PiezaId[] = ['botonA', 'botonB', 'start', 'select', 'cruceta']
let apretada: PiezaId | null = null
export function aprieta(id: PiezaId, dir?: 'izq' | 'der' | 'arr' | 'aba') {
  const v = vivas[id]; gsap.killTweensOf(v, 'aprieta'); gsap.to(v, { aprieta: 1, duration: 0.05 }); vibra(12); apretada = id
  if (id === 'cruceta') { const i = { izq: 0, arr: 1, der: 2, aba: 4 }[dir ?? 'der']; suena.boton(i); juego.izq = dir === 'izq'; juego.der = dir === 'der'; if (dir === 'arr') salta(); if (dir === 'aba') quiere() }
  if (id === 'botonA') { suena.boton(5); salta() } if (id === 'botonB') { suena.boton(3); planta() } if (id === 'start') { suena.boton(7); juego.noche = !juego.noche } if (id === 'select') { suena.boton(6); quiere() }
}
export function desaprieta() { if (!apretada) return; const v = vivas[apretada]; gsap.killTweensOf(v, 'aprieta'); gsap.to(v, { aprieta: 0, duration: 0.09 }); juego.izq = juego.der = false; apretada = null }
export function presiona(x: number, y: number): boolean {
  if (estado().fin !== 'libre' || explosion.v > 0.6) return false
  P.set(0, 0, 1).applyQuaternion(marcos.heroe.q); if (P.dot(cam.getWorldDirection(P2)) > -0.2) return false
  const h = bajoPuntero(x, y, APRETABLES, 3); if (!h) return false
  if (h.id === 'cruceta') aprieta('cruceta', Math.abs(h.p.x) > Math.abs(h.p.y) ? (h.p.x < 0 ? 'izq' : 'der') : h.p.y > 0 ? 'arr' : 'aba'); else aprieta(h.id)
  return true
}
export const linkCompartido = () => { const s = estado(), h = new URLSearchParams({ c: codifica(s.diseno), v: '1', n: s.nombre, e: s.etiqueta }); return location.origin + location.pathname + '#' + h.toString() }

/** Un clic en Tuerca lo hace saltar. */
export function saludaTuerca(x: number, y: number): boolean {
  const c = aPantalla(P.set(tuerca.x, SUELO_Y + tuerca.y + 3, tuerca.z)); if (Math.hypot(c.x - x, c.y - y) > pxPorCm() * 2.4) return false
  suena.salta(); gsap.killTweensOf(tuerca); if (!reducido) gsap.fromTo(tuerca, { salto: 0 }, { salto: 1.6, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' })
  sprites.lanza('corazon', V(tuerca.x, SUELO_Y + tuerca.y + 5.4, tuerca.z), 3, { colores: ['#ff7ab8', '#ffffff'], fuerza: 3, sube: 7, g: 2, vida: 1 }); return true
}
export function cuadro(dt: number) { const e = estado().etapa; if (e === 'regalo') cuadroRegalo(dt); else if (e === 'armar') cuadroArmar(dt); else if (e === 'revelar') cuadroRevelar(dt) }
export function arranca() { const s = estado(); if (reducido) { sprites.reducido = true } if (s.etapa === 'elegir') iniciaElegir(false); else if (s.etapa === 'armar') iniciaArmar(false); else if (s.etapa === 'revelar') void iniciaRevelar(false); else iniciaRegalo() }
