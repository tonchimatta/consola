import type { Tono } from '../config'
import { suena } from '../audio'
import { letras, lienzo, sprite } from './calcos'

/* Pantalla de la consola: 80 x 72 pixeles, cuatro tonos, 12 cuadros por segundo.
   Al encenderse escribe el nombre; después queda un juguete: Tuerca camina, salta y planta flores. */
export const pantallaCalco = lienzo(80, 72)
const { x } = pantallaCalco
const T = 'k', M = 'm'
const TUERCA_A = ['..kk...kk..', '.kmmk.kmmk.', '.kmmkkkmmk.', '..klllllk..', '.klkklkklk.', '.kllkllkllk', '..klmkmlk..', '...klllk.k.', '..klmmlkkk.', '..klmmlkmk.', '..kllllkk..', '..kk..kk...']
const TUERCA_B = [...TUERCA_A.slice(0, 11), '.kk....kk..']
const TUERCA_S = [...TUERCA_A.slice(0, 10), '.kllllllk..', '...........']
const FLOR = [['.....', '.....', '..k..', '..k..'], ['.....', '..m..', '..k..', '.kk..'], ['..k..', '.klk.', '..k..', '.kkk.'], ['.klk.', 'klmlk', '.klk.', '..k..', '.kkk.']]
void T; void M

export const juego = {
  estado: 'apagada' as 'apagada' | 'inicio' | 'libre',
  t: 0, tonos: ['#9bbc0f', '#7a9e14', '#30622f', '#0f380f'] as unknown as Tono, nombre: '',
  px: 34, y: 0, vy: 0, dir: 1, izq: false, der: false, noche: false, flores: [] as { x: number; t: number }[], corazones: [] as { x: number; y: number; t: number }[], anda: 0,
}
let acum = 0, caidas = 0
/* Letras del doble de alto: la pantalla se ve más chica que su resolución y así ningún trazo se pierde. */
const glifos = new Map<string, HTMLCanvasElement>()
function letra2(c: string, px: number, py: number, color: string, ancho: number) {
  const k = c + color; let g = glifos.get(k)
  if (!g) { g = document.createElement('canvas'); g.width = 8; g.height = 10; letras(g.getContext('2d')!, c, 0, 2, color); glifos.set(k, g) }
  x.imageSmoothingEnabled = false; x.drawImage(g, px, py - 4, 8 * ancho, 20)
}
export function enciende(nombre: string, tonos: Tono) { Object.assign(juego, { estado: 'inicio', t: 0, nombre: nombre.toUpperCase(), tonos, flores: [], corazones: [], px: -14, y: 0, vy: 0, dir: 1, noche: false }); caidas = 0 }
export function apagada(t: Tono) { juego.estado = 'apagada'; juego.tonos = t; x.fillStyle = t[0]; x.fillRect(0, 0, 80, 72); pantallaCalco.t.needsUpdate = true }
export function retinta(t: Tono) { juego.tonos = t; if (juego.estado === 'apagada') apagada(t) }
export function salta() { if (juego.estado === 'libre' && juego.y === 0) { juego.vy = 5.4; suena.salta() } }
export function planta() { if (juego.estado !== 'libre') return; const p = Math.max(2, Math.min(73, juego.px + (juego.dir > 0 ? 11 : -4))); juego.flores = [...juego.flores.filter(f => Math.abs(f.x - p) > 4), { x: p, t: 0 }].slice(-9) }
export function quiere() { if (juego.estado === 'libre') juego.corazones.push({ x: juego.px + 3, y: 40 - juego.y, t: 0 }) }

function paisaje(t: number, C: Tono) {
  const n = juego.noche; const cielo = n ? C[3] : C[0], lejos = n ? C[2] : C[1], suelo = n ? C[2] : C[2], letra = n ? C[0] : C[3]
  x.fillStyle = cielo; x.fillRect(0, 0, 80, 72)
  // sol o luna, con tramado
  x.fillStyle = n ? C[0] : C[1]; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (i * i + j * j < 60 && (n ? (i - 3) ** 2 + (j + 2) ** 2 > 44 : (i + j) % 2 === 0 || j < 0)) x.fillRect(62 + i, 35 + j, 1, 1)
  if (n) for (let i = 0; i < 16; i++) if ((i + Math.floor(t * 2)) % 5) x.fillRect((i * 37) % 80, (i * 23) % 40, 1, 1)
  // selva al fondo
  x.fillStyle = lejos; for (let i = 0; i < 80; i++) { const h = 12 + Math.round(5 * Math.sin(i * 0.21) + 3 * Math.sin(i * 0.67 + 1)) + (i % 7 === 0 ? 3 : 0); x.fillRect(i, 58 - h, 1, h) }
  x.fillStyle = suelo; x.fillRect(0, 58, 80, 14); x.fillStyle = letra === C[0] ? C[1] : C[3]; x.fillRect(0, 58, 80, 1)
  for (let i = 0; i < 26; i++) x.fillRect((i * 31) % 80, 61 + ((i * 7) % 10), 2, 1)
  return letra
}
export function avanzaPantalla(dt: number, tonoVivo: Tono) {
  if (juego.estado === 'apagada') return
  acum += dt; if (acum < 1 / 12) return
  const paso = acum; acum = 0; juego.t += paso; const t = juego.t, C = tonoVivo; juego.tonos = C
  if (juego.estado === 'inicio' && t < 0.7) { // encendido: una línea que se abre
    x.fillStyle = C[0]; x.fillRect(0, 0, 80, 72); const a = Math.min(36, Math.floor((t / 0.6) ** 3 * 36)); x.fillStyle = C[3]; x.fillRect(0, 0, 80, 36 - a); x.fillRect(0, 36 + a, 80, 36 - a); x.fillStyle = C[2]; x.fillRect(0, 35 - a, 80, 1); x.fillRect(0, 36 + a, 80, 1)
    pantallaCalco.t.needsUpdate = true; return
  }
  const letra = paisaje(t, C), s = juego.nombre
  // el nombre cae letra por letra
  const n = Math.max(1, s.length), ancho = n <= 5 ? 2 : 1, w = ancho === 2 ? Math.min(16, Math.floor(77 / n)) : Math.min(10, 75.5 / n), x0 = 40 - ((n - 1) * w + 7 * ancho) / 2
  ;[...s].forEach((c, i) => {
    const q = juego.estado === 'libre' ? 9 : t - 1 - i * 0.16; if (q < 0) return
    const alto = q < 0.3 ? -20 + (q / 0.3) * 27 : q < 0.5 ? 7 - Math.sin(((q - 0.3) / 0.2) * Math.PI) * 4 : 7
    if (q >= 0.3 && caidas === i) { caidas++; suena.graba(i) }
    letra2(c, Math.round(x0 + i * w), Math.round(alto) + (juego.estado === 'libre' && Math.floor(t * 3) % (s.length + 6) === i ? -2 : 0), letra, ancho)
  })
  juego.flores.forEach(f => { f.t += paso; const k = Math.min(3, Math.floor(f.t * 5)), d = FLOR[k]; sprite(x, d, f.x, 59 - d.length, { k: letra, m: C[juego.noche ? 0 : 1], l: C[juego.noche ? 1 : 0] }) })
  // Tuerca
  if (juego.estado === 'inicio') { if (t > 1.6) { juego.px = Math.min(34, juego.px + 1.6); juego.anda += juego.px < 34 ? 1 : 0 } if (t > 2 + s.length * 0.16 + 2.4) { juego.estado = 'libre'; planta() } }
  else {
    const d = (juego.der ? 1 : 0) - (juego.izq ? 1 : 0); if (d) { juego.dir = d; juego.px = Math.max(0, Math.min(69, juego.px + d * 2)); juego.anda++ }
    if (juego.y > 0 || juego.vy > 0) { juego.y = Math.max(0, juego.y + juego.vy); juego.vy = juego.y > 0 ? juego.vy - 1.1 : 0 }
  }
  const cuadro = juego.y > 0 ? TUERCA_S : Math.floor(juego.anda / 2) % 2 ? TUERCA_B : TUERCA_A
  sprite(x, cuadro, juego.px, 47 - juego.y, { k: juego.noche ? C[0] : C[3], l: juego.noche ? C[3] : C[0], m: C[juego.noche ? 2 : 1] }, juego.dir < 0)
  juego.corazones = juego.corazones.filter(c => c.t < 1.4); juego.corazones.forEach(c => { c.t += paso; c.y -= 1.5; sprite(x, ['k.k', 'kkk', '.k.'], c.x + (Math.floor(c.t * 6) % 2), c.y, { k: letra }) })
  pantallaCalco.t.needsUpdate = true
}
