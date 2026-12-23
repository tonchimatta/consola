import gsap from 'gsap'
import { suena, vibra } from '../audio'
import { encuadra } from '../engine/camara'
import { comun } from '../engine/pixelMaterial'
import { post } from '../engine/pipeline'
import { ABAJO, ARRIBA, explosion, marcos, ponEn, viaja, vivas } from '../engine/poses'
import { sprites } from '../engine/sprites'
import { geometria } from '../models/consola'
import { apagada } from '../models/pantalla'
import { PIEZAS, RANURA, RANURAS, type PiezaId, type Ranura } from '../parts'
import { EN_MESA, flecha, tuerca } from '../scene/Extras'
import { mundo } from '../scene/Mundo'
import { regalo } from '../scene/Regalo'
import { estado, reducido } from '../store'
import { base as sinMarca, esTranslucido, tonoPantalla, type Diseno } from '../tonos'
import { alto, bajoPuntero, base, led, mide, V } from './comun'
import { iniciaArmar } from './armar'
import { calla, nuevoTurno, vigente } from './dialogo'
import { iniciaRevelar } from './revelar'

/* Las piezas de color, sueltas sobre la mesa y vistas casi desde arriba. */
const MUESTRA = new Map<PiezaId, { x: number; z: number; e: number; cara: 'frente' | 'atras'; r: Ranura }>(RANURAS.flatMap(r => r.piezas.map(p => [p.id, { ...p, r: r.id }] as const)))
const EXPUESTAS = [...MUESTRA.keys()]
let lista = false
/** El gato se corre para no tapar las piezas. */
const ABAJO_IZQ = { x: -15.2, z: 12 }

function toma(d: number) {
  const m = RANURA[estado().ranura].piezas[0], chica = innerWidth < 720
  encuadra(chica ? { x: m.x, z: m.z + 0.5, y: 0.6, az: 0, el: 60, lado: 0, w: Math.max(12, 9.6 * m.e), h: 15, abajo: 0.36 } : { x: 2.1, z: 0.9, y: 0.6, az: 0, el: 60, lado: 0, ...mide(alto() ? 48 : 41, 20.4, alto() ? 0.3 : 0.27) }, d)
}
export function iniciaElegir(anim = true) {
  const t = nuevoTurno(); const s = estado(), desde = s.etapa; s.set({ etapa: 'elegir', fin: 'sube', explota: 0 }); base(); calla(); regalo.visible = false; lista = false
  apagada(tonoPantalla(s.diseno)); led(false); const d = anim && !reducido ? 1.1 : 0
  gsap.to(post.uNoche, { value: 0, duration: d * 0.8, ease: 'none' }); gsap.to(mundo, { mesa: 0, duration: d * 0.8, ease: 'none' }); mundo.adornos = 1; mundo.bandejas = 1; gsap.to(comun.uClaro, { value: 0, duration: d }); suena.noche(false)
  gsap.killTweensOf(tuerca); if (d) gsap.to(tuerca, { ...ABAJO_IZQ, duration: 0.5, ease: 'power1.inOut' }); else Object.assign(tuerca, ABAJO_IZQ); Object.assign(tuerca, { y: EN_MESA.y, visible: true, curioso: true })
  PIEZAS.forEach((p, i) => {
    const v = vivas[p.id], m = MUESTRA.get(p.id); if (v.marco !== 'heroe') ponEn(p.id, 'heroe'); if (!d) v.escala = m ? m.e : 0; v.visible = true; gsap.killTweensOf(v)
    if (!m) { viaja(p.id, V(v.obj?.position.x ?? 0, -4, v.obj?.position.z ?? 0), v.obj?.quaternion.clone() ?? ARRIBA, d * 0.7 || 0.01, { fin: () => { v.visible = false } }); gsap.to(v, { escala: 0.01, duration: d * 0.6 }); return }
    const b = geometria(p.id).boundingBox!, y = 0.08 + (m.cara === 'frente' ? -b.min.z : b.max.z) * m.e
    viaja(p.id, V(m.x, y, m.z), (m.cara === 'frente' ? ARRIBA : ABAJO).clone(), d * 0.75 || 0.01, { arco: d ? 3 : 0, delay: d * 0.2 + (d ? i * 0.02 : 0) }); gsap.to(v, { escala: m.e, duration: d * 0.8 || 0.01, delay: d * 0.2 })
  })
  void desde; toma(d); setTimeout(() => { if (vigente(t)) { lista = true; explosion.v = 0; marcos.heroe.s = 1; eligeRanura(estado().ranura, true) } }, d * 1000 + 420)
}
export function eligeRanura(r: Ranura, callado = false) {
  const antes = estado().ranura; if (!callado) suena.menu(); estado().set({ ranura: r }); if (!lista) return
  for (const p of RANURA[antes].piezas) { const v = vivas[p.id]; gsap.killTweensOf(v, 'arco'); gsap.to(v, { arco: 0, duration: 0.18 }) }
  for (const p of RANURA[r].piezas) { const v = vivas[p.id]; gsap.killTweensOf(v, 'arco'); gsap.to(v, { arco: 1.1, duration: 0.22, ease: 'back.out(2.5)' }) }
  const m = RANURA[r].piezas[0]; flecha.id = m.id; flecha.plana = true; tuerca.mira.set(m.x, 1, m.z); if (innerWidth < 720) toma(0.45)
}
export const pasaRanura = (d: number) => { const i = RANURAS.findIndex(r => r.id === estado().ranura); eligeRanura(RANURAS[(i + d + RANURAS.length) % RANURAS.length].id) }
export function sobreMuestra(x: number, y: number): Ranura | null { if (!lista) return null; const h = bajoPuntero(x, y, EXPUESTAS, 6); return h ? MUESTRA.get(h.id)!.r : null }
export function tocaMuestra(x: number, y: number): boolean { const r = sobreMuestra(x, y); if (!r) return false; eligeRanura(r); vibra(8); return true }

function celebra(r: Ranura, color: string) {
  for (const p of RANURA[r].piezas) { const v = vivas[p.id]; if (!reducido) { gsap.killTweensOf(v, 'arco'); gsap.fromTo(v, { arco: 1.1 }, { arco: 2.2, duration: 0.12, yoyo: true, repeat: 1, ease: 'sine.out' }) } }
  const m = RANURA[r].piezas[0]; sprites.lanza('brillo', V(m.x, 2, m.z), 10, { colores: ['#ffffff', color], fuerza: 9, sube: 5, radio: 2.5, g: 0, vida: 0.6 })
}
export function eligeColor(id: string) {
  const s = estado(), r = s.ranura, o = RANURA[r].opciones.find(k => k.id === id); if (!o) return
  s.pinta({ [r]: id + (RANURA[r].plastico && esTranslucido(s.diseno[r]) ? '*' : '') } as Partial<Diseno>); suena.elige(); vibra(10); celebra(r, o.tono[0])
}
export function eligeAcabado(translucido: boolean) { const s = estado(), r = s.ranura; if (!RANURA[r].plastico) return; s.pinta({ [r]: sinMarca(s.diseno[r]) + (translucido ? '*' : '') } as Partial<Diseno>); suena.elige(); celebra(r, '#fff0a0') }
/** Copia el color de esta pieza a todas las de su grupo. */
export function usaEnGrupo() { const s = estado(), g = RANURA[s.ranura].grupo; if (!g) return; s.pinta(Object.fromEntries(g.ids.map(k => [k, s.diseno[s.ranura]])) as Partial<Diseno>); suena.elige(); g.ids.forEach((k, i) => setTimeout(() => { if (estado().etapa === 'elegir' && k !== estado().ranura) for (const p of RANURA[k].piezas) gsap.fromTo(vivas[p.id], { arco: 0 }, { arco: 1, duration: 0.12, yoyo: true, repeat: 1 }) }, i * 60)) }
export function sorprende() {
  const de = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)], d: Record<string, string> = {}, casco = de(RANURA.frente.opciones).id + (Math.random() < 0.45 ? '*' : ''), teclas = de(RANURA.a.opciones).id
  for (const r of RANURAS) { let v = de(r.opciones).id; if (['atras', 'tapa'].includes(r.id) && Math.random() < 0.7) v = casco; else if (r.id === 'frente') v = casco; else if (['a', 'b', 'start', 'select'].includes(r.id) && Math.random() < 0.55) v = teclas; else if (r.plastico && Math.random() < 0.3) v += '*'; d[r.id] = v }
  estado().pinta(d as Partial<Diseno>); suena.elige()
  if (!reducido) EXPUESTAS.forEach((id, i) => { const v = vivas[id], alta = MUESTRA.get(id)!.r === estado().ranura ? 1.1 : 0; gsap.killTweensOf(v, 'arco'); gsap.fromTo(v, { arco: alta }, { arco: alta + 1.8, duration: 0.14, delay: i * 0.018, yoyo: true, repeat: 1, ease: 'sine.out' }) })
  sprites.lanza('confeti', V(1, 2, 0), 30, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#b684f2'], fuerza: 16, sube: 13, radio: 8, vida: 1.2 })
}
export function terminaElegir() { suena.elige(); flecha.id = null; lista = false; if (estado().retoque) void iniciaRevelar(false); else iniciaArmar(true) }
