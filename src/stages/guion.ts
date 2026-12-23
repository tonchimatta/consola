import { suena } from '../audio'
import { aPantalla, pxPorCm } from '../engine/camara'
import { sprites } from '../engine/sprites'
import { tuerca } from '../scene/Extras'
import { SUELO_Y } from '../scene/flora'
import { estado, reducido } from '../store'
import { cuadroArmar, iniciaArmar, pideAyuda, saltito } from './armar'
import { V } from './comun'
import { cuadroElegir, iniciaElegir } from './elegir'
import { cuadroRegalo, iniciaIdioma, iniciaRegalo } from './regalo'
import { cuadroRevelar, iniciaRevelar } from './revelar'

/* Reúne las etapas: qué arranca al abrir la página y qué corre en cada cuadro. */
export function sobreTuerca(x: number, y: number) { if (!tuerca.visible) return false; const c = aPantalla(V(tuerca.x, SUELO_Y + tuerca.y + 3.1, tuerca.z)); return Math.hypot(c.x - x, (c.y - y) * 0.85) < pxPorCm() * 2.8 }
/** Un toque en el gato: pide una pista mientras se arma; si no, un salto. */
export function tocaTuerca(x: number, y: number): boolean {
  if (!sobreTuerca(x, y) || estado().fin === 'juego') return false
  if (estado().etapa === 'armar') { void pideAyuda(); return true }
  suena.maulla(); saltito(); sprites.lanza('corazon', V(tuerca.x, SUELO_Y + tuerca.y + 6.4, tuerca.z), 3, { colores: ['#ff7ab8', '#ffffff'], fuerza: 3, sube: 7, g: 2, vida: 1 }); return true
}
export function cuadro(dt: number) { const e = estado().etapa; if (e === 'regalo') cuadroRegalo(dt); else if (e === 'elegir') cuadroElegir(dt); else if (e === 'armar') cuadroArmar(dt); else if (e === 'revelar') cuadroRevelar(dt) }
export function arranca() {
  const e = estado().etapa; if (reducido) sprites.reducido = true
  if (e === 'idioma') iniciaIdioma(); else if (e === 'elegir') iniciaElegir(false); else if (e === 'armar') iniciaArmar(false); else if (e === 'revelar') void iniciaRevelar(false); else iniciaRegalo()
}
