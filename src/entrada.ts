import * as THREE from 'three'
import { despierta } from './audio'
import { camara, rayo } from './engine/camara'
import { bandeja } from './stages/guion'
import * as g from './stages/guion'
import { celda } from './scene/Bandeja'
import { CAJA } from './scene/Regalo'
import { estado } from './store'
import { avanzaDialogo } from './ui/Cuadro'

/* Mouse, dedo y teclado. Un toque nunca hace scroll ni zoom en la página. */
type Modo = 'nada' | 'orbita' | 'pieza' | 'giro' | 'consola' | 'boton'
let modo: Modo = 'nada', px = 0, py = 0, t0 = 0
const dedos = new Map<number, { x: number; y: number }>(); let pellizco = 0
const r = new THREE.Raycaster(), h = new THREE.Vector3(), cajon = new THREE.Box3(new THREE.Vector3(-CAJA.x - 1.2, 0, -CAJA.z - 1.2), new THREE.Vector3(CAJA.x + 1.2, CAJA.y + 3, CAJA.z + 1.2))

function orbita(dx: number, dy: number) { camara.az -= dx * 0.3; camara.el = Math.max(16, Math.min(84, camara.el + dy * 0.25)) }
const cursor = (c: string) => { document.body.style.cursor = c }

export function conecta(el: HTMLElement) {
  const ac = new AbortController(), signal = ac.signal
  const baja = (e: PointerEvent) => {
    despierta(); e.preventDefault(); el.setPointerCapture?.(e.pointerId); (document.activeElement as HTMLElement | null)?.blur?.()
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); const s = estado(), x = e.clientX, y = e.clientY; px = x; py = y; t0 = performance.now()
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pellizco = Math.hypot(a.x - b.x, a.y - b.y); modo = 'nada'; return }
    if (s.dialogo?.espera) { avanzaDialogo(); modo = 'nada'; return }
    if (g.saludaTuerca(x, y)) { modo = 'nada'; return }
    if (s.etapa === 'regalo') { rayo(x, y, r); if (r.ray.intersectBox(cajon, h)) { g.toca(h.clone()); modo = 'nada' } else modo = 'orbita' }
    else if (s.etapa === 'elegir') { const i = celda(x, y); if (i >= 0) { g.eligeOpcion(i); modo = 'nada' } else modo = 'consola' }
    else if (s.etapa === 'armar') { if (g.empiezaGiro(x, y)) modo = 'giro'; else if (g.agarra(x, y)) { modo = 'pieza'; cursor('grabbing') } else { g.limpiaCartucho(x, y); modo = 'orbita' } }
    else { if (g.presiona(x, y)) modo = 'boton'; else if (s.fin === 'libre' || s.fin === 'mensaje') { modo = 'consola'; g.libre.activo = true; g.libre.vx = g.libre.vy = 0; g.sosteniendo.v = true } }
  }
  const mueve = (e: PointerEvent) => {
    const x = e.clientX, y = e.clientY, s = estado()
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x, y })
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pellizco && s.etapa === 'revelar') g.libre.zoom = Math.max(0.6, Math.min(3.2, (g.libre.zoom * d) / pellizco)); pellizco = d; return }
    const dx = x - px, dy = y - py; px = x; py = y
    if (modo === 'orbita') { if (s.etapa === 'armar' && !s.limpio && s.paso === 11) { g.limpiaCartucho(x, y); if (g.bajoPuntero(x, y, ['cartucho'], 0)) return } orbita(dx, dy) }
    else if (modo === 'pieza') g.arrastra(x, y)
    else if (modo === 'giro') g.sigueGiro(x, y)
    else if (modo === 'consola') { g.giraConsola(dx, dy); const dt = Math.max(0.008, (performance.now() - t0) / 1000); t0 = performance.now(); g.libre.vx = g.libre.vx * 0.5 + (dx / dt) * 0.5; g.libre.vy = g.libre.vy * 0.5 + (dy / dt) * 0.5 }
    else if (!e.buttons) {
      if (s.etapa === 'elegir') { const i = celda(x, y); if (i !== bandeja.sobre) bandeja.sobre = i; cursor(i >= 0 ? 'pointer' : 'grab') }
      else if (s.etapa === 'armar') { g.limpiaCartucho(x, y); cursor(s.tornillo ? 'pointer' : g.sePuedeTomar(x, y) ? 'grab' : 'default') }
      else if (s.etapa === 'regalo') { rayo(x, y, r); cursor(r.ray.intersectBox(cajon, h) ? 'pointer' : 'default') }
      else cursor(s.fin === 'libre' ? 'grab' : 'default')
    }
  }
  const sube = (e: PointerEvent) => {
    dedos.delete(e.pointerId); pellizco = 0
    if (modo === 'pieza') g.suelta_(); if (modo === 'giro') g.terminaGiro(); if (modo === 'boton') g.desaprieta()
    if (modo === 'consola') { g.sosteniendo.v = false; if (performance.now() - t0 > 80) g.libre.vx = g.libre.vy = 0 }
    modo = 'nada'; cursor('default')
  }
  const rueda = (e: WheelEvent) => { e.preventDefault(); const s = estado(), k = Math.exp(-e.deltaY * 0.0014); if (s.etapa === 'revelar') g.libre.zoom = Math.max(0.6, Math.min(3.2, g.libre.zoom * k)); else if (s.etapa === 'armar') camara.zoom = Math.max(0.6, Math.min(2, camara.zoom * k)) }
  const nada = (e: Event) => e.preventDefault()
  const teclas: Record<string, () => void> = {
    ArrowLeft: () => g.aprieta('cruceta', 'izq'), ArrowRight: () => g.aprieta('cruceta', 'der'), ArrowUp: () => g.aprieta('cruceta', 'arr'), ArrowDown: () => g.aprieta('cruceta', 'aba'),
    x: () => g.aprieta('botonA'), z: () => g.aprieta('botonB'), Enter: () => g.aprieta('start'), Shift: () => g.aprieta('select'),
  }
  const enCampo = (e: Event) => ['INPUT', 'BUTTON'].includes((e.target as HTMLElement).tagName)
  const tecla = (e: KeyboardEvent) => {
    const s = estado(); if (e.repeat || enCampo(e)) return; despierta()
    if (s.dialogo?.espera) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); avanzaDialogo() } return }
    if (s.etapa === 'regalo' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); g.toca() }
    if (s.etapa === 'armar' && s.tornillo && e.key === ' ') { e.preventDefault(); g.empiezaGiro(0, 0, false) }
    if (s.etapa === 'revelar' && s.fin === 'libre' && teclas[e.key]) { e.preventDefault(); teclas[e.key]() }
  }
  const suelta = (e: KeyboardEvent) => { if (e.key === ' ') g.terminaGiro(); g.desaprieta() }
  el.addEventListener('pointerdown', baja, { signal }); el.addEventListener('pointermove', mueve, { signal }); el.addEventListener('pointerup', sube, { signal }); el.addEventListener('pointercancel', sube, { signal })
  el.addEventListener('wheel', rueda, { passive: false, signal }); window.addEventListener('keydown', tecla, { signal }); window.addEventListener('keyup', suelta, { signal })
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) el.addEventListener(n, nada, { passive: false, signal })
  return () => ac.abort()
}
