import * as THREE from 'three'
import gsap from 'gsap'
import { suena, vibra } from '../audio'
import { DIFICULTAD as D } from '../config'
import { aPantalla, camara, centra, encuadra, meta, orbita, acerca, pxPorCm } from '../engine/camara'
import { comun } from '../engine/pixelMaterial'
import { post } from '../engine/pipeline'
import { ABAJO, aLaMesa, ARRIBA, COLGADO, colgado, encaja, explosion, local, marcos, mueveMarco, ponEn, ponEnMesa, pose, suelta, viaja, vivas, type Viva } from '../engine/poses'
import { sprites } from '../engine/sprites'
import { pintaEtiqueta } from '../models/calcos'
import { apagada, basura, portada, vacia } from '../models/pantalla'
import { CARTUCHOS, PIEZA, PIEZAS, PILAS, TP, TT, type PiezaId, type Ranura } from '../parts'
import { alReves, avance, cartuchoPuesto, DEBAJO, DENTRO, fallas, porQueNoAbre, porQueNoCierra, porQueNoEntra, porQueNoSale, porQueNoVoltea, siguiente, SIN_LUZ, tiene, type Accion, type No } from '../reglas'
import { EN_MESA, flecha, herramienta, puntas, siluetas, tuerca } from '../scene/Extras'
import { mundo } from '../scene/Mundo'
import { regalo } from '../scene/Regalo'
import { estado, idiomaActual, JUEGO_DE, reducido, t as tx, TACTIL } from '../store'
import { adivina, CLARO, FALLA, lee, RAZON } from '../textos'
import { tonoCartucho, tonoPantalla } from '../tonos'
import { bajoPuntero, base, deFrente, enPlano, haciaCamara, led, mide, sacude, V, type Toque } from './comun'
import { calla, di, dice, espera, nuevoTurno, vigente } from './dialogo'
import { iniciaRevelar } from './revelar'

/* EL ARMADO. Todo está disponible desde el principio: las reglas dicen qué se puede
   y aquí se traduce a manos: tomar, soltar, girar, dar vuelta, cerrar. */
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), P2 = new THREE.Vector3(), Z = V(0, 0, 1), gq = new THREE.Quaternion()
const F_ARR = V(-6, 0.06, 0), F_ABA = V(-6, 1.82, 0), A_AB = V(5.4, 1.66, 0), C_ABA = V(0, 1.82, 0), C_ARR = V(0, 1.72, 0)
const TODOS = PIEZAS.map(p => p.id), CASCOS: PiezaId[] = ['carcasaFrontal', 'carcasaTrasera'], TORNILLOS = [...TP, ...TT]
let turno = 0, ultimo = 0, avisado = false
const enViaje = new Set<PiezaId>()
const lee1 = (x: Parameters<typeof lee>[0], v?: Record<string, string>) => lee(x, idiomaActual(), v)
const nombreDe = (id: PiezaId) => PIEZA[id].nombre[idiomaActual()]
const mueveAlgo = () => { ultimo = performance.now(); avisado = false }
const quieto = (d: number) => reducido ? 0.01 : d

/* ---------- mitades ---------- */
function reposo() {
  const s = estado(), f = marcos.frente, a = marcos.atras; f.s = a.s = 1
  if (s.cerrada) { for (const m of [f, a]) { m.p.copy(s.arriba ? C_ARR : C_ABA); m.q.copy(s.arriba ? ARRIBA : ABAJO) } }
  else { f.p.copy(s.arriba ? F_ARR : F_ABA); f.q.copy(s.arriba ? ARRIBA : ABAJO); a.p.copy(A_AB); a.q.copy(ARRIBA) }
}
/** Alto al que hay que llevar una caja girada para que apenas toque la mesa. */
function apoyo(q: THREE.Quaternion, z0: number, z1: number) { let m = 9; for (const x of [-4.6, 4.6]) for (const z of [z0, z1]) m = Math.min(m, P2.set(x, 0, z).applyQuaternion(q).y); return 0.06 - m }
type Que = 'voltea' | 'cierra' | 'abre'
/** Coloca las mitades a medio movimiento; `t` va de 0 a 1 y `s` es el lado hacia donde gira. */
function aMedias(que: Que, t: number, s: number) {
  const a = estado(), f = marcos.frente, b = marcos.atras
  if (que === 'voltea') {
    const l = a.cerrada ? [f, b] : [f], q0 = a.arriba ? ARRIBA : ABAJO, casa = a.cerrada ? C_ABA : F_ABA; gq.setFromAxisAngle(Z, -s * t * Math.PI)
    for (const m of l) { m.q.copy(gq).multiply(q0); m.p.set(casa.x, apoyo(m.q, a.cerrada ? -1.66 : 0, 1.76) + Math.sin(t * Math.PI) * 0.8, 0) }
  } else {
    const u = que === 'cierra' ? t : 1 - t, ini = A_AB, fin = que === 'cierra' ? F_ABA : C_ABA
    b.p.lerpVectors(ini, fin, u); b.p.y += Math.sin(u * Math.PI) * 6; b.q.setFromAxisAngle(Z, u * Math.PI).multiply(ARRIBA)
    if (que === 'abre') { f.p.lerpVectors(C_ABA, F_ABA, Math.min(1, t * 1.6)); f.q.copy(ABAJO) }
  }
}
const permiso = (que: Que): No => { const s = estado(); return que === 'voltea' ? porQueNoVoltea(s) : que === 'cierra' ? porQueNoCierra(s) : porQueNoAbre(s) }
const anima = (de: number, a: number, dur: number, f: (v: number) => void, ease = 'power2.out') => new Promise<void>(r => { const k = { v: de }; gsap.to(k, { v: a, duration: Math.max(0.01, dur), ease, onUpdate: () => f(k.v), onComplete: () => { f(a); r() } }) })
/** Termina el movimiento de una mitad y deja el estado al día. */
async function termina(que: Que, desde: number, s: number) {
  const t = turno; estado().set({ ocupado: true }); limpiaPista(); mueveAlgo(); suena.voltea(); await anima(desde, 1, quieto(0.6 * (1 - desde) + 0.12), v => aMedias(que, v, s), 'power2.inOut'); if (!vigente(t)) return
  const e = estado()
  if (que === 'voltea') { e.set({ arriba: !e.arriba }); suena.golpe(1); sacude(1, 2) }
  if (que === 'abre') { e.set({ cerrada: false }); suena.golpe(2); sacude(1, 2); gsap.to(colgado.v, { ...xyz(COLGADO.afuera), duration: 0.3 }) }
  if (que === 'cierra') {
    e.set({ cerrada: true }); suena.cierra(); sacude(2, 5); vibra(60); sprites.lanza('polvo', F_ABA.clone(), 24, { colores: ['#ffffff', '#fff0a0'], fuerza: 14, sube: 3, radio: 6, g: 2, vida: 0.7 }); await espera(quieto(0.4)); if (!vigente(t)) return
    mueveMarco('atras', C_ABA, ABAJO.clone(), quieto(0.6)); await new Promise<void>(k => mueveMarco('frente', C_ABA, ABAJO.clone(), quieto(0.6), { fin: k })); if (!vigente(t)) return
    const falta = [...DENTRO, ...TP, 'placaPrincipal' as PiezaId, 'cable' as PiezaId].some(id => !tiene(estado(), id)); dice(tx(falta ? 'suenaHueco' : 'cerrada'), 4)
  }
  reposo(); estado().set({ ocupado: false }); lista()
}
const xyz = (v: THREE.Vector3) => ({ x: v.x, y: v.y, z: v.z })
type Mitad = { que: Que; x: number; y: number; w: THREE.Vector3; alto: number; t: number; s: number; no: No; dicho: boolean }
let mitad: Mitad | null = null
function tomaMitad(x: number, y: number, h: Toque) {
  const s = estado(), que: Que = s.cerrada ? (!s.arriba && !porQueNoAbre(s) ? 'abre' : 'voltea') : h.id === 'carcasaTrasera' || marcoDe(h.id) === 'atras' ? 'cierra' : 'voltea'
  const alto = 1.8; mitad = { que, x, y, w: enPlano(x, y, alto)?.clone() ?? V(0, 0, 0), alto, t: 0, s: 1, no: permiso(que), dicho: false }; if (que === 'cierra' && !tiene(s, 'cable')) gsap.to(colgado.v, { ...xyz(COLGADO.adentro), duration: 0.3 })
}
const marcoDe = (id: PiezaId) => tiene(estado(), id) || id.startsWith('carcasa') ? PIEZA[id].mitad : null
export function mueveMitad(x: number, y: number) {
  const m = mitad; if (!m) return; const w = enPlano(x, y, m.alto, P); if (!w) return
  const dx = w.x - m.w.x, px = (x - m.x) / pxPorCm(); let t = m.que === 'cierra' ? -dx / 11 : m.que === 'abre' ? dx / 8 : Math.abs(px) / 8.5
  if (m.que === 'voltea' && Math.abs(px) > 0.3) m.s = Math.sign(px)
  t = Math.max(0, Math.min(1, t)); if (m.no) { t = Math.min(0.09, t * 0.35); if (t > 0.06 && !m.dicho) { m.dicho = true; queja(m.no) } }
  m.t = t; aMedias(m.que, t, m.s)
}
export function sueltaMitad() {
  const m = mitad; mitad = null; if (!m) return
  if (m.t < 0.01) { dice(tx(m.que === 'cierra' ? 'arrastraCierra' : 'arrastraMitad'), 3); return }
  if (!m.no && m.t > 0.42) { void termina(m.que, m.t, m.s); return }
  if (m.que === 'cierra') gsap.to(colgado.v, { ...xyz(COLGADO.afuera), duration: 0.3 })
  const t = turno; estado().set({ ocupado: true }); void anima(m.t, 0, quieto(0.35), v => aMedias(m.que, v, m.s), 'back.out(2)').then(() => { if (vigente(t)) { reposo(); estado().set({ ocupado: false }) } })
}

/* ---------- piezas ---------- */
const FAMILIAS: PiezaId[][] = [TP, TT, PILAS, ['botonA', 'botonB'], ['select', 'start']]
const iguales = (id: PiezaId) => FAMILIAS.find(f => f.includes(id)) ?? [id]
const PINTURA: Partial<Record<PiezaId, Ranura>> = { botonA: 'a', botonB: 'b', select: 'select', start: 'start' }
/** Lugar final de una pieza en el mundo (los tornillos, asomados; el cartucho, en su sitio). */
export function objetivo(id: PiezaId, p: THREE.Vector3, q: THREE.Quaternion, giro = vivas[id].giro) {
  const m = marcos[PIEZA[id].mitad]; local(id, { sale: PIEZA[id].tornillo ? 1 : 0, aprieta: 0, desliza: 0, giro, chueca: 0 } as Viva, p, q); p.applyQuaternion(m.q).add(m.p); q.premultiply(m.q)
}
siluetas.pose = (id, p, q) => objetivo(id, p, q)
/** Tornillos, pilas y botones gemelos son iguales entre sí: si va a otro lugar, intercambian identidad (y color). */
function cambia(a: PiezaId, b: PiezaId) {
  if (a === b) return; const x = vivas[a], y = vivas[b], s = estado(); gsap.killTweensOf([x, y])
  for (const k of ['p', 'q'] as const) { const t = (x[k] as THREE.Vector3).clone(); (x[k] as THREE.Vector3).copy(y[k] as THREE.Vector3); (y[k] as THREE.Vector3).copy(t) }
  for (const k of ['marco', 'mezcla', 'giro', 'escala', 'arco', 'sale', 'chueca'] as const) { const t = x[k]; (x as Record<typeof k, unknown>)[k] = y[k]; (y as Record<typeof k, unknown>)[k] = t }
  if (PILAS.includes(a)) s.set({ vuelta: { ...s.vuelta, [a]: s.vuelta[b] ?? 0, [b]: s.vuelta[a] ?? 0 } })
  const u = PINTURA[a], w = PINTURA[b]; if (u && w) s.pinta({ [u]: s.diseno[w], [w]: s.diseno[u] })
}
function queja(n: NonNullable<No>) { suena.choca(); vibra(30); mueveAlgo(); dice(lee1(RAZON[n.r], n.por ? { p: nombreDe(n.por) } : {}), 3.5) }
function brinca(id: PiezaId, alto = 0.6) { const v = vivas[id]; gsap.killTweensOf(v, 'arco'); gsap.fromTo(v, { arco: 0 }, { arco: alto, duration: 0.1, yoyo: true, repeat: 1, ease: 'sine.out' }) }

type Toma = { id: PiezaId; x0: number; y0: number; dx: number; dy: number; x: number; y: number; cerca: PiezaId | null; choca: PiezaId | null; alzada: boolean; no: No; toque: Toque }
let toma: Toma | null = null
const sueltas = () => TODOS.filter(id => !id.startsWith('carcasa') && !tiene(estado(), id) && !enViaje.has(id))
/** Piezas puestas a las que se llega con la mano, aunque otra cosa las sujete. */
const alcanzables = () => { const s = estado(); return s.puestas.filter(id => { if (enViaje.has(id)) return false; const n = porQueNoSale(s, id); return !n || n.r === 'apretado' || n.r === 'sujeta' || n.r === 'tapado' }) }
function busca(x: number, y: number): { t: 'pieza' | 'mitad'; h: Toque } | null {
  const a = bajoPuntero(x, y, alcanzables(), 7), b = bajoPuntero(x, y, sueltas(), 11), c = bajoPuntero(x, y, CASCOS, 0)
  if (a && (!b || a.d <= b.d)) return { t: 'pieza', h: a }; if (b && (!c || b.d < c.d + 0.4)) return { t: 'pieza', h: b }; return c ? { t: 'mitad', h: c } : null
}
/** Qué se toma en este punto. La entrada usa la respuesta para saber qué está haciendo la mano. */
export function agarra(x: number, y: number): 'pieza' | 'mitad' | 'mano' | 'giro' | '' {
  const s = estado(); if (s.ocupado) return ''; mueveAlgo()
  if (herramienta.modo === 'puesta') {
    const otro = tornilloEn(x, y); if (otro && otro !== herramienta.id) { engrana(otro); empiezaGiro(x, y); return 'giro' }
    if (lejos(x, y) < 3.4 || sobreHerramienta(x, y)) { empiezaGiro(x, y); return 'giro' } guardaHerramienta()
  } else if (sobreHerramienta(x, y)) { tomaHerramienta(x, y); return 'mano' }
  const b = busca(x, y); if (!b) return ''
  if (b.t === 'mitad') { tomaMitad(x, y, b.h); return 'mitad' }
  toma = { id: b.h.id, x0: x, y0: y, dx: 0, dy: 0, x, y, cerca: null, choca: null, alzada: false, no: tiene(s, b.h.id) ? porQueNoSale(s, b.h.id) : null, toque: b.h }; return 'pieza'
}
export function bajoCursor(x: number, y: number): PiezaId | 'destornillador' | 'mitad' | null { if (estado().ocupado) return null; if (sobreHerramienta(x, y)) return 'destornillador'; const b = busca(x, y); return b ? b.t === 'mitad' ? 'mitad' : b.h.id : null }
/** Devuelve true si la pieza está sujeta y lo que se mueve es la mitad completa. */
export function arrastra(x: number, y: number): boolean {
  const a = toma; if (!a) return false; a.x = x; a.y = y; if (a.alzada || Math.hypot(x - a.x0, y - a.y0) < 6) return false
  if (a.no) { toma = null; if (a.no.r === 'apretado') { queja(a.no); return false } tomaMitad(a.x0, a.y0, a.toque); mueveMitad(x, y); return true }
  levanta(a); return false
}
function levanta(a: Toma) {
  const s = estado(), id = a.id, puesta = tiene(s, id); suelta(id, 'mundo'); vivas[id].desliza = 0; if (PIEZA[id].tornillo) vivas[id].sale = 1; if (vivas[id].chueca) gsap.to(vivas[id], { chueca: 0, duration: 0.15 })
  if (puesta) { s.set({ puestas: s.puestas.filter(k => k !== id) }); crece(); if (id === 'tapa') PILAS.forEach(chueca) }
  const c = aPantalla(vivas[id].p); a.dx = Math.max(-60, Math.min(60, c.x - a.x0)); a.dy = Math.max(-60, Math.min(60, c.y - a.y0)); a.alzada = true; suena.toma(); vibra(8)
  if (PILAS.includes(id) && s.cerrada && !s.arriba && !tiene(s, 'tapa')) enfoca(5.8, 3.2, 1.7, false, 1); else if (foco && !PILAS.includes(id)) desenfoca()
}
export function suelta_() {
  const a = toma; toma = null; if (!a) return
  if (!a.alzada) { toque(a); return }
  if (a.cerca) { void coloca(a.id, a.cerca); return }
  if (a.choca) { const n = porQueNoEntra(estado(), a.choca); if (n) queja(n) } else suena.vuelve()
  vuelve(a.id)
}
export const cancela = () => { if (toma?.alzada) vuelve(toma.id); toma = null; if (mitad) { mitad.t = Math.max(0.02, mitad.t); mitad.no ??= { r: 'cableado' }; sueltaMitad() } if (herramienta.modo === 'mano') guardaHerramienta(); giro = null }
function vuelve(id: PiezaId) {
  enViaje.add(id); const listo = () => { enViaje.delete(id) }
  if (id !== 'cable') return aLaMesa(id, quieto(0.45), { arco: 1, fin: listo })
  const v = vivas.cable, m = v.marco; suelta('cable', 'mundo'); const p0 = v.p.clone(), q0 = v.q.clone(); v.cuelga = true; pose('cable', P, Q); v.cuelga = false; v.p.copy(p0); v.q.copy(q0); void m
  viaja('cable', P.clone(), Q.clone(), quieto(0.45), { arco: 1, fin: () => { v.cuelga = true; listo() } })
}
/** Un toque sin arrastrar: cada cosa responde a su manera. */
function toque(a: Toma) {
  const s = estado(), id = a.id
  if (a.no) { if (a.no.r === 'apretado') { dice(tx('usaDestornillador'), 4); saluda() } else queja(a.no); brinca(id, 0.12); return }
  if (PILAS.includes(id)) { void giraPila(id); return }
  if (CARTUCHOS.includes(id) && !tiene(s, id) && !s.limpios.includes(id)) { sopla(id); return }
  if (PIEZA[id].tornillo && tiene(s, id)) { dice(tx('usaDestornillador'), 4); saluda(); return }
  suena.menu(); if (!vivas[id].cuelga) brinca(id, tiene(s, id) ? 0.2 : 0.6)
}
const nivelDrag = 5
function cuadroArrastre(dt: number) {
  const a = toma; if (!a?.alzada) return; const v = vivas[a.id], s = estado(), h = enPlano(a.x + a.dx, a.y + a.dy, nivelDrag); if (!h) return
  let cerca: PiezaId | null = null, d0 = D.imanPieza
  for (const k of iguales(a.id)) { if (k !== a.id && tiene(s, k)) continue; objetivo(k, P, Q); const c = aPantalla(P), d = Math.min(Math.hypot(c.x - a.x - a.dx, c.y - a.y - a.dy), Math.hypot(c.x - a.x, c.y - a.y)) / pxPorCm(); if (d < d0) { d0 = d; cerca = k } }
  const no = cerca && porQueNoEntra(s, cerca), iman = no ? null : cerca, choca = no ? cerca : null
  if (iman !== a.cerca) { if (iman) { suena.iman(); vibra(6) } a.cerca = iman }
  if (choca !== a.choca) { if (choca) { suena.choca(); vibra(18) } a.choca = choca }
  objetivo(iman ?? choca ?? a.id, P, Q, v.giro)
  if (iman) h.lerp(P2.copy(P).add(haciaCamara(2.4)), 0.72); if (choca) h.lerp(P2.copy(P).add(haciaCamara(3.4)), 0.5) // choca: no baja más
  v.p.lerp(h, 1 - Math.exp(-dt * 20)); v.q.slerp(Q, 1 - Math.exp(-dt * 14)); tuerca.mira.copy(v.p)
}
function crece() { gsap.to(comun.uFlor, { value: avance(estado()), duration: 1.2, overwrite: true }) }
/** Una pila al revés no baja del todo mientras no la aplaste la tapa. */
function chueca(id: PiezaId) { const s = estado(), mal = alReves(s, id) && !tiene(s, 'tapa') ? 1 : 0, v = vivas[id]; if (v.chueca !== mal) { gsap.to(v, { chueca: mal, duration: 0.22, ease: 'back.out(3)' }) } return !!mal }
async function coloca(id: PiezaId, k: PiezaId, solo = false) {
  const t = turno, volaba = id !== k && enViaje.has(k); cambia(id, k); if (volaba) vuelve(id) // la gemela venía de vuelta a la mesa
  const d = PIEZA[k], v = vivas[k], cart = CARTUCHOS.includes(k); limpiaPista(); mueveAlgo(); enViaje.add(k)
  v.sale = d.tornillo ? 1 : 0; if (cart) v.desliza = 3.6
  await new Promise<void>(r => encaja(k, d.mitad, solo ? quieto(0.42) : 0.16, { ease: solo ? 'power2.inOut' : 'power2.in', arco: solo ? 3 : 0, fin: r })); if (!vigente(t)) return
  if (cart) { suena.desliza(); await new Promise<void>(r => gsap.to(v, { desliza: 0, duration: quieto(0.38), ease: 'power3.in', onComplete: r })); if (!vigente(t)) return }
  enViaje.delete(k); const s = estado(); s.set({ puestas: [...s.puestas.filter(i => i !== k), k], sale: d.tornillo ? { ...s.sale, [k]: 1 } : s.sale })
  suena.encaja(s.puestas.length); vibra(25); sacude(1, 1); pose(k, P, Q); sprites.lanza('brillo', P.clone().add(V(0, 1, 0)), 8, { colores: ['#ffffff', '#fff0a0'], fuerza: 8, sube: 4, g: 0, vida: 0.5, radio: 1 }); crece(); avisa(k)
}
function avisa(k: PiezaId) {
  const s = estado(), falta = (l: PiezaId[]) => l.some(id => !tiene(s, id))
  if (PILAS.includes(k)) { if (chueca(k)) suena.choca(); if (!falta(PILAS)) enfoca(0, 4.05, 3) }
  if (k === 'tapa') { desenfoca(); PILAS.forEach(chueca); if (falta(PILAS)) { dice(tx('sinPilas'), 4); return } }
  if (k === 'placaFrontal' && falta(DENTRO.slice(0, -1))) { dice(tx('faltaAdentro'), 4); return }
  if (k !== 'placaFrontal' && falta(DEBAJO[k] ?? [])) { dice(tx('faltaDebajo'), 4); return }
  if (d1 === 0 && PIEZA[k].tornillo) { d1 = 1; dice(tx('usaDestornillador'), 4); saluda() }
  lista()
}
let d1 = 0
function lista() { const s = estado(); if (s.cerrada && !fallas(s).length) dice(tx('lista')) }
async function giraPila(id: PiezaId) {
  const s = estado(), v = vivas[id], n = 1 - (s.vuelta[id] ?? 0); if (enViaje.has(id)) return; enViaje.add(id); mueveAlgo(); limpiaPista(); suena.voltea(); s.set({ vuelta: { ...s.vuelta, [id]: n } })
  const puesta = tiene(s, id), g0 = v.giro, q0 = v.q.clone(); if (puesta) gsap.to(v, { chueca: 0, duration: 0.1 }); gsap.to(v, { arco: puesta ? 1.8 : 1.2, duration: quieto(0.16), yoyo: true, repeat: 1, ease: 'sine.out' })
  await anima(0, 1, quieto(0.32), k => { v.giro = g0 + k; if (!puesta) v.q.copy(q0).multiply(gq.setFromAxisAngle(Z, k * Math.PI)) }, 'power1.inOut'); v.giro = n; enViaje.delete(id)
  if (tiene(estado(), id)) { if (chueca(id)) suena.choca(); else suena.encaja(3); lista() }
}
const soplidos: Partial<Record<PiezaId, number>> = {}
function sopla(id: PiezaId) {
  const s = estado(), n = (soplidos[id] = (soplidos[id] ?? 0) + 1), v = vivas[id]; mueveAlgo(); suena.sopla(); pintaEtiqueta(id as 'cartucho' | 'cartucho2', tonoCartucho(s.diseno, id as 'cartucho' | 'cartucho2'), Math.max(0, 1 - n / D.soplidos))
  sprites.lanza('polvo', v.p.clone().add(V(0, 0.8, 0)), 16, { colores: ['#b7ad8e', '#d8d0b0', '#968c70'], fuerza: 9, sube: 6, radio: 2.4, vida: 0.8 }); brinca(id, 0.3)
  if (n >= D.soplidos) { limpiaPista(); s.set({ limpios: [...s.limpios, id] }); suena.elige(); sprites.lanza('brillo', v.p.clone(), 14, { colores: ['#ffffff', '#fff0a0'], fuerza: 8, sube: 5, radio: 3, g: 0, vida: 0.7 }); dice(tx('soplo'), 3) }
}

/* ---------- destornillador ---------- */
let giro: { x: number; y: number; an: number | null } | null = null, tic = 0, hondo = 1, evita: PiezaId | null = null, mano = { x: 0, y: 0, x0: 0, y0: 0, movio: false }, enseñado = false
let posada: { id: PiezaId | null; t: number } = { id: null, t: 0 }
const sale = (id: PiezaId) => estado().sale[id] ?? 1
/** Tornillos puestos a los que llega la punta. */
const girables = () => { const s = estado(); return TORNILLOS.filter(id => { if (!tiene(s, id) || enViaje.has(id)) return false; const n = porQueNoSale(s, id); return !n || n.r === 'apretado' }) }
const cabeza = (id: PiezaId) => { pose(id, P, Q); return aPantalla(P) }
const lejos = (x: number, y: number) => { if (!herramienta.id) return 99; const c = cabeza(herramienta.id); return Math.hypot(c.x - x, c.y - y) / pxPorCm() }
function tornilloEn(x: number, y: number, radio = 0.9): PiezaId | null { let m: PiezaId | null = null, d0 = Math.max(radio, 14 / pxPorCm()); for (const id of girables()) { const c = cabeza(id), d = Math.hypot(c.x - x, c.y - y) / pxPorCm(); if (d < d0) { d0 = d; m = id } } return m }
const A = new THREE.Vector3(), B = new THREE.Vector3()
function sobreHerramienta(x: number, y: number) {
  if (!herramienta.visible || herramienta.modo === 'mano') return false; puntas(A, B); const a = { ...aPantalla(A) }, b = aPantalla(B), dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(a.x + dx * k - x, a.y + dy * k - y) < Math.max(12, pxPorCm() * 0.75)
}
function saluda() { if (herramienta.modo !== 'mesa' || reducido) return; gsap.killTweensOf(herramienta.p); gsap.fromTo(herramienta.p, { y: herramienta.casa.p.y }, { y: herramienta.casa.p.y + 1.1, duration: 0.14, yoyo: true, repeat: 3, ease: 'sine.out' }) }
function tomaHerramienta(x: number, y: number) { gsap.killTweensOf([herramienta.p, herramienta]); limpiaPista(); herramienta.modo = 'mano'; herramienta.id = null; evita = null; mano = { x, y, x0: x, y0: y, movio: false }; suena.toma(); vibra(8) }
export function mueveHerramienta(x: number, y: number) { mano.x = x; mano.y = y; if (Math.hypot(x - mano.x0, y - mano.y0) > 6) mano.movio = true }
export function sueltaHerramienta() {
  if (herramienta.modo !== 'mano') return
  if (!mano.movio) { const g = girables(), id = g.find(k => sale(k) > 0.05); if (id) { engrana(id); return } dice(tx('nadaQueGirar'), 3) }
  guardaHerramienta()
}
function engrana(id: PiezaId) {
  limpiaPista(); hondo = sale(id); Object.assign(herramienta, { modo: 'puesta', id, alza: 1.6, giro: 0, guia: sale(id) > 0.5 ? 1 : -1 }); gsap.killTweensOf(herramienta); gsap.to(herramienta, { alza: 0, duration: 0.14, ease: 'power2.in' }); suena.iman(); vibra(12); evita = null
  const p = P2; pose(id, p, Q); enfoca(p.x, p.z, 1.9, true); if (!enseñado) { enseñado = true; dice(tx(TACTIL ? 'haceCirculosTactil' : 'haceCirculos'), 5) }
}
export function guardaHerramienta() {
  if (herramienta.modo === 'mesa') return; const h = herramienta, p0 = h.p.clone(), q0 = h.q.clone(); sincroniza(); Object.assign(h, { modo: 'mesa', id: null, guia: 0, alza: 0 }); giro = null; gsap.killTweensOf(h); desenfoca()
  const k = { t: 0 }; gsap.to(k, { t: 1, duration: quieto(0.45), ease: 'power2.inOut', onUpdate: () => { if (h.modo !== 'mesa') return; h.p.lerpVectors(p0, h.casa.p, k.t); h.p.y += Math.sin(k.t * Math.PI) * 2; h.q.slerpQuaternions(q0, h.casa.q, k.t) } })
}
/** Pasa al estado lo que lleva girado el tornillo. */
function sincroniza() { const id = herramienta.id, s = estado(); if (id && s.sale[id] !== vivas[id].sale) s.set({ sale: { ...s.sale, [id]: vivas[id].sale } }) }
function empiezaGiro(x: number, y: number) { giro = { x, y, an: null } }
/* Cuenta cuánto dobla el camino del puntero: sirven círculos grandes, chicos y en cualquier parte. */
export function sigueGiro(x: number, y: number) {
  const g = giro; if (!g || !herramienta.id) return; const dx = x - g.x, dy = y - g.y; if (Math.hypot(dx, dy) < 4) return
  const an = Math.atan2(dy, dx); if (g.an !== null) { let d = an - g.an; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; if (Math.abs(d) < 2.2) atornilla(d / (Math.PI * 2 * D.vueltasTornillo)) }
  g.an = an; g.x = x; g.y = y
  if (herramienta.id && lejos(x, y) > 6.5) { sincroniza(); evita = herramienta.id; Object.assign(herramienta, { modo: 'mano', id: null, guia: 0 }); mano = { x, y, x0: x, y0: y, movio: true }; giro = null }
}
export const terminaGiro = () => { sincroniza(); giro = null }
function atornilla(q: number) {
  const id = herramienta.id; if (!id) return; const v = vivas[id], a = v.sale, n = Math.max(0, Math.min(1, a - q)); mueveAlgo(); if (n === a) { herramienta.giro += q * 2; return }
  v.sale = n; hondo = Math.min(hondo, n); if (Math.abs(q) > 0.004) herramienta.guia = q > 0 ? 1 : -1; const p = Math.floor(n * 14); if (p !== tic) { tic = p; suena.gira(1 - n) }
  if (n === 0) { sincroniza(); herramienta.guia = 0; suena.encaja(estado().puestas.length + 5); vibra(40); sacude(1, 1); pose(id, P, Q); sprites.lanza('brillo', P.clone().add(V(0, 0.6, 0)), 8, { colores: ['#ffffff', '#fff0a0'], fuerza: 7, sube: 4, g: 0, vida: 0.4, radio: 0.8 }); lista() }
  if (n === 1 && hondo < 0.6) { sincroniza(); // salió del todo; un titubeo al empezar no cuenta
    suena.vuelve(); evita = id; if (giro) { mano = { x: giro.x, y: giro.y, x0: giro.x, y0: giro.y, movio: true }; Object.assign(herramienta, { modo: 'mano', id: null, guia: 0 }); giro = null } else guardaHerramienta() }
}
function cuadroHerramienta(dt: number) {
  const h = herramienta; if (h.modo !== 'mano') return; const p = enPlano(mano.x, mano.y, 3.4, A); if (!p) return
  h.p.lerp(p, 1 - Math.exp(-dt * 22)); h.q.slerp(ABAJO, 1 - Math.exp(-dt * 14)); tuerca.mira.copy(h.p)
  // engancha al detenerse sobre un tornillo; pasar por encima no cuenta, y menos si ya está apretado
  const id = tornilloEn(mano.x, mano.y, 1.3); if (id !== posada.id) posada = { id, t: 0 }; else posada.t += dt
  if (!id) evita = null; else if (id !== evita && mano.movio && posada.t > (sale(id) < 0.05 ? 0.45 : 0.07)) { engrana(id); empiezaGiro(mano.x, mano.y) }
}
/** La entrada pregunta si la mano pasó de llevar la herramienta a girarla, o al revés. */
export const modoMano = () => herramienta.modo === 'mano' ? 'mano' : giro ? 'giro' : ''

/* ---------- acercamientos ---------- */
let foco: { x: number; z: number; zoom: number } | null = null
/** Acerca la vista a un punto y recuerda desde dónde. Con `minimo`, no aleja si ya está cerca. */
function enfoca(x: number, z: number, zoom: number, minimo = false, y = 2.6) {
  if (!foco) foco = { x: meta.x, z: meta.z, zoom: meta.zoom }; if (minimo && meta.zoom >= zoom * 0.9) return
  if (minimo) { const c = aPantalla(P2.set(x, 2, z)); acerca(zoom / meta.zoom, c.x, c.y) } else { // el punto está sobre la mesa: se corre lo justo para que quede al centro
    acerca(zoom / meta.zoom); const az = THREE.MathUtils.degToRad(camara.az + meta.az), k = (y - camara.y) / Math.tan(THREE.MathUtils.degToRad(camara.el + meta.el)); meta.x = x - Math.sin(az) * k - camara.x; meta.z = z - Math.cos(az) * k - camara.z
  }
}
function desenfoca() { if (!foco) return; acerca(foco.zoom / meta.zoom); meta.x = foco.x; meta.z = foco.z; foco = null }
/** Si la persona mueve la vista por su cuenta, el acercamiento deja de volver solo. */
export const olvidaFoco = () => { foco = null }

/* ---------- pistas ---------- */
let pedida = '', vez = 0
export function limpiaPista() { siluetas.lista = []; flecha.id = null; pedida = ''; vez = 0 }
const sobre = (id: PiezaId, alto = 1.4) => { flecha.id = id; flecha.alto = alto }
function señala(a: Accion) {
  if (a.t === 'pon') { siluetas.lista = [a.id]; sobre(a.id) } else if ('id' in a) { sobre(a.id); if (a.t === 'aprieta' || a.t === 'afloja') saluda() }
  else if (a.t === 'cierra' || a.t === 'abre') sobre('carcasaTrasera', 2) ; else if (a.t === 'voltea') sobre('carcasaFrontal', 2)
}
export async function pideAyuda() {
  const s = estado(); if (s.ocupado || s.dialogo?.espera) return; mueveAlgo(); suena.maulla(); saltito(); const a = siguiente(s), k = JSON.stringify(a), id = 'id' in a ? a.id : undefined
  if (k !== pedida) { limpiaPista(); pedida = k } vez++
  if (vez === 1) { dice(lee1(adivina(a.t, id)), 6); return }
  if (vez === 2) { señala(a); dice(lee1(CLARO[a.t], id ? { p: nombreDe(id) } : {}), 8); return }
  const t = turno; señala(a); const r = await di(tx('loHago'), [tx('siHazlo'), tx('yoPuedo')]); if (!vigente(t)) return; calla(); vez = 1; if (r === 0) await hazloTu()
}
export function saltito() { gsap.killTweensOf(tuerca, 'salto'); if (!reducido) gsap.fromTo(tuerca, { salto: 0 }, { salto: 1.3, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' }) }
/** El gato hace el próximo movimiento. */
export async function hazloTu(): Promise<void> {
  const s = estado(); if (s.etapa !== 'armar' || s.ocupado) return; const t = turno, a = siguiente(s); limpiaPista(); if (s.dialogo) calla(); if (a.t === 'enciende') { await enciendela(); return }
  s.set({ ocupado: true }); mueveAlgo()
  if (a.t === 'pon') { if (a.id === 'cable') suelta('cable', 'mundo'); await coloca(a.id, a.id, true) }
  else if (a.t === 'quita') { s.set({ puestas: s.puestas.filter(k => k !== a.id) }); crece(); suena.toma(); vuelve(a.id); if (a.id === 'tapa') PILAS.forEach(chueca); await espera(quieto(0.5)) }
  else if (a.t === 'aprieta' || a.t === 'afloja') await tornea(a.id, a.t === 'aprieta' ? 0 : 1)
  else if (a.t === 'gira') await giraPila(a.id)
  else if (a.t === 'limpia') { for (let i = soplidos[a.id] ?? 0; i < D.soplidos; i++) { sopla(a.id); await espera(quieto(0.35)) } }
  else { await termina(a.t, 0, 1) }
  if (vigente(t)) estado().set({ ocupado: false })
}
async function tornea(id: PiezaId, a: number) {
  const t = turno, h = herramienta; Object.assign(h, { modo: 'puesta', id, alza: 5, giro: 0, guia: 0 }); gsap.killTweensOf(h); suena.toma(); await new Promise<void>(r => gsap.to(h, { alza: 0, duration: quieto(0.22), ease: 'power2.in', onComplete: r })); if (!vigente(t)) return
  const v = vivas[id]; await anima(v.sale, a, quieto(0.45), k => { v.sale = k; const p = Math.floor(k * 8); if (p !== tic) { tic = p; suena.gira(1 - k) } }, 'none'); if (!vigente(t)) return
  sincroniza(); suena.encaja(estado().puestas.length); await new Promise<void>(r => gsap.to(h, { alza: 4, duration: quieto(0.14), onComplete: r })); if (vigente(t)) guardaHerramienta()
}

/* ---------- encender ---------- */
export async function enciendela() {
  const s = estado(); if (s.ocupado || !s.cerrada) return; guardaHerramienta(); limpiaPista(); const f = fallas(s); if (!f.length) { void iniciaRevelar(true); return }
  const t = turno = nuevoTurno(), tp = tonoPantalla(s.diseno), c = cartuchoPuesto(s), f0 = f[0], d = quieto(0.9); s.set({ ocupado: true, dialogo: null }); foco = null; centra(); suena.voltea()
  encuadra({ x: 0, y: 5.4, z: 0, ...mide(24, 18.6, 0.27) }, d); const q = deFrente(-0.1); mueveMarco('atras', V(0, 5.4, 0), q, d, { alto: 2 }); mueveMarco('frente', V(0, 5.4, 0), q, d, { alto: 2 }); await espera(d + 0.35); if (!vigente(t)) return
  suena.boton(7); sacude(1, 1); const luz = !SIN_LUZ.includes(f0)
  if (f0 === 'placa' || f0 === 'cable') for (let i = 0; i < 5; i++) { led(i % 2 === 0); await espera(0.11); if (!vigente(t)) return } else if (f0 !== 'sinPilas' && f0 !== 'pilas') led(true)
  if (f0 === 'pantalla') suena.boton(4)
  if (luz) { if (f0 === 'sinCartucho') vacia(tp); else if (f0 === 'polvo') for (let i = 0; i < 9; i++) { basura(tp); suena.gira(Math.random()); await espera(0.09); if (!vigente(t)) return } else if (c) portada(JUEGO_DE[c]) }
  else sprites.lanza('polvo', V(0, 9, 0), 10, { colores: ['#5a6068', '#8fa0a8'], fuerza: 4, sube: 7, radio: 2, vida: 0.9 })
  await espera(luz ? 1.1 : 0.5); if (!vigente(t)) return; if (f0 !== 'parlante') suena.falla(); tuerca.mira.set(0, 8, 0)
  await di(lee1(FALLA[f0])); if (!vigente(t)) return; calla()
  led(false); apagada(tp); suena.voltea(); vistaMesa(d); mueveMarco('atras', C_ABA, ABAJO.clone(), d, { alto: 1 }); mueveMarco('frente', C_ABA, ABAJO.clone(), d, { alto: 1 }); await espera(d + 0.05); if (!vigente(t)) return
  suena.golpe(1); estado().set({ arriba: false, ocupado: false }); reposo(); mueveAlgo()
}

/* ---------- entrada y ciclo ---------- */
const vistaMesa = (d: number) => encuadra({ x: 0, y: 0.5, z: 0, az: 45, el: 30, lado: 0, ...mide(47, 24.5, 0.12) }, d)
export function iniciaArmar(anim: boolean) {
  const t = turno = nuevoTurno(), s = estado(); base(); foco = null; giro = null; toma = null; mitad = null; enViaje.clear(); limpiaPista(); calla(); s.set({ etapa: 'armar', ocupado: true }); regalo.visible = false; apagada(tonoPantalla(s.diseno)); led(false)
  mundo.mesa = 0; mundo.adornos = 1; gsap.to(mundo, { bandejas: 0, duration: 0.6, ease: 'none' }); post.uNoche.value = 0; comun.uClaro.value = 0; explosion.v = 0; Object.assign(tuerca, EN_MESA, { curioso: true }); tuerca.mira.set(0, 0, 0)
  Object.assign(herramienta, { visible: true, modo: 'mesa', id: null, guia: 0, alza: 0 }); herramienta.p.copy(herramienta.casa.p); herramienta.q.copy(herramienta.casa.q); reposo(); colgado.v.copy(s.cerrada && !tiene(s, 'cable') ? COLGADO.adentro : COLGADO.afuera); comun.uFlor.value = avance(s)
  PIEZAS.forEach((p, i) => {
    const v = vivas[p.id], enc = p.id.startsWith('carcasa') || s.puestas.includes(p.id); v.visible = true; if (PILAS.includes(p.id)) v.giro = s.vuelta[p.id] ?? 0
    if (anim && !reducido) {
      const d = 0.1 + i * 0.035; if (p.tornillo) v.sale = 1
      if (enc) encaja(p.id, p.mitad, 0.7, { arco: 2.5, delay: d }); else if (p.id === 'cable') { suelta('cable', 'mundo'); setTimeout(() => { if (vigente(t)) v.cuelga = true }, 700) } else { enViaje.add(p.id); aLaMesa(p.id, 0.7, { arco: 3.5, delay: d, fin: () => { enViaje.delete(p.id); suena.vuela(i) } }) }
      gsap.to(v, { escala: 1, duration: 0.5, delay: d }) // va después: al soltar una pieza se cancelan sus animaciones
    } else {
      gsap.killTweensOf(v); v.escala = 1; if (enc) { ponEn(p.id, p.mitad); if (p.tornillo) v.sale = s.sale[p.id] ?? 1; if (PILAS.includes(p.id)) v.chueca = alReves(s, p.id) && !tiene(s, 'tapa') ? 1 : 0 } else { ponEnMesa(p.id); if (p.id === 'cable') v.cuelga = true }
    }
  })
  vistaMesa(anim ? 1.2 : 0); void entra(t, anim)
}
async function entra(t: number, anim: boolean) {
  if (anim) {
    await espera(reducido ? 0.2 : 2); if (!vigente(t)) return; await di(tx('intro1')); if (!vigente(t)) return
    // el gato muestra los controles moviendo la vista
    estado().set({ ensena: true }); const m = setTimeout(() => { if (vigente(t) && estado().ensena) { orbita(-32, 10); acerca(1.35); setTimeout(() => { if (vigente(t) && estado().ensena) { orbita(32, -10); acerca(1 / 1.35) } }, 1300) } }, 500)
    await di(tx(TACTIL ? 'intro2Tactil' : 'intro2')); clearTimeout(m); if (!vigente(t)) return; estado().set({ ensena: false }); await di(tx('intro3')); if (!vigente(t)) return; calla()
  }
  estado().set({ ocupado: false, dialogo: null }); mueveAlgo(); lista()
}
export function cuadroArmar(dt: number) {
  cuadroArrastre(dt); cuadroHerramienta(dt)
  const s = estado(); if (!avisado && !s.ocupado && !s.dialogo && performance.now() - ultimo > D.segundosPista * 1000) { avisado = true; dice(tx('pideme'), 5); saltito(); suena.maulla() }
}
