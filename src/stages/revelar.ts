import * as THREE from 'three'
import gsap from 'gsap'
import { suena, vibra } from '../audio'
import { FIRMA, MENSAJE, NOMBRE } from '../config'
import { cam, camara, encuadra, giroCamara } from '../engine/camara'
import { medida } from '../engine/medida'
import { comun } from '../engine/pixelMaterial'
import { post, visor } from '../engine/pipeline'
import { ARRIBA, explosion, frenaMarco, marcos, mueveMarco, ponEn, vivas } from '../engine/poses'
import { sprites } from '../engine/sprites'
import { pintaNombre } from '../models/calcos'
import { codificaPegados } from '../models/stickers'
import { apagada, boton, empieza, enciende, lcd, pantallaCalco, planta, portada, quiere, reposo, salta } from '../models/pantalla'
import { CARTUCHOS, PIEZAS, type PiezaId } from '../parts'
import { cartuchoPuesto } from '../reglas'
import { flecha, herramienta, tuerca } from '../scene/Extras'
import { SUELO_Y } from '../scene/flora'
import { mundo } from '../scene/Mundo'
import { regalo } from '../scene/Regalo'
import { anota, CARTUCHO_DE, codifica, COMPLETA, esperado, estado, idiomaActual, reducido, t as tx, type JuegoId } from '../store'
import { tonoFrente, tonoPantalla } from '../tonos'
import type { Tecla } from '../juegos/tipos'
import { alto, ALTURA, bajoPuntero, base, deFrente, EN_PASTO, led, mide, sacude, V } from './comun'
import { di, espera, nuevoTurno, vigente } from './dialogo'
import { cuadroSorpresa, sorpresa } from './sorpresa'

/* LA CONSOLA TERMINADA: el nombre, el encendido, el mensaje, el modo libre y los juegos. */
const P = new THREE.Vector3(), P2 = new THREE.Vector3()
export const libre = { vx: 0, vy: 0, base: 1.1, activo: false, zoom: 1 }
export const acercaConsola = (k: number) => { libre.zoom = Math.max(0.6, Math.min(4, libre.zoom * k)) }
const E = [4.6, 7.6, 1.9]
function alturaSegura() { // flota apenas sobre el pasto, sin tocarlo, en cualquier orientación
  const e = new THREE.Matrix4().makeRotationFromQuaternion(marcos.heroe.q).elements, y = Math.abs(e[1]) * E[0] + Math.abs(e[5]) * E[1] + Math.abs(e[9]) * E[2]
  return SUELO_Y + y + libre.base + explosion.v * (2 + Math.abs(e[9]) * 5)
}
function soloUnCartucho() { const c = cartuchoPuesto(estado()) ?? 'cartucho'; for (const k of CARTUCHOS) vivas[k].visible = k === c }
export async function iniciaRevelar(anim: boolean) {
  const t = nuevoTurno(), s = estado(), desde = s.etapa; if (!cartuchoPuesto(s) || !s.cerrada) s.set({ ...COMPLETA(cartuchoPuesto(s)) })
  s.set({ etapa: 'revelar', fin: 'sube', explota: 0, dialogo: null }); base(); gsap.killTweensOf(tuerca); s.set({ ocupado: true }); led(true); flecha.id = null; herramienta.visible = false; mundo.adornos = 1; mundo.bandejas = 1
  regalo.visible = false; comun.uFlor.value = 1; torno.v = libre.activo = false; libre.vx = libre.vy = 0; libre.zoom = 1; pintaNombre(s.nombre, tonoFrente(s.diseno)[3]); if (lcd.estado !== 'apagada' && !s.nombre) apagada(tonoPantalla(s.diseno))
  const llega = () => PIEZAS.forEach(p => { const v = vivas[p.id]; gsap.killTweensOf(v); ponEn(p.id, 'heroe'); v.visible = true; v.escala = 1; v.giro = p.id === 'bat2' || p.id === 'bat4' ? 1 : 0; soloUnCartucho() })
  if (anim && !reducido) {
    marcos.heroe.p.copy(marcos.frente.p); marcos.heroe.q.copy(marcos.frente.q); marcos.heroe.s = 1; llega(); explosion.v = 0
    encuadra({ x: 0, z: 0, y: 7, az: 45, el: 30, lado: 0, ...mide(27, 19) }, 1.4); suena.voltea()
    const a = { t: 0 }, p0 = marcos.heroe.p.clone(), q0 = marcos.heroe.q.clone(), g = new THREE.Quaternion()
    gsap.to(a, { t: 1, duration: 2.6, ease: 'power2.inOut', onUpdate: () => { const k = Math.min(1, a.t * 1.6); marcos.heroe.p.set(p0.x * (1 - k), p0.y + 6.5 * k, p0.z * (1 - k)); marcos.heroe.q.slerpQuaternions(q0, ARRIBA, a.t).premultiply(g.setFromAxisAngle(V(0, 1, 0), a.t * Math.PI * 4)); tuerca.mira.copy(marcos.heroe.p) } })
    for (let i = 0; i < 5; i++) setTimeout(() => vigente(t) && sprites.lanza('brillo', marcos.heroe.p.clone(), 8, { colores: ['#ffffff', '#fff0a0', '#8fe3f2'], fuerza: 10, sube: 3, radio: 7, g: 0, vida: 0.8 }), i * 450)
    await espera(1.5); if (!vigente(t)) return
    gsap.to(mundo, { mesa: 1, duration: 1, ease: 'none' }); gsap.to(comun.uClaro, { value: 1, duration: 1.6, delay: 0.4, ease: 'none' }); await espera(1.2); if (!vigente(t)) return
  } else {
    if (desde === 'elegir') { marcos.heroe.p.set(0, ALTURA, 0); marcos.heroe.q.copy(ARRIBA) } marcos.heroe.s = 1; llega(); explosion.v = 0; const d = desde === 'elegir' && !reducido ? 1 : 0
    encuadra({ x: 0, y: ALTURA, z: 0, az: 45, el: 30, lado: 0, ...mide(25, 17.6) }, d); gsap.to(mundo, { mesa: 1, duration: d, ease: 'none' }); gsap.to(comun.uClaro, { value: 1, duration: d * 1.3, ease: 'none' }); gsap.to(post.uNoche, { value: 0, duration: d }); if (!d) { mundo.mesa = 1; comun.uClaro.value = 1; post.uNoche.value = 0; marcos.heroe.p.set(0, SUELO_Y + 3, 0) }
  }
  Object.assign(tuerca, { ...EN_PASTO, y: 0, mece: 0, curioso: true })
  if (!s.nombre && NOMBRE) s.set({ nombre: NOMBRE })
  if (!estado().nombre && !s.visita) { await pideNombre(t); return }
  if (s.visita || s.retoque || desde === 'revelar') { aLibre(true); enciende(estado().nombre, tonoPantalla(s.diseno)); s.set({ retoque: false }); return }
  await cierre(t)
}
function plantate(d = 1.1) { const q = deFrente(-0.14); encuadra({ x: 0, y: ALTURA, z: 0, az: 45, el: 30, lado: 0, ...mide(23, 18.4) }, d); mueveMarco('heroe', V(0, ALTURA, 0), q, d); tuerca.mira.set(0, ALTURA, 0) }
async function pideNombre(t: number) { plantate(); await espera(1.1); if (!vigente(t)) return; estado().set({ fin: 'nombre', ocupado: false, dialogo: null }) }
/** Lo que se escribe aparece al tiro en la carcasa. */
export function pruebaNombre(n: string) { pintaNombre(n, tonoFrente(estado().diseno)[3]) }
export async function confirmaNombre(n: string) {
  const t = nuevoTurno(), s = estado(); s.set({ nombre: n, fin: 'graba' }); const tono = tonoFrente(s.diseno)[3]; pintaNombre('', tono)
  for (let i = 1; i <= n.length; i++) { await espera(reducido ? 0.04 : 0.2); if (!vigente(t)) return; pintaNombre(n, tono, i); suena.graba(i); sacude(1, 0); P.set(-3.6 + i * 0.64, -0.4, 1.8).applyQuaternion(marcos.heroe.q).add(marcos.heroe.p); sprites.lanza('brillo', P, 5, { colores: ['#ffffff', '#ffd45c'], fuerza: 5, sube: 4, g: 8, vida: 0.45 }) }
  post.uSacude.value.set(0, 0); await espera(0.4); if (vigente(t)) await cierre(t)
}
const mensaje = () => { if (esperado(estado().nombre)) return [tx('regaloDe')]; const m = MENSAJE[idiomaActual()]; return m.map((l, i) => l + (i === m.length - 1 ? `\n${FIRMA}` : '')) }
async function cierre(t: number) {
  const s = estado(), amor = esperado(s.nombre); s.set({ fin: 'graba', dialogo: null, ocupado: true }); plantate(0.8); await espera(0.7); if (!vigente(t)) return
  // acercamiento: un pixel de la pantalla de la consola calza con uno de la escena
  P.set(-0.05, 3.15, 1.6).applyQuaternion(deFrente())
  encuadra({ x: P.x, y: ALTURA + P.y, z: P.z, abajo: 0, w: medida.w / 15.625, h: 1, zoom: 1 }, reducido ? 0 : 0.9); mueveMarco('heroe', V(0, ALTURA, 0), deFrente(), reducido ? 0 : 0.9); await espera(reducido ? 0.1 : 0.95); if (!vigente(t)) return
  enciende(s.nombre, tonoPantalla(s.diseno)); await espera(1); if (!vigente(t)) return
  const d = suena.melodia(); setTimeout(() => { if (vigente(t)) plantate(1.4) }, 1000 * (0.9 + s.nombre.length * 0.16 + (amor ? 2.6 : 1.1)))
  sprites.lanza('confeti', V(0, 12, 0), 70, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#a4e05a', '#b684f2'], fuerza: 14, sube: 10, radio: 8, vida: 2.6, g: 12, piso: SUELO_Y + 0.1 })
  for (let i = 0; i < 6; i++) setTimeout(() => vigente(t) && sprites.lanza('nota', V((Math.random() - 0.5) * 8, 8, (Math.random() - 0.5) * 8), 2, { colores: ['#ffffff', '#fff0a0'], fuerza: 3, sube: 8, g: 2, vida: 1.3 }), i * 700)
  if (amor) { // un corazón en la pantalla, y en vez del mensaje llega el gato con el regalo
    await espera(5.2 + s.nombre.length * 0.16); if (vigente(t)) await sorpresa(t); return
  }
  await espera(Math.max(3.4 + s.nombre.length * 0.16, Math.min(d, 5.6))); if (!vigente(t)) return; s.set({ fin: 'mensaje', ocupado: false })
  for (const l of mensaje()) { await di(l, undefined, true); if (!vigente(t)) return }
  sprites.lanza('corazon', V(0, 8, 0), 26, { colores: ['#ff4d74', '#ff7ab8', '#ffffff'], fuerza: 9, sube: 9, radio: 5, g: 3, vida: 1.8 })
  aLibre(false)
}
export function aLibre(rapido: boolean) { estado().set({ fin: 'libre', dialogo: null, ocupado: false, partida: null }); vista('isometrica', rapido ? 0.01 : 1.1) }
export function releeMensaje() { const t = nuevoTurno(); estado().set({ explota: 0, fin: 'mensaje' }); suena.menu(); void (async () => { for (const l of mensaje()) { await di(l, undefined, true); if (!vigente(t)) return } estado().set({ fin: 'libre', dialogo: null }) })() }
export function vista(v: 'isometrica' | 'frente' | 'atras', d = 0.7) {
  torno.v = libre.activo = false; libre.vx = libre.vy = 0; const q = v === 'isometrica' ? ARRIBA.clone() : deFrente(); if (v === 'atras') q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI))
  mueveMarco('heroe', V(0, marcos.heroe.p.y, 0), q, reducido ? 0 : d, { fin: () => { libre.activo = true } }); gsap.to(libre, { zoom: 1, duration: d })
}
/** De frente las capas se tapan entre sí: al empezar a separar, la consola se acuesta. */
export function inclinaSiHaceFalta() { P.set(0, 0, 1).applyQuaternion(marcos.heroe.q); if (Math.abs(P.dot(cam.getWorldDirection(P2))) > 0.8) vista('isometrica') }
/* Al arrastrarla, la consola gira como en un torno: a los lados sobre su eje largo, y arriba o abajo hacia
   quien mira. Lo que traía de ladeada (`c`) se endereza sola, así que nunca queda chueca. */
const torno = { v: false, a: 0, b: 0, c: 0 }, gq = new THREE.Quaternion(), ge = new THREE.Euler(), vuelta = (r: number) => Math.atan2(Math.sin(r), Math.cos(r))
export function tomaConsola() {
  frenaMarco('heroe'); libre.activo = sosteniendo.v = true; libre.vx = libre.vy = 0; if (torno.v) return
  ge.setFromQuaternion(gq.copy(FRENTE).invert().multiply(marcos.heroe.q), 'XYZ'); const { x: b, y: a, z: c } = ge, otra = Math.abs(vuelta(c + Math.PI)) < Math.abs(c) // cada orientación tiene dos lecturas: va la menos ladeada
  Object.assign(torno, otra ? { v: true, a: Math.PI - a, b: vuelta(b + Math.PI), c: vuelta(c + Math.PI) } : { v: true, a, b, c })
}
export function giraConsola(dx: number, dy: number) { torno.a += dx * 0.0085; torno.b = Math.max(-1.15, Math.min(1.15, torno.b + dy * 0.0075)) }

/* ---------- jugar ---------- */
const PPCM = 15.625 // la pantalla mide 5,12 cm: a esta escala ocupa 80 pixeles de la escena; al doble, los 160 que tiene
/** Escala entera y centro de la toma de juego, según el tamaño de la ventana. Si cabe, las instrucciones van al lado. */
export function tomaJuego(cerca: boolean) {
  let k = 1; for (const n of [2, 3]) if (medida.h / (n * PPCM) >= 7.4 && medida.w / (n * PPCM) >= 7.7) k = n
  const completa = medida.h / (k * PPCM) >= 15.6; if (!cerca && !completa) k = medida.h / (2 * PPCM) >= 15.6 && medida.w / (2 * PPCM) >= 9.4 ? 2 : 1
  const pp = k * PPCM, h = medida.h / pp, px = medida.factor / medida.dpr, cm = pp * px, m = px * 4, W = innerWidth, panel = medida.t * 150
  const corre = Math.max(0, Math.min(panel + m * 2 + 4.6 * cm - W / 2, W / 2 - 2.56 * cm - m * 2)), alLado = !alto() && W / 2 + corre - 2.75 * cm >= panel + m * 2
  return { pp, cy: h >= 15.6 ? (alto() ? -1.1 : 0) : alLado ? 3.15 : 8.1 - h / 2, completa, alLado, lado: alLado ? corre / W : 0 }
}
export async function juega(j: JuegoId) {
  const t = nuevoTurno(), s = estado(), c = CARTUCHO_DE[j], puesto = cartuchoPuesto(s); suena.elige(); torno.v = libre.activo = false; libre.vx = libre.vy = 0; s.set({ ocupado: true, explota: 0, dialogo: null, tarjeta: null })
  if (puesto !== c) { await cambiaCartucho(t, puesto, c); if (!vigente(t)) return }
  portada(j); lcd.alTerminar = termino; estado().set({ fin: 'juego', ocupado: false, partida: { juego: j, empezo: false, fin: false, puntos: 0, nuevo: false, cerca: true } }); mueveMarco('heroe', V(0, ALTURA, 0), deFrente(), reducido ? 0 : 0.7); tuerca.mira.set(0, ALTURA, 0)
}
/** El cartucho sale por arriba, el otro cae en su lugar. */
async function cambiaCartucho(t: number, viejo: PiezaId | undefined, c: PiezaId) {
  const d = reducido ? 0.01 : 1; mueveMarco('heroe', V(0, ALTURA, 0), deFrente(-0.1).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI)), 0.55 * d); lcd.estado = 'apagada'; apagada(tonoPantalla(estado().diseno)); await espera(0.55 * d); if (!vigente(t)) return
  if (viejo) { const v = vivas[viejo]; suena.desliza(); await new Promise<void>(r => gsap.to(v, { desliza: 7, duration: 0.32 * d, ease: 'power2.in', onComplete: r })); gsap.to(v, { escala: 0.02, desliza: 11, duration: 0.2 * d, onComplete: () => { v.visible = false; v.desliza = 0; v.escala = 1 } }); if (!vigente(t)) return }
  const n = vivas[c]; ponEn(c, 'heroe'); n.visible = true; n.escala = 0.02; n.desliza = 11; gsap.to(n, { escala: 1, desliza: 6.4, duration: 0.24 * d, ease: 'back.out(2)' }); await espera(0.3 * d); if (!vigente(t)) return
  suena.desliza(); await new Promise<void>(r => gsap.to(n, { desliza: 0, duration: 0.3 * d, ease: 'power3.in', onComplete: r })); suena.encaja(6); vibra(30); sacude(1, 2)
  const s = estado(); s.set({ puestas: [...s.puestas.filter(k => !CARTUCHOS.includes(k)), c] }); await espera(0.18 * d)
}
function termino(j: JuegoId, puntos: number) {
  const nuevo = anota(j, puntos), p = estado().partida; if (p) estado().set({ partida: { ...p, fin: true, puntos, nuevo } }); if (!nuevo) return
  setTimeout(() => { if (estado().partida?.fin) { suena.abre(); sprites.lanza('confeti', V(0, 12, 0), 60, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#a4e05a'], fuerza: 12, sube: 10, radio: 7, vida: 2.2, g: 12, piso: SUELO_Y + 0.1 }) } }, 900)
}
export function otraVez() { suena.elige(); empieza() }
export function vuelveAPortada() { const p = estado().partida; if (p) { portada(p.juego); suena.menu() } }
export function sale() { nuevoTurno(); sueltaTodo(); reposo(); suena.menu(); aLibre(false) }
export const cambiaToma = () => { const p = estado().partida; if (p) { suena.menu(); estado().set({ partida: { ...p, cerca: !p.cerca } }) } }

export function cuadroRevelar(dt: number) {
  const s = estado(); visor.obj = null; if (s.fin === 'gato' || s.fin === 'stickers') { cuadroSorpresa(dt); return } if (s.fin !== 'libre' && s.fin !== 'mensaje' && s.fin !== 'juego') return
  const k = 1 - Math.exp(-dt * (s.fin === 'juego' ? 8 : 6)), f = (a: 'x' | 'y' | 'z' | 'w' | 'h' | 'zoom' | 'abajo' | 'lado', b: number, e = 0.01) => { const d = b - camara[a]; camara[a] = Math.abs(d) < e ? b : camara[a] + d * k }
  const e = s.explota; explosion.v += (e - explosion.v) * (1 - Math.exp(-dt * 9)); if (Math.abs(e - explosion.v) < 0.002) explosion.v = e; post.uNoche.value = THREE.MathUtils.clamp((explosion.v - 0.12) / 0.3, 0, 1)
  if (s.fin === 'juego') {
    const j = tomaJuego(s.partida?.cerca ?? true); P.set(0, j.cy, 1.6).applyQuaternion(FRENTE); f('x', P.x, 0.004); f('y', ALTURA + P.y, 0.004); f('z', P.z, 0.004); f('w', medida.w / j.pp, 0.02); f('h', 0.5); f('abajo', 0, 0.002); f('zoom', 1, 0.002); f('lado', j.lado, 0.0005)
    visor.obj = vivas.pantalla.obj; visor.tex = pantallaCalco.t; visor.tonos = lcd.tonos
    const p = s.partida, empezo = lcd.estado !== 'titulo', fin = lcd.estado === 'fin'; if (p && (p.empezo !== empezo || (p.fin && !fin))) s.set({ partida: { ...p, empezo, fin } }); return
  }
  if (libre.activo && torno.v) {
    if (!sosteniendo.v && Math.hypot(libre.vx, libre.vy) > 2) { giraConsola(libre.vx * dt, libre.vy * dt); const g = Math.exp(-dt * 3.2); libre.vx *= g; libre.vy *= g }
    torno.c *= Math.exp(-dt * 7); marcos.heroe.q.copy(FRENTE).multiply(gq.setFromEuler(ge.set(torno.b, torno.a, torno.c, 'XYZ')))
  }
  if (s.fin === 'libre' && !s.ocupado) {
    const m = mide(25 + explosion.v * 5, 17.6 + explosion.v * 7.4), y = alturaSegura(); marcos.heroe.p.y += (y - marcos.heroe.p.y) * k; if (torno.v) { marcos.heroe.p.x *= 1 - k; marcos.heroe.p.z *= 1 - k } f('x', 0); f('z', 0); f('y', marcos.heroe.p.y + explosion.v * 0.4 - 0.4); f('w', m.w); f('h', m.h); f('abajo', alto() ? 0.38 : m.abajo, 0.0005); f('zoom', libre.zoom); f('lado', 0, 0.0005); tuerca.mira.copy(marcos.heroe.p)
  }
}
const FRENTE = giroCamara()
export const sosteniendo = { v: false }

/* ---------- botones ---------- */
const APRETABLES: PiezaId[] = ['botonA', 'botonB', 'start', 'select', 'cruceta']
type Dir = 'izq' | 'der' | 'arr' | 'aba'
const TECLA: Partial<Record<PiezaId, Tecla>> = { botonA: 'a', botonB: 'b', start: 'start', select: 'select' }
/** Cada dedo o tecla sostiene su propio botón. */
const manos = new Map<string, { id: PiezaId; t: Tecla }>()
export function aprieta(quien: string, id: PiezaId, dir?: Dir) {
  const t = (id === 'cruceta' ? dir ?? 'der' : TECLA[id]!) as Tecla; if (manos.has(quien)) desaprieta(quien); manos.set(quien, { id, t }); const v = vivas[id]; gsap.killTweensOf(v, 'aprieta'); gsap.to(v, { aprieta: 1, duration: 0.05 }); vibra(8)
  if (boton(t, true)) return
  if (id === 'cruceta') { suena.boton({ izq: 0, arr: 1, der: 2, aba: 4 }[t as Dir]); lcd.izq = t === 'izq'; lcd.der = t === 'der'; if (t === 'arr') salta(); if (t === 'aba') quiere() }
  if (id === 'botonA') { suena.boton(5); salta() } if (id === 'botonB') { suena.boton(3); planta() } if (id === 'start') { suena.boton(7); lcd.noche = !lcd.noche } if (id === 'select') { suena.boton(6); quiere() }
}
export function desaprieta(quien: string) { const m = manos.get(quien); if (!m) return; manos.delete(quien); boton(m.t, false); if (m.t === 'izq') lcd.izq = false; if (m.t === 'der') lcd.der = false; if ([...manos.values()].some(k => k.id === m.id)) return; const v = vivas[m.id]; gsap.killTweensOf(v, 'aprieta'); gsap.to(v, { aprieta: 0, duration: 0.09 }) }
export const sueltaTodo = () => [...manos.keys()].forEach(desaprieta)
const lado = (p: THREE.Vector3): Dir => Math.abs(p.x) > Math.abs(p.y) ? (p.x < 0 ? 'izq' : 'der') : p.y > 0 ? 'arr' : 'aba'
export function presiona(quien: string, x: number, y: number): boolean {
  const s = estado(); if ((s.fin !== 'libre' && s.fin !== 'juego') || explosion.v > 0.6) return false
  P.set(0, 0, 1).applyQuaternion(marcos.heroe.q); if (P.dot(cam.getWorldDirection(P2)) > -0.2) return false
  const h = bajoPuntero(x, y, APRETABLES, s.fin === 'juego' ? 12 : 3); if (h) { aprieta(quien, h.id, h.id === 'cruceta' ? lado(h.p) : undefined); return true }
  if (s.fin === 'juego' && lcd.estado !== 'juego' && bajoPuntero(x, y, ['pantalla'], 0)) { boton('start', true); return true } // tocar la pantalla también empieza
  return false
}
/** El dedo puede deslizarse por la cruceta sin levantarse. */
export function deslizaPresion(quien: string, x: number, y: number) { const m = manos.get(quien); if (m?.id !== 'cruceta') return; const h = bajoPuntero(x, y, ['cruceta'], 40); if (!h) return; const d = lado(h.p); if (d !== m.t && Math.hypot(h.p.x, h.p.y) > 0.35) aprieta(quien, 'cruceta', d) }

/** Quien abre el link ve esta consola, su nombre y sus récords; nunca el mensaje. */
export const linkCompartido = () => { const s = estado(), h = new URLSearchParams({ c: codifica(s.diseno), v: '1', n: s.nombre }); if (cartuchoPuesto(s) === 'cartucho2') h.set('j', '2'); if (s.pegados.length) h.set('s', codificaPegados(s.pegados)); if (s.records.gatobra) h.set('g', String(s.records.gatobra)); if (s.records.cablebra) h.set('b', String(s.records.cablebra)); return location.origin + location.pathname.replace(/index\.html$/, '') + '#' + h.toString() }
