import * as THREE from 'three'
import gsap from 'gsap'
import { suena, vibra } from '../audio'
import { DIFICULTAD as D, type Idioma } from '../config'
import { camara, encuadra } from '../engine/camara'
import { comun } from '../engine/pixelMaterial'
import { post } from '../engine/pipeline'
import { ARRIBA, explosion, marcos, ponEn, vivas } from '../engine/poses'
import { sprites } from '../engine/sprites'
import { apagada } from '../models/pantalla'
import { PIEZAS } from '../parts'
import { EN_MESA, herramienta, tuerca } from '../scene/Extras'
import { mundo } from '../scene/Mundo'
import { CAJA, papeles, regalo, reiniciaRegalo, rompe } from '../scene/Regalo'
import { estado, reducido, t as tx, TACTIL, VACIO } from '../store'
import { tonoPantalla } from '../tonos'
import { alto, base, mide, sacude, V } from './comun'
import { avanzaCorte, cortando, cuadroCorte, iniciaCorte, limpiaCorte } from './corte'
import { calla, di, dice, espera, nuevoTurno, vigente } from './dialogo'
import { iniciaElegir } from './elegir'
import { iniciaRevelar } from './revelar'

function mesaLimpia() {
  gsap.killTweensOf(tuerca); mundo.mesa = 0; mundo.adornos = 0; mundo.bandejas = 1; post.uNoche.value = 0; comun.uFlor.value = 0; comun.uClaro.value = 0; explosion.v = 1
  marcos.heroe.p.set(0, 12, 0); marcos.heroe.q.copy(ARRIBA); marcos.heroe.s = 1
  PIEZAS.forEach(p => { ponEn(p.id, 'heroe'); vivas[p.id].visible = false }); apagada(tonoPantalla(estado().diseno)); Object.assign(tuerca, { ...EN_MESA, salto: 0, mece: 0 })
}
/** Antes de todo: elegir el idioma, con el gato esperando en la mesa vacía. */
export function iniciaIdioma() {
  nuevoTurno(); base(); mesaLimpia(); regalo.visible = false; herramienta.visible = true; tuerca.curioso = true
  Object.assign(camara, { x: -12.6, z: 3.4, y: 3.6, az: 45, el: 30, lado: 0, ...mide(21, 12, 0.2) }); if (alto()) Object.assign(camara, { x: -16.2, z: 4.2, w: 13 }); tuerca.mira.set(12, 7, 14)
}
export function eligeIdioma(i: Idioma) { const primera = estado().etapa === 'idioma'; estado().set({ idioma: i }); suena.elige(); if (!primera) return; if (estado().visita) void iniciaRevelar(false); else iniciaRegalo() }

/* La barra tiene cuatro partes: tres papeles, que se rompen a clics, y la cinta, que se corta. */
const PAPELES = papeles.length
let barra = 0, nivel = 0, ultimo = 0, ritmo = 1, toques = 0, abriendo = false, turno = 0
export function iniciaRegalo() {
  const t = turno = nuevoTurno(); base(); limpiaCorte(); estado().set({ ...VACIO, etapa: 'regalo', barra: 0, retoque: false, fin: 'sube', explota: 0, pegados: [], bolsa: 0 })
  barra = 0; nivel = 0; ultimo = 0; toques = 0; abriendo = false; mesaLimpia(); reiniciaRegalo(); herramienta.visible = true; tuerca.curioso = false; tuerca.mira.set(0, 5, 0)
  Object.assign(camara, { x: 0, y: 0, z: 0, az: 45, el: 30, w: 66, h: 40, lado: 0, abajo: 0.25 }); encuadra({ y: 3.2, ...mide(39, 21) }, reducido ? 0 : 1.8, 'power3.inOut')
  regalo.alto = 26; gsap.to(regalo, { alto: 0, duration: reducido ? 0.01 : 0.9, delay: reducido ? 0 : 0.9, ease: 'bounce.out', onComplete: () => { if (vigente(t)) { sacude(1, 4); suena.golpe(0) } } })
  dice(tx(TACTIL ? 'llegaTactil' : 'llega'))
}
/** Al cambiar de idioma, el texto en pantalla también cambia. */
export function repiteRegalo() { if (!abriendo) dice(nivel ? tx((['capa1', 'capa2', 'corta'] as const)[nivel - 1]) : tx(TACTIL ? 'llegaTactil' : 'llega')) }
export function toca(donde?: THREE.Vector3) {
  if (cortando()) { avanzaCorte(); return } if (abriendo || nivel >= PAPELES || regalo.alto > 1) return
  const t = performance.now() / 1000, dt = t - ultimo; ultimo = t; toques++
  ritmo = dt < 1 ? ritmo * 0.6 + (1 / Math.max(dt, 0.06)) * 0.4 : 1
  barra = Math.min(PAPELES / 4, barra + D.subidaPorToque * (0.6 + 0.4 * Math.min(ritmo / D.ritmoIdeal, 1)))
  suena.golpe(toques); vibra(8)
  const p = donde ?? V(CAJA.x * (Math.random() - 0.3), CAJA.y * 0.8, CAJA.z)
  sprites.lanza('papel', p, 2, { colores: papeles[Math.min(PAPELES - 1, nivel)].colores, fuerza: 7, sube: 9, vida: 0.9, piso: 0.1 })
  sprites.lanza('confeti', p, 2, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff'], fuerza: 8, sube: 11, vida: 1.1, piso: 0.1 })
  if (!reducido) {
    const s = toques % 2 ? 1 : -1; gsap.killTweensOf(regalo.giro); gsap.killTweensOf(regalo, 'aplasta')
    regalo.giro.set((Math.random() - 0.5) * 0.08, s * 0.07, s * 0.06); gsap.to(regalo.giro, { x: 0, y: 0, z: 0, duration: 0.5, ease: 'elastic.out(1.2, 0.3)' })
    regalo.aplasta = 0.1; gsap.to(regalo, { aplasta: 0, duration: 0.45, ease: 'elastic.out(1.3, 0.35)' })
  }
  const n = Math.min(PAPELES, Math.floor(barra * 4 + 1e-6)); if (n > nivel) subeNivel(n); muestraBarra()
}
function muestraBarra() { const b = Math.floor(barra * 20 + 1e-6) / 20; if (estado().barra !== b) estado().set({ barra: b }); regalo.rasga = nivel < PAPELES ? 0.16 + (barra * 4 - nivel) * 0.42 : 0 }
function subeNivel(n: number) {
  nivel = n; suena.rasga(); sacude(1, 5); vibra(40); rompe(n - 1); regalo.capa = n
  if (n === 1) gsap.to(regalo, { cinta: 1, duration: 0.5 })
  if (n < PAPELES) { repiteRegalo(); return }
  calla(); void iniciaCorte(turno, k => { barra = (PAPELES + k) / 4; muestraBarra() }, () => void abre())
}
async function abre() {
  const t = nuevoTurno(); abriendo = true; estado().set({ ocupado: true, barra: 1 }); calla(); await espera(0.45); if (!vigente(t)) return
  suena.abre(); gsap.to(regalo, { aplasta: 0.22, duration: 0.35, ease: 'power2.out' }); await espera(0.4); if (!vigente(t)) return
  gsap.to(regalo, { aplasta: 0, duration: 0.5, ease: 'elastic.out(1.4, 0.3)' }); gsap.to(regalo, { tapas: 1, duration: 0.5, ease: 'back.out(2)' }); sacude(2, 7); vibra(120)
  sprites.lanza('confeti', V(0, 8, 0), 90, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#a4e05a', '#b684f2'], fuerza: 16, sube: 26, radio: 4, vida: 2.4, piso: 0.1 })
  sprites.lanza('brillo', V(0, 10, 0), 26, { colores: ['#ffffff', '#fff0a0'], fuerza: 12, sube: 14, radio: 5, vida: 1.2, g: 2 })
  vuelanPiezas(); tuerca.curioso = true; tuerca.mira.set(0, 13, 0); encuadra({ x: 0, z: 0, y: 12.4, el: 30, ...mide(28, 24.5) }, 1.5)
  gsap.to(post.uNoche, { value: 1, duration: 1.1, delay: 0.5, ease: 'none' }); gsap.to(regalo, { disuelve: 1, duration: 0.8, delay: 0.8, ease: 'none', onComplete: () => { regalo.visible = false } })
  setTimeout(() => { if (vigente(t)) { mundo.adornos = 1; herramienta.visible = false } }, 1700)
  suena.noche(true); await espera(2.3); if (!vigente(t)) return
  await di(tx('abre1')); if (!vigente(t)) return
  await di(tx('abre2')); if (!vigente(t)) return
  await di(tx('abre3')); if (!vigente(t)) return
  iniciaElegir()
}
function vuelanPiezas() {
  const o = V(0, 5, 0).sub(marcos.heroe.p).applyQuaternion(marcos.heroe.q.clone().invert())
  PIEZAS.forEach((p, i) => {
    const v = vivas[p.id]; ponEn(p.id, 'heroe'); v.visible = p.id !== 'cartucho2'; v.mezcla = 0; v.p.copy(o); v.q.setFromEuler(new THREE.Euler(Math.random() * 5, Math.random() * 5, Math.random() * 5)); v.escala = 0.05
    const d = 0.1 + (i * 7) % 32 * 0.028; gsap.to(v, { mezcla: 1, duration: 1.15, delay: d, ease: 'back.out(1.25)', onStart: () => suena.vuela(i) }); gsap.to(v, { escala: 1, duration: 0.7, delay: d, ease: 'power2.out' })
  })
}
export function cuadroRegalo(dt: number) {
  if (cortando()) { cuadroCorte(dt); return } if (abriendo || nivel >= PAPELES) return; const t = performance.now() / 1000
  if (ultimo && t - ultimo > D.pausaAntesDeBajar) { barra = Math.max(nivel / 4, barra - (nivel === PAPELES - 1 ? D.bajadaFinal : D.bajada) * dt); muestraBarra() }
}
