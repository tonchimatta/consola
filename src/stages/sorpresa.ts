import * as THREE from 'three'
import gsap from 'gsap'
import { suena, vibra } from '../audio'
import { camara, giroCamara, pxPorCm, rayo } from '../engine/camara'
import { medida } from '../engine/medida'
import { comun } from '../engine/pixelMaterial'
import { post } from '../engine/pipeline'
import { explosion, frenaMarco, marcos } from '../engine/poses'
import { sprites } from '../engine/sprites'
import { CELDA, CORAZON, LAMINA, pintaPegados, STICKERS, type Pegado } from '../models/stickers'
import { cartuchoPuesto } from '../reglas'
import { tuerca } from '../scene/Extras'
import { SUELO_Y } from '../scene/flora'
import { aGrilla, guardaStickers, sueltos } from '../scene/Stickers'
import { estado, reducido, t as tx } from '../store'
import { alto, ALTURA, EN_PASTO, sacude, V } from './comun'
import { calla, di, dice, espera, nuevoTurno, vigente } from './dialogo'
import { aLibre } from './revelar'

/* LA SORPRESA: el gato baja colgando de su hoja con un sticker de corazón; después saca los demás.
   La consola queda de frente a una escala en que cada pixel de sticker es uno de la escena. */
const ESCALA = 1 / CELDA // pixeles de la escena por cm
/** Los stickers sueltos flotan así de cerca de la cámara, en cm: delante de todas las plantas. */
const DELANTE = 40
const ROSAS = ['#ff4d74', '#ff7ab8', '#ffc2d0', '#ffffff'], TODOS = STICKERS.map((_, i) => i)
const MIRA = giroCamara(), DER = V(1, 0, 0).applyQuaternion(MIRA), ARR = V(0, 1, 0).applyQuaternion(MIRA), CERCA = V(0, 0, 1).applyQuaternion(MIRA)

/* ---------- la toma ---------- */
/** Dónde va cada cosa, en pixeles de la escena medidos desde el centro de la consola. */
function toma() {
  const { w: W, h: H } = medida, casas: [number, number][] = []
  // cada fila va centrada en `cx`, con sus stickers separados por `g`
  const filas = (l: number[][], cx: number, y: number, g: number) => l.forEach(f => {
    const h = Math.max(...f.map(i => STICKERS[i].h)); let x = cx - (f.reduce((a, i) => a + STICKERS[i].w + g, -g)) / 2; y -= h / 2
    for (const i of f) { casas[i] = [Math.round(x + STICKERS[i].w / 2), Math.round(y)]; x += STICKERS[i].w + g } y -= h / 2 + 9
  })
  if (alto()) { // parado: los stickers bajo la consola y el gato abajo a la izquierda
    const B = 84, sobra = Math.max(0, H - B - 26 - 185 - 150), cy = H / 2 - 26 - 92.5 - sobra * 0.35, g = Math.min(22, (W - 114 - 16) / 4), y = -92.5 - 12, junto = sobra < 40 // en pantallas bajas la segunda fila le hace lugar al gato
    filas([[1, 5, 7, 8]], 0, y, g); filas([[2, CORAZON, 4, 6, 3]], junto ? 42 : 0, y - 43, junto ? Math.min(g, (W - 114 - 100) / 4) : g)
    return { cy, casas, gato: [-W / 2 + 48, -H / 2 + B + 6 - cy] as const }
  }
  const B = 54, cy = Math.min(B / 2, H / 2 - 95.5), R = W / 2 - 6 - 62, cx = 62 + R / 2, my = (B - 30) / 2 - cy; filas([[1, 5, 7], [8, 2, 3], [CORAZON, 4, 6]], cx, my + 48, Math.max(3, Math.min(10, (R - 76) / 2)))
  return { cy, casas, gato: [-cx, -H / 2 + B + 6 - cy] as const }
}
const CENTRO = V(0, ALTURA, 0)
/** Punto del mundo a `x`, `y` pixeles del centro de la consola y `d` cm más cerca de quien mira. */
const punto = (x: number, y: number, d: number, r = new THREE.Vector3()) => r.copy(CENTRO).addScaledVector(DER, x / ESCALA).addScaledVector(ARR, y / ESCALA).addScaledVector(CERCA, d)
function lugarGato() { const [x, y] = toma().gato, p = punto(x, y, 0); return p.addScaledVector(CERCA, (SUELO_Y - p.y) / CERCA.y) }

/* ---------- los stickers sueltos ---------- */
type Modo = 'oculto' | 'gato' | 'casa' | 'mano' | 'sobre'
type Est = { modo: Modo; desde: THREE.Vector3; t: number; arco: number }
const est: Est[] = TODOS.map(() => ({ modo: 'oculto', desde: new THREE.Vector3(), t: 1, arco: 0 }))
let turno = 0, cara: 1 | -1 = 1, enTierra = true, paso = 0, reloj = 0
/** Pose de la consola: `giro` la da vuelta, `golpe` la hace ceder donde se pega algo, `entra` la trae desde donde estaba. */
const pose = { giro: 0, gx: 0, gy: 0, entra: 1 }, q0 = new THREE.Quaternion(), p0 = new THREE.Vector3()
/** Lo que se lleva en la mano. `ax`, `ay`: de dónde se tomó, en cm. */
const mano = { i: -1, x: 0, y: 0, ax: 0, ay: 0, vx: 0, sube: 0, en: null as Pegado | null, de: null as Pegado | null }

function cambia(i: number, modo: Modo, dur = 0.5, o: { arco?: number; delay?: number; ease?: string; fin?: () => void } = {}) {
  const e = est[i]; e.modo = modo; e.desde.copy(sueltos[i].p); e.t = 0; e.arco = o.arco ?? 0; gsap.killTweensOf(e); if (reducido) dur = Math.min(dur, 0.12)
  gsap.to(e, { t: 1, duration: dur, delay: o.delay ?? 0, ease: o.ease ?? 'power2.inOut', onComplete: o.fin })
}
/** Colgado bajo las patas mientras vuela; a su lado cuando ya está en el pasto. */
function enElGato(r: THREE.Vector3) { r.set(tuerca.x, SUELO_Y + tuerca.y + tuerca.salto, tuerca.z); return enTierra ? r.addScaledVector(DER, 3.2).addScaledVector(ARR, 3).addScaledVector(CERCA, 2) : r.addScaledVector(DER, tuerca.mece * 5).addScaledVector(ARR, -0.95).addScaledVector(CERCA, 2) }
const inv = new THREE.Quaternion(), ray = new THREE.Raycaster(), n = new THREE.Vector3(), o = new THREE.Vector3(), d = new THREE.Vector3(), destino = new THREE.Vector3()
/** Punto de la pantalla sobre la cara visible de la consola, en cm y como la ve quien mira. */
function enCara(x: number, y: number) {
  rayo(x, y, ray); inv.copy(marcos.heroe.q).invert(); o.copy(ray.ray.origin).sub(marcos.heroe.p).applyQuaternion(inv); d.copy(ray.ray.direction).applyQuaternion(inv)
  const k = (cara * 1.6 - o.z) / d.z; return { x: (o.x + d.x * k) * cara, y: o.y + d.y * k }
}
/** Dónde quedaría un sticker con su centro en ese punto; nulo si cae fuera de la consola. */
function calza(i: number, x: number, y: number): Pegado | null {
  if (Math.abs(x) > 5.2 || Math.abs(y) > 8.1) return null
  const { w, h } = STICKERS[i], c = LAMINA.w / 2, r = LAMINA.h / 2, tope = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  let a = tope(Math.round(x / CELDA + c - w / 2), 1, LAMINA.w - 1 - w), b = tope(Math.round(r - y / CELDA - h / 2), 1, LAMINA.h - 1 - h)
  const ex = cara > 0 ? a + w - c : c - a, ey = b + h - r, l = Math.hypot(ex - 30, ey - 66) // la esquina redonda de la carcasa
  if (ex > 30 && ey > 66 && l > 31) { const k = (l - 31) / l; a -= cara * Math.ceil((ex - 30) * k); b -= Math.ceil((ey - 66) * k) }
  const cart = cartuchoPuesto(estado()) as Pegado['c']; return { s: i, cara, x: a, y: b, ...(cara < 0 ? { c: cart ?? 'cartucho' } : {}) }
}
function sobreConsola_(p: Pegado, alza: number, r: THREE.Vector3) {
  const s = STICKERS[p.s]; return r.set(p.cara * (p.x + s.w / 2 - LAMINA.w / 2) * CELDA, (LAMINA.h / 2 - p.y - s.h / 2) * CELDA, p.cara * (2.1 + alza)).applyQuaternion(marcos.heroe.q).add(marcos.heroe.p)
}
function pegadoBajo(x: number, y: number): Pegado | null {
  const p = enCara(x, y), a = Math.floor(p.x / CELDA + LAMINA.w / 2), b = Math.floor(LAMINA.h / 2 - p.y / CELDA), l = estado().pegados
  for (let k = l.length - 1; k >= 0; k--) { const e = l[k]; if (e.cara !== cara) continue; const s = STICKERS[e.s]; for (const [u, v] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (s.lleno(a - e.x + u, b - e.y + v)) return e }
  return null
}
const enPantalla = (p: THREE.Vector3) => { const c = marcos.heroe.p; return { x: n.copy(p).sub(c).dot(DER), y: n.dot(ARR) } }
/** Punto de la pantalla en cm desde el centro de la consola, en el plano de quien mira. */
function enPlanoCm(x: number, y: number) { rayo(x, y, ray); n.copy(ray.ray.origin).sub(marcos.heroe.p); return { x: n.dot(DER), y: n.dot(ARR) } }
function sueltoBajo(x: number, y: number): number {
  const p = enPlanoCm(x, y), min = 24 / pxPorCm()
  let mejor = -1, m = 1e9 // con el dedo las zonas se topan: gana el que está más cerca
  for (const i of TODOS) {
    if (est[i].modo !== 'casa' || !sueltos[i].visible) continue; const c = enPantalla(sueltos[i].p), s = STICKERS[i], dx = Math.abs(p.x - c.x), dy = Math.abs(p.y - c.y), a = (s.w * CELDA) / 2, b = (s.h * CELDA) / 2
    if (dx > Math.max(min, a + 0.25) || dy > Math.max(min, b + 0.25)) continue
    const k = Math.max(0, dx - a) + Math.max(0, dy - b) + (dx + dy) * 0.01; if (k < m) { m = k; mejor = i }
  }
  return mejor
}
const quieto = () => { const s = estado(); return s.fin === 'stickers' && !s.ocupado }

/* ---------- la mano ---------- */
export function agarraSticker(x: number, y: number, dedo = false): boolean {
  if (!quieto() || mano.i >= 0) return false
  let i = sueltoBajo(x, y); const p = enPlanoCm(x, y); mano.de = null
  if (i < 0) {
    const e = pegadoBajo(x, y); if (!e) return false; i = e.s; mano.de = e; sobreConsola_(e, 0, sueltos[i].p); Object.assign(sueltos[i], { visible: true, escala: 1, rz: 0, ry: 0 })
    estado().set({ pegados: estado().pegados.filter(k => k !== e) }); suena.despega()
  } else suena.toma()
  const c = enPantalla(sueltos[i].p); Object.assign(mano, { i, x, y, ax: c.x - p.x, ay: c.y - p.y, vx: 0, sube: dedo ? 1.6 : 0, en: null }); cambia(i, 'mano', 0.12, { ease: 'power2.out' }); arrastraSticker(x, y); return true
}
export function arrastraSticker(x: number, y: number) {
  const { i } = mano; if (i < 0) return; mano.vx += (x - mano.x - mano.vx) * 0.5; mano.x = x; mano.y = y
  const p = enPlanoCm(x, y), en = calza(i, p.x + mano.ax, p.y + mano.ay + mano.sube), a = mano.en
  if (en?.x === a?.x && en?.y === a?.y && !en === !a) return
  if (!en !== !a) { cambia(i, en ? 'sobre' : 'mano', 0.1, { ease: 'power2.out' }); if (en) suena.iman() }
  mano.en = en; pintaPegados(estado().pegados, en)
}
export function sueltaSticker() {
  const { i, en } = mano; if (i < 0) return; mano.i = -1; mano.en = mano.de = null; const s = sueltos[i]
  if (!en) { pintaPegados(estado().pegados); suena.vuelve(); cambia(i, 'casa', 0.45, { arco: 1 }); return }
  est[i].modo = 'oculto'; Object.assign(s, { visible: false, rz: 0, curva: 0 }); estado().set({ pegados: [...estado().pegados, en] }); suena.pega(estado().pegados.length - 1); vibra(25); sacude(1, 1)
  const c = sobreConsola_(en, 0.3, new THREE.Vector3()), k = enPantalla(c)
  if (!reducido) { gsap.killTweensOf(pose, 'gx,gy'); pose.gy = k.x * 0.02; pose.gx = -k.y * 0.014; gsap.to(pose, { gx: 0, gy: 0, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' }) }
  sprites.lanza('brillo', c, 9, { colores: ['#ffffff', '#fff0a0', '#ffc2d0'], fuerza: 6, sube: 4, radio: 1.6, g: 0, vida: 0.6 })
  if (i === CORAZON) sprites.lanza('corazon', c, 12, { colores: ROSAS, fuerza: 6, sube: 9, radio: 1, g: 3, vida: 1.5 })
  if (estado().bolsa === 1) void traeMas(); else if (estado().pegados.length === STICKERS.length) { dice(tx('pegaTodos')); festeja() }
}
/** Se interrumpió el arrastre: el sticker vuelve a donde estaba. */
export function cancelaSticker() {
  const { i, de } = mano; if (i < 0) return; mano.i = -1; mano.en = mano.de = null
  if (de) { est[i].modo = 'oculto'; sueltos[i].visible = false; estado().set({ pegados: [...estado().pegados, de] }) } else { cambia(i, 'casa', 0.4); pintaPegados(estado().pegados) }
}
export const sobreSticker = (x: number, y: number) => quieto() && (sueltoBajo(x, y) >= 0 || !!pegadoBajo(x, y))
export function sobreConsola(x: number, y: number) { if (!quieto()) return false; const p = enCara(x, y); return Math.abs(p.x) < 4.5 && Math.abs(p.y) < 7.4 }
export function daVuelta() {
  if (!quieto() || mano.i >= 0) return; const t = turno, s = estado(); s.set({ ocupado: true }); suena.voltea()
  gsap.to(pose, { giro: pose.giro + Math.PI, duration: reducido ? 0.01 : 0.75, ease: 'back.inOut(1.2)', onComplete: () => { cara = cara > 0 ? -1 : 1; pose.giro = cara > 0 ? 0 : Math.PI; if (vigente(t)) estado().set({ ocupado: false }) } })
}

/* ---------- la escena ---------- */
function empieza(t: number) {
  turno = t; cara = 1; mano.i = -1; mano.en = mano.de = null; guardaStickers(); est.forEach(e => { gsap.killTweensOf(e); e.modo = 'oculto'; e.t = 1 }); frenaMarco('heroe'); gsap.killTweensOf(camara); gsap.killTweensOf(pose)
  q0.copy(marcos.heroe.q); p0.copy(marcos.heroe.p); Object.assign(pose, { giro: 0, gx: 0, gy: 0, entra: 0 }); gsap.to(pose, { entra: 1, duration: reducido ? 0.01 : 1, ease: 'power2.inOut' })
}
function festeja() { if (!reducido) { gsap.killTweensOf(tuerca, 'salto'); gsap.fromTo(tuerca, { salto: 0 }, { salto: 1.3, duration: 0.17, yoyo: true, repeat: 3, ease: 'power2.out' }) } suena.maulla() }
/** El gato despega con la hoja abierta y se pierde por arriba. */
async function despega() { gsap.killTweensOf(tuerca); enTierra = false; suena.salta(); sprites.lanza('polvo', V(tuerca.x, SUELO_Y + 0.3, tuerca.z), 8, { colores: ['#ffffff', '#e6f7dc'], fuerza: 7, sube: 2, g: 2, vida: 0.6 }); gsap.to(tuerca, { salto: 1.2, duration: 0.2 }); gsap.to(tuerca, { y: 34, duration: 1.25, delay: 0.08, ease: 'power2.in' }); await espera(1.05) }

export async function sorpresa(t: number) {
  const s = estado(); s.set({ fin: 'gato', bolsa: 0, ocupado: true, dialogo: null, explota: 0 }); empieza(t)
  if (reducido) { await espera(0.3); if (!vigente(t)) return; const g = lugarGato(); Object.assign(tuerca, { x: g.x, y: 0, z: g.z, salto: 0, mece: 0 }); enTierra = true } else {
    await despega(); if (!vigente(t)) return; gsap.killTweensOf(tuerca)
    // baja meciéndose como una hoja, con el corazón colgando
    const D = 4.3, a = { k: 0 }, T0 = toma(), H = (medida.h / 2 - T0.cy - T0.gato[1]) / ESCALA / ARR.y + 4; let ult = 0; suena.trae(); Object.assign(sueltos[CORAZON], { visible: true, escala: 1 }); est[CORAZON].modo = 'gato'; est[CORAZON].t = 1
    const f = () => {
      if (!vigente(t)) return; const g = lugarGato(), r = 1 - a.k, v = Math.sin(a.k * Math.PI * 4.5), m = Math.min(1, r * 2.2) * 3.2 * v
      Object.assign(tuerca, { x: g.x + DER.x * m, z: g.z + DER.z * m, y: H * r ** 1.25 + Math.abs(v) * 0.7 * Math.min(1, r * 3), salto: 1.2 * Math.min(1, r * 12), mece: Math.cos(a.k * Math.PI * 4.5) * 0.2 * Math.min(1, r * 3) })
      if (a.k * D - ult > 0.3) { ult = a.k * D; sprites.lanza('corazon', enElGato(new THREE.Vector3()), 1, { colores: ROSAS, fuerza: 1.5, sube: 3, g: 1, vida: 1.4 }) }
    }
    f(); await new Promise<void>(r => gsap.to(a, { k: 1, duration: D, ease: 'none', onUpdate: f, onComplete: r })); if (!vigente(t)) return
    Object.assign(tuerca, { y: 0, salto: 0, mece: 0 }); enTierra = true; cambia(CORAZON, 'gato', 0.35, { arco: 1.5 }); suena.encaja(2); sacude(1, 2)
    sprites.lanza('polvo', V(tuerca.x, SUELO_Y + 0.3, tuerca.z), 10, { colores: ['#ffffff', '#e6f7dc'], fuerza: 8, sube: 2, g: 2, vida: 0.6 }); await espera(0.5); if (!vigente(t)) return
  }
  if (reducido) { sueltos[CORAZON].visible = true; enElGato(sueltos[CORAZON].p); est[CORAZON].modo = 'gato' }
  suena.maulla(); await di(tx('regaloDe')); if (!vigente(t)) return
  estado().set({ fin: 'stickers', bolsa: 1, dialogo: null }); suena.elige(); ofrece(CORAZON, 0, 0.9); dice(tx('pegaCorazon')); await espera(0.9); if (vigente(t)) estado().set({ ocupado: false })
}
/** Un sticker sale del gato, da una vuelta en el aire y queda flotando en su lugar. */
function ofrece(i: number, delay: number, dur = 0.8) {
  const s = sueltos[i]; if (est[i].modo !== 'gato') { enElGato(s.p); s.escala = 0.02 } s.visible = true; cambia(i, 'casa', dur, { arco: 4, delay, ease: 'power2.out' })
  if (reducido) { s.escala = 1; return }
  gsap.to(s, { escala: 1, duration: 0.35, delay, ease: 'back.out(2)', onStart: () => suena.vuela(i + 2) }); gsap.fromTo(s, { ry: -Math.PI * 2 }, { ry: 0, duration: dur, delay, ease: 'power2.out' })
}
async function traeMas() {
  const t = turno; calla(); estado().set({ bolsa: 2 }); await espera(1.2); if (!vigente(t)) return
  festeja(); await espera(0.45); if (!vigente(t)) return
  dice(tx('pegaMas')); TODOS.filter(i => i !== CORAZON).forEach((i, k) => ofrece(i, k * 0.16))
}
/** Vuelve a abrir los stickers desde la consola terminada. */
export async function abreStickers() {
  const t = nuevoTurno(), s = estado(); suena.elige(); s.set({ fin: 'stickers', bolsa: 2, ocupado: true, dialogo: null, explota: 0 }); empieza(t); gsap.killTweensOf(tuerca)
  const g = lugarGato(); enTierra = true; Object.assign(tuerca, { y: 0, mece: 0 }); gsap.to(tuerca, { x: g.x, z: g.z, duration: reducido ? 0.01 : 0.8, ease: 'power1.inOut' }); if (!reducido) gsap.fromTo(tuerca, { salto: 0 }, { salto: 5, duration: 0.4, yoyo: true, repeat: 1, ease: 'sine.out' })
  dice(tx('pegaOtra')); await espera(reducido ? 0.2 : 1); if (!vigente(t)) return
  const faltan = TODOS.filter(i => !estado().pegados.some(p => p.s === i)); faltan.forEach((i, k) => ofrece(i, k * 0.1)); await espera(0.2); if (vigente(t)) estado().set({ ocupado: false })
}
export const repiteSorpresa = () => { const s = estado(); if (s.fin === 'stickers') dice(tx(s.bolsa === 1 ? 'pegaCorazon' : s.pegados.length === STICKERS.length ? 'pegaTodos' : 'pegaMas')) }
/** Listo: el gato junta los que sobraron, se va volando con ellos y deja la consola libre. */
export async function terminaStickers() {
  if (!quieto() || estado().bolsa !== 2) return; const t = nuevoTurno(); suena.elige(); cancelaSticker(); calla(); estado().set({ fin: 'gato', ocupado: true })
  const quedan = TODOS.filter(i => est[i].modo === 'casa'); quedan.forEach((i, k) => { const s = sueltos[i]; gsap.killTweensOf(s); cambia(i, 'gato', 0.5, { arco: 2, delay: k * 0.07, ease: 'power2.in', fin: () => { s.visible = false; suena.iman() } }); gsap.to(s, { escala: 0.25, ry: Math.PI * 2, duration: 0.5, delay: k * 0.07, ease: 'power2.in' }) })
  await espera(quedan.length ? 0.6 + quedan.length * 0.07 : 0.1); if (!vigente(t)) return
  sprites.lanza('corazon', V(0, 8, 0), 26, { colores: ROSAS, fuerza: 9, sube: 9, radio: 5, g: 3, vida: 1.8 }); if (!reducido) { await despega(); if (!vigente(t)) return }
  guardaStickers(); est.forEach(e => { e.modo = 'oculto' }); aLibre(false)
  gsap.killTweensOf(tuerca); Object.assign(tuerca, { ...EN_PASTO, y: reducido ? 0 : 30, salto: reducido ? 0 : 1.2, mece: 0 }); if (!reducido) { gsap.to(tuerca, { y: 0, duration: 2.4, delay: 0.6, ease: 'sine.out' }); gsap.to(tuerca, { salto: 0, duration: 0.25, delay: 2.85 }) }
}

const qa = new THREE.Quaternion(), ea = new THREE.Euler(), pa = new THREE.Vector3()
export function cuadroSorpresa(dt: number) {
  const s = estado(), k = 1 - Math.exp(-dt * 5), T = toma(), f = (a: 'x' | 'y' | 'z' | 'w' | 'h' | 'zoom' | 'abajo' | 'lado', b: number, e: number) => { const q = b - camara[a]; camara[a] = Math.abs(q) < e ? b : camara[a] + q * k }
  explosion.v = Math.max(0, explosion.v - dt * 3); post.uNoche.value = Math.max(0, Math.min(1, (explosion.v - 0.12) / 0.3)); comun.uClaro.value = 1
  punto(0, -T.cy, 0, pa); f('x', pa.x, 0.004); f('y', pa.y, 0.004); f('z', pa.z, 0.004); f('w', medida.w / ESCALA, 0.02); f('h', 0.5, 0.02); f('abajo', 0, 0.002); f('zoom', 1, 0.002); f('lado', 0, 0.0005)
  // consola de frente, calzada con la grilla de pixeles
  qa.copy(MIRA).multiply(inv.setFromEuler(ea.set(pose.gx, pose.gy, 0, 'XYZ'))).multiply(inv.setFromAxisAngle(n.set(0, 1, 0), pose.giro)); marcos.heroe.s = 1
  if (pose.entra < 1) { marcos.heroe.q.slerpQuaternions(q0, qa, pose.entra); marcos.heroe.p.lerpVectors(p0, CENTRO, pose.entra) } else { marcos.heroe.q.copy(qa); aGrilla(marcos.heroe.p.copy(CENTRO)) }
  reloj += dt; while (reloj > 1 / 12) { reloj -= 1 / 12; paso++ }
  if (mano.i >= 0) mano.vx *= Math.exp(-dt * 9)
  const toca = mano.i >= 0 ? sueltos[mano.i].p : null; tuerca.mira.copy(toca ?? (s.fin === 'stickers' ? CENTRO : pa.copy(CENTRO).addScaledVector(CERCA, 14)))
  for (const i of TODOS) {
    const e = est[i], u = sueltos[i]; if (e.modo === 'oculto' || !u.visible) continue
    if (e.modo === 'gato') enElGato(destino)
    else if (e.modo === 'casa') { const [x, y] = T.casas[i]; punto(x, y + Math.round(Math.sin(paso * 0.2 + i * 1.7) * 2), DELANTE, destino) }
    else if (e.modo === 'sobre' && mano.en) sobreConsola_(mano.en, 0.7, destino)
    else { const p = enPlanoCm(mano.x, mano.y); destino.copy(marcos.heroe.p).addScaledVector(DER, p.x + mano.ax).addScaledVector(ARR, p.y + mano.ay + mano.sube).addScaledVector(CERCA, DELANTE) }
    u.p.lerpVectors(e.desde, destino, e.t).addScaledVector(ARR, Math.sin(Math.PI * Math.min(1, Math.max(0, e.t))) * e.arco)
    const libre = e.modo === 'mano', r = libre ? Math.max(-0.35, Math.min(0.35, -mano.vx * 0.02)) : e.modo === 'gato' && !enTierra ? -tuerca.mece * 1.4 : 0
    u.rz = Math.abs(r) < 0.02 ? 0 : r; const c = libre ? 0.7 : e.modo === 'gato' ? 0.35 : 0; u.curva += (c - u.curva) * Math.min(1, dt * 14); if (Math.abs(u.curva - c) < 0.02) u.curva = c
  }
}
