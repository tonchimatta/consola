import * as THREE from 'three'
import { despierta } from './audio'
import { acerca, corre, orbita, rayo } from './engine/camara'
import { RANURA, type PiezaId } from './parts'
import { tuerca } from './scene/Extras'
import { CAJA } from './scene/Regalo'
import * as arma from './stages/armar'
import * as corte from './stages/corte'
import { enPlano } from './stages/comun'
import * as elige from './stages/elegir'
import { sobreTuerca, tocaTuerca } from './stages/guion'
import { toca } from './stages/regalo'
import * as rev from './stages/revelar'
import { estado } from './store'
import { avanzaDialogo } from './ui/Cuadro'

/* Mouse, dedos y teclado. Un toque nunca hace scroll ni zoom en la página. */
type Modo = 'nada' | 'corte' | 'fondo' | 'muestra' | 'corre' | 'pieza' | 'mitad' | 'mano' | 'consola'
let modo: Modo = 'nada', px = 0, py = 0, x0 = 0, y0 = 0, t0 = 0, toque: (() => void) | null = null
const dedos = new Map<number, { x: number; y: number }>(); let junta: { x: number; y: number; d: number } | null = null
const r = new THREE.Raycaster(), h = new THREE.Vector3(), cajon = new THREE.Box3(new THREE.Vector3(-CAJA.x - 1.2, 0, -CAJA.z - 1.2), new THREE.Vector3(CAJA.x + 1.2, CAJA.y + 3, CAJA.z + 1.2))
const cursor = (c: string) => { if (document.body.style.cursor !== c) document.body.style.cursor = c }
const CRUCETA: Record<string, 'izq' | 'der' | 'arr' | 'aba'> = { a: 'izq', d: 'der', w: 'arr', s: 'aba', arrowleft: 'izq', arrowright: 'der', arrowup: 'arr', arrowdown: 'aba' }
const TECLAS: Record<string, PiezaId> = { x: 'botonA', ' ': 'botonA', z: 'botonB', enter: 'start', shift: 'select' }

/** Mover la vista: en la consola terminada gira la consola; en el resto, la cámara. */
export function mueveVista(que: 'izq' | 'der' | 'sube' | 'baja' | 'mas' | 'menos' | 'todo') {
  const s = estado()
  if (s.etapa === 'revelar') { if (que === 'mas') rev.acercaConsola(1.3); if (que === 'menos') rev.acercaConsola(1 / 1.3); return }
  if (que === 'izq') orbita(30, 0); if (que === 'der') orbita(-30, 0); if (que === 'sube') orbita(0, 12); if (que === 'baja') orbita(0, -12); if (que === 'mas') acerca(1.35); if (que === 'menos') acerca(1 / 1.35)
}
/** Etapas donde la persona mueve la cámara. Al elegir colores solo se acerca: la grúa pone cada pieza al frente. */
const LIBRE = () => { const e = estado().etapa; return e === 'regalo' || e === 'armar' }, COLORES = () => estado().etapa === 'elegir'

export function conecta(el: HTMLElement) {
  const ac = new AbortController(), signal = ac.signal
  const baja = (e: PointerEvent) => {
    despierta(); e.preventDefault(); try { el.setPointerCapture(e.pointerId) } catch { /* evento sintético */ } (document.activeElement as HTMLElement | null)?.blur?.()
    const s = estado(), x = e.clientX, y = e.clientY; dedos.set(e.pointerId, { x, y })
    if (s.etapa === 'revelar' && s.fin === 'juego') { rev.presiona('p' + e.pointerId, x, y); return }
    if (dedos.size === 2) { if (modo === 'corte') corte.sueltaCorte(); if (modo === 'pieza' || modo === 'mitad' || modo === 'mano') arma.cancela(); rev.sosteniendo.v = false; modo = 'nada'; toque = null; const [a, b] = [...dedos.values()]; junta = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; return }
    if (dedos.size > 2) return
    px = x0 = x; py = y0 = y; t0 = performance.now(); toque = null; s.set({ rotulo: null })
    if (e.button === 2 || e.button === 1) { modo = LIBRE() ? 'corre' : 'nada'; cursor('move'); return }
    // con un cuadro abierto, un toque sigue y un arrastre mueve la vista
    if (s.dialogo?.espera) { modo = LIBRE() ? 'fondo' : 'nada'; toque = avanzaDialogo; return }
    if (s.etapa !== 'idioma' && sobreTuerca(x, y)) { modo = LIBRE() ? 'fondo' : 'nada'; toque = () => { tocaTuerca(x, y) }; return }
    if (s.etapa === 'regalo') { rayo(x, y, r); if (corte.cortando()) { if (corte.sobreCaja(r.ray)) { corte.agarraCorte(x, y); modo = 'corte'; cursor('grabbing') } else modo = 'fondo' } else if (r.ray.intersectBox(cajon, h)) { toca(h.clone()); modo = 'nada' } else modo = 'fondo' }
    else if (s.etapa === 'elegir') { modo = 'muestra'; toque = () => { elige.tocaMuestra(x, y) } }
    else if (s.etapa === 'armar') { const m = arma.agarra(x, y); modo = m || 'fondo'; cursor(m ? 'grabbing' : 'move') }
    else if (s.etapa === 'revelar') { if (rev.presiona('p' + e.pointerId, x, y)) modo = 'nada'; else if ((s.fin === 'libre' || s.fin === 'mensaje') && !s.ocupado) { modo = 'consola'; rev.libre.activo = true; rev.libre.vx = rev.libre.vy = 0; rev.sosteniendo.v = true } }
  }
  const mueve = (e: PointerEvent) => {
    const x = e.clientX, y = e.clientY, s = estado(); if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x, y })
    if (s.fin === 'juego' && s.etapa === 'revelar') { rev.deslizaPresion('p' + e.pointerId, x, y); return }
    if (dedos.size >= 2) {
      if (!junta || dedos.size > 2) return; const [a, b] = [...dedos.values()], c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }, k = c.d / Math.max(1, junta.d)
      if (s.etapa === 'revelar') rev.acercaConsola(k); else if (COLORES()) acerca(k, c.x, c.y, 1, 3); else if (LIBRE()) { arma.olvidaFoco(); corre(c.x - junta.x, c.y - junta.y); acerca(k) } junta = c; return
    }
    const dx = x - px, dy = y - py; if (toque && Math.hypot(x - x0, y - y0) > 7) { toque = null; if (modo === 'fondo') cursor('move') }
    if (modo === 'fondo') { if (!toque) { arma.olvidaFoco(); orbita(-dx * 0.32, dy * 0.26) } }
    else if (modo === 'muestra') { if (!toque) { cursor('grabbing'); elige.giraMuestra(dx, dy) } }
    else if (modo === 'corre') { arma.olvidaFoco(); corre(dx, dy) }
    else if (modo === 'corte') corte.mueveCorte(x, y)
    else if (modo === 'pieza') { if (arma.arrastra(x, y)) modo = 'mitad' }
    else if (modo === 'mitad') arma.mueveMitad(x, y)
    else if (modo === 'mano') arma.mueveHerramienta(x, y)
    else if (modo === 'consola') { rev.giraConsola(dx, dy); const dt = Math.max(0.008, (performance.now() - t0) / 1000); t0 = performance.now(); rev.libre.vx = rev.libre.vx * 0.5 + (dx / dt) * 0.5; rev.libre.vy = rev.libre.vy * 0.5 + (dy / dt) * 0.5 }
    else if (!e.buttons) sobrevuela(x, y)
    px = x; py = y
  }
  function sobrevuela(x: number, y: number) {
    const s = estado(), p = s.etapa === 'revelar' ? null : enPlano(x, y, 2, h); if (p && s.etapa !== 'elegir') tuerca.mira.copy(p)
    if (s.dialogo?.espera) { cursor('pointer'); if (s.rotulo) s.set({ rotulo: null }); return } if (s.etapa !== 'idioma' && sobreTuerca(x, y)) { cursor('pointer'); if (s.rotulo) s.set({ rotulo: null }); return }
    if (s.etapa === 'elegir') { const m = elige.sobreMuestra(x, y), id = m && m !== s.ranura ? RANURA[m].piezas[0].id : null; cursor(id ? 'pointer' : m ? 'grab' : 'default'); if (id !== (s.rotulo?.id ?? null)) s.set({ rotulo: id ? { id, x, y } : null }) }
    else if (s.etapa === 'armar') { const b = arma.bajoCursor(x, y); cursor(b ? 'grab' : 'default'); const id = b === 'mitad' ? null : b; if (id !== (s.rotulo?.id ?? null) || (id && s.rotulo && Math.hypot(s.rotulo.x - x, s.rotulo.y - y) > 24)) s.set({ rotulo: id ? { id, x, y } : null }) }
    else if (s.etapa === 'regalo') { rayo(x, y, r); cursor(corte.cortando() ? corte.sobreCaja(r.ray) ? 'grab' : 'default' : r.ray.intersectBox(cajon, h) ? 'pointer' : 'default') }
    else cursor(s.etapa === 'revelar' && s.fin === 'libre' ? 'grab' : 'default')
  }
  const sube = (e: PointerEvent) => {
    dedos.delete(e.pointerId); rev.desaprieta('p' + e.pointerId); if (junta) { if (dedos.size < 2) junta = null; modo = 'nada'; return }
    if (toque && e.type === 'pointerup') toque(); toque = null
    if (modo === 'pieza') { if (e.type === 'pointerup') arma.suelta_(); else arma.cancela() } if (modo === 'mitad') { if (e.type === 'pointerup') arma.sueltaMitad(); else arma.cancela() }
    if (modo === 'corte') corte.sueltaCorte(); if (modo === 'mano') arma.sueltaHerramienta(); if (modo === 'muestra') elige.sueltaMuestra()
    if (modo === 'consola') { rev.sosteniendo.v = false; if (performance.now() - t0 > 80) rev.libre.vx = rev.libre.vy = 0 }
    modo = 'nada'; cursor('default')
  }
  const rueda = (e: WheelEvent) => {
    e.preventDefault(); const s = estado(), u = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * u, dy = Math.max(-120, Math.min(120, e.deltaY * u))
    if (s.etapa === 'revelar') { if (s.fin === 'libre' || s.fin === 'mensaje') rev.acercaConsola(Math.exp(-dy * 0.0018)); return }
    if (COLORES()) { acerca(Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0022)), e.clientX, e.clientY, 1, 3); return }
    if (!LIBRE()) return; arma.olvidaFoco(); if (Math.abs(dx) > Math.abs(dy) * 1.5 && !e.ctrlKey) orbita(dx * 0.12, 0); else acerca(Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0022)), e.clientX, e.clientY)
  }
  const nada = (e: Event) => e.preventDefault(), enCampo = (e: Event) => (e.target as HTMLElement).tagName === 'INPUT', enBoton = (e: Event) => (e.target as HTMLElement).tagName === 'BUTTON'
  const tecla = (e: KeyboardEvent) => {
    const s = estado(), k = e.key.toLowerCase(); if (enCampo(e) || s.tarjeta || e.metaKey || e.ctrlKey || e.altKey) return; const juega = s.etapa === 'revelar' && (s.fin === 'juego' || (s.fin === 'libre' && !s.ocupado))
    if (enBoton(e) && (k === ' ' || k === 'enter')) return; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (e.repeat && s.etapa !== 'armar' && s.etapa !== 'elegir') return; despierta()
    if (s.dialogo?.espera) { if (k === ' ' || k === 'enter') { e.preventDefault(); avanzaDialogo() } return }
    if (s.etapa === 'regalo' && (k === ' ' || k === 'enter')) { e.preventDefault(); toca() }
    if (juega) { if (k === 'escape' && s.fin === 'juego') { rev.sale(); return } const d = CRUCETA[k]; if (d) rev.aprieta('k' + k, 'cruceta', d); else if (TECLAS[k]) { e.preventDefault(); rev.aprieta('k' + k, TECLAS[k]) } return }
    if (s.etapa === 'elegir') { if (k === 'arrowleft') elige.pasaRanura(-1); else if (k === 'arrowright' || k === ' ' || k === 'enter') elige.pasaRanura(1); else if (k === 'arrowup') elige.pasaColor(-1); else if (k === 'arrowdown') elige.pasaColor(1); return }
    if (LIBRE()) { const v = { arrowleft: 'izq', arrowright: 'der', arrowup: 'sube', arrowdown: 'baja', '+': 'mas', '=': 'mas', '-': 'menos' }[k] as Parameters<typeof mueveVista>[0] | undefined; if (v) mueveVista(v); if (k === 'h' && s.etapa === 'armar') void arma.pideAyuda() }
  }
  const suelta = (e: KeyboardEvent) => rev.desaprieta('k' + e.key.toLowerCase())
  const pierde = () => { rev.sueltaTodo(); dedos.clear(); junta = null }
  el.addEventListener('pointerdown', baja, { signal }); el.addEventListener('pointermove', mueve, { signal }); el.addEventListener('pointerup', sube, { signal }); el.addEventListener('pointercancel', sube, { signal })
  el.addEventListener('wheel', rueda, { passive: false, signal }); window.addEventListener('keydown', tecla, { signal }); window.addEventListener('keyup', suelta, { signal }); window.addEventListener('blur', pierde, { signal })
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) el.addEventListener(n, nada, { passive: false, signal })
  return () => ac.abort()
}
