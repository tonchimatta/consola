import type { Tono } from '../config'
import { suena } from '../audio'
import { creaCablebra } from '../juegos/cablebra'
import { creaGatobra } from '../juegos/gatobra'
import type { Partida, Tecla } from '../juegos/tipos'
import { estado, idiomaActual, type JuegoId } from '../store'
import { GATO, letras, lienzo, mini, sprite } from './calcos'

/* Pantalla de la consola: 80 x 72 pixeles y cuatro tonos. Al encenderse escribe el nombre;
   después queda un juguete (el gato camina, salta y planta flores) o corre un cartucho. */
export const pantallaCalco = lienzo(80, 72)
const { x } = pantallaCalco
const FLOR = [['.....', '.....', '..k..', '..k..'], ['.....', '..m..', '..k..', '.kk..'], ['..k..', '.klk.', '..k..', '.kkk.'], ['.klk.', 'klmlk', '.klk.', '..k..', '.kkk.']]
const JUEGOS = { gatobra: creaGatobra, cablebra: creaCablebra }
export const NOMBRE_JUEGO: Record<JuegoId, string> = { gatobra: 'GATOBRA', cablebra: 'CABLEBRA' }

export const lcd = {
  estado: 'apagada' as 'apagada' | 'inicio' | 'libre' | 'titulo' | 'juego' | 'pausa' | 'fin' | 'basura' | 'vacia' | 'foto',
  t: 0, tonos: ['#9bbc0f', '#7a9e14', '#30622f', '#0f380f'] as unknown as Tono, nombre: '',
  px: 34, y: 0, vy: 0, dir: 1, izq: false, der: false, noche: false, flores: [] as { x: number; t: number }[], corazones: [] as { x: number; y: number; t: number }[], anda: 0,
  juego: 'gatobra' as JuegoId, partida: null as Partida | null, alTerminar: null as ((j: JuegoId, puntos: number) => void) | null,
}
let acum = 0, caidas = 0
const listo = () => { pantallaCalco.t.needsUpdate = true }
const llena = (c: string) => { x.fillStyle = c; x.fillRect(0, 0, 80, 72) }

/* Letras del doble de alto: así ningún trazo se pierde cuando la pantalla se ve chica. */
const glifos = new Map<string, HTMLCanvasElement>()
function letra2(c: string, px: number, py: number, color: string, ancho: number) {
  const k = c + color; let g = glifos.get(k)
  if (!g) { g = document.createElement('canvas'); g.width = 8; g.height = 10; letras(g.getContext('2d')!, c, 0, 2, color); glifos.set(k, g) }
  x.imageSmoothingEnabled = false; x.drawImage(g, px, py - 4, 8 * ancho, 20)
}
export function enciende(nombre: string, tonos: Tono) { Object.assign(lcd, { estado: 'inicio', t: 0, nombre: nombre.toUpperCase(), tonos, flores: [], corazones: [], px: -14, y: 0, vy: 0, dir: 1, noche: false, partida: null }); caidas = 0 }
export function apagada(t: Tono) { lcd.estado = 'apagada'; lcd.partida = null; lcd.tonos = t; llena(t[0]); listo() }
/** Cartucho con polvo: bloques sin sentido. */
export function basura(t: Tono) { lcd.estado = 'basura'; lcd.tonos = t; for (let j = 0; j < 18; j++) for (let i = 0; i < 20; i++) { const k = Math.floor(Math.random() * 7); x.fillStyle = t[Math.min(3, k)]; x.fillRect(i * 4, j * 4, 4, 4); if (k > 3) { x.fillStyle = t[k - 4]; x.fillRect(i * 4 + (k % 2), j * 4, 2, 4 - (k % 3)) } } listo() }
/** Sin cartucho: la barra negra de siempre. */
export function vacia(t: Tono) { lcd.estado = 'vacia'; llena(t[0]); x.fillStyle = t[3]; x.fillRect(20, 28, 40, 9); listo() }
export function retinta(t: Tono) { lcd.tonos = t; if (lcd.estado === 'apagada') apagada(t) }
export function salta() { if (lcd.estado === 'libre' && lcd.y === 0) { lcd.vy = 5.4; suena.salta() } }
export function planta() { if (lcd.estado !== 'libre') return; const p = Math.max(2, Math.min(73, lcd.px + (lcd.dir > 0 ? 11 : -4))); lcd.flores = [...lcd.flores.filter(f => Math.abs(f.x - p) > 4), { x: p, t: 0 }].slice(-9) }
export function quiere() { if (lcd.estado === 'libre') lcd.corazones.push({ x: lcd.px + 3, y: 40 - lcd.y, t: 0 }) }

/* ---- cartuchos ---- */
export function portada(j: JuegoId) { suena.calla(); Object.assign(lcd, { estado: 'titulo', juego: j, t: 0, partida: null }) }
export function empieza() { lcd.partida = JUEGOS[lcd.juego](suena.juego); lcd.estado = 'juego'; lcd.t = 0; suena.musica(lcd.juego) }
export function pausa(si = lcd.estado === 'juego') { if (si && lcd.estado === 'juego') { lcd.estado = 'pausa'; suena.calla(); suena.menu() } else if (!si && lcd.estado === 'pausa') { lcd.estado = 'juego'; suena.menu(); suena.musica(lcd.juego) } }
export const reposo = () => { suena.calla(); lcd.partida = null; lcd.estado = 'libre'; lcd.px = 34 }
/** Un botón de la consola mientras hay un cartucho corriendo. Devuelve si lo usó. */
export function boton(t: Tecla, abajo: boolean): boolean {
  if (lcd.estado === 'titulo') { if (abajo && (t === 'start' || t === 'a')) empieza(); return true }
  if (lcd.estado === 'pausa') { if (abajo && t === 'start') pausa(false); return true }
  if (lcd.estado === 'fin') { if (abajo && lcd.t > 0.9 && (t === 'start' || t === 'a')) empieza(); return true }
  if (lcd.estado !== 'juego') return false
  if (abajo && t === 'start') pausa(true); else if (abajo) lcd.partida!.pulsa(t); else lcd.partida!.suelta(t)
  return true
}
/** La pantalla que sale en la tarjeta para compartir. */
export function retrato(j: JuegoId, C: Tono) { lcd.juego = j; pintaPortada(0.3, C, true); listo() }

function pintaPortada(t: number, C: Tono, foto = false) {
  const g = lcd.juego === 'gatobra', es = idiomaActual() === 'es', r = (c: string, a: number, b: number, w: number, h: number) => { x.fillStyle = c; x.fillRect(a, b, w, h) }
  llena(C[0]); for (let j = 0; j < 72; j += 2) for (let i = (j / 2) % 4; i < 80; i += 4) r(C[1], i, j, 1, 1)
  r(C[3], 0, 6, 80, 19); r(C[2], 0, 8, 80, 15); mini(x, NOMBRE_JUEGO[lcd.juego], 40, 10, C[0], g ? 3 : 2, 2, true)
  r(C[2], 0, 56, 80, 16); r(C[3], 0, 56, 80, 1)
  const salto = Math.round(Math.abs(Math.sin(t * 3)) * 4)
  if (g) {
    for (const [a, b, k] of [[2, 52, 1], [6, 52, 1], [10, 52, 1], [6, 48, 1], [62, 52, 2], [66, 52, 2], [70, 52, 2], [74, 52, 2], [70, 48, 1], [74, 48, 1]]) { r(C[3], a, b, 4, 4); r(C[k], a, b, 3, 3) }
    const cy = foto ? 32 : 28 + (Math.floor(t * 5) * 2) % 20; for (const [a, b] of [[0, 0], [4, 0], [8, 0], [4, 4]]) { r(C[3], 16 + a, cy + b, 4, 4); r(C[1], 16 + a, cy + b, 3, 3) }
    sprite(x, salto > 1 ? GATO.s : GATO.a, 35, 44 - salto, { k: C[3], l: C[0], m: C[1] })
  } else {
    for (let i = 0; i < 40; i++) { const a = i + (foto ? 14 : Math.floor(t * 14) % 60 - 6), b = 42 + Math.round(Math.sin(a * 0.32) * 5); r(C[3], a, b, 1, 6); r(i % 10 < 5 ? C[1] : C[2], a, b + 1, 1, 4) }
    const a = 40 + (foto ? 14 : Math.floor(t * 14) % 60 - 6), b = 42 + Math.round(Math.sin(a * 0.32) * 5); r(C[3], a, b - 2, 8, 10); r(C[0], a + 1, b - 1, 6, 8); r(C[3], a + 4, b + 1, 1, 2); r(C[3], a + 4, b + 4, 1, 2); r(C[2], a + 8, b, 3, 1); r(C[2], a + 8, b + 5, 3, 1)
    sprite(x, ['.kk.', 'kllk', 'kmmk', 'kmmk', 'kmmk', 'kkkk'], 70, 45, { k: C[3], l: C[0], m: C[1] })
  }
  const rec = estado().records[lcd.juego]; if (foto || Math.floor(t * 2) % 2 === 0 || !rec) mini(x, foto ? (lcd.nombre || estado().nombre) : 'START', 40, 59, C[0], 1, 1, true); else mini(x, 'START', 40, 59, C[1], 1, 1, true)
  mini(x, (es ? 'RECORD ' : 'BEST ') + rec, 40, 66, C[1], 1, 1, true)
}
function letrero(l: [string, number, number][], C: Tono) { const h = l.reduce((a, [, , e]) => a + 5 * e + 4, 4), y0 = Math.round(36 - h / 2); x.fillStyle = C[3]; x.fillRect(8, y0 - 2, 64, h + 4); x.fillStyle = C[0]; x.fillRect(10, y0, 60, h); let y = y0 + 4; for (const [s, c, e] of l) { mini(x, s, 40, y, C[c], e, e, true); y += 5 * e + 4 } }

function paisaje(t: number, C: Tono) {
  const n = lcd.noche, cielo = n ? C[3] : C[0], lejos = n ? C[2] : C[1], suelo = C[2], letra = n ? C[0] : C[3]
  llena(cielo)
  // sol o luna, con tramado
  x.fillStyle = n ? C[0] : C[1]; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (i * i + j * j < 60 && (n ? (i - 3) ** 2 + (j + 2) ** 2 > 44 : (i + j) % 2 === 0 || j < 0)) x.fillRect(62 + i, 35 + j, 1, 1)
  if (n) for (let i = 0; i < 16; i++) if ((i + Math.floor(t * 2)) % 5) x.fillRect((i * 37) % 80, (i * 23) % 40, 1, 1)
  // selva al fondo
  x.fillStyle = lejos; for (let i = 0; i < 80; i++) { const h = 12 + Math.round(5 * Math.sin(i * 0.21) + 3 * Math.sin(i * 0.67 + 1)) + (i % 7 === 0 ? 3 : 0); x.fillRect(i, 58 - h, 1, h) }
  x.fillStyle = suelo; x.fillRect(0, 58, 80, 14); x.fillStyle = letra === C[0] ? C[1] : C[3]; x.fillRect(0, 58, 80, 1)
  for (let i = 0; i < 26; i++) x.fillRect((i * 31) % 80, 61 + ((i * 7) % 10), 2, 1)
  return letra
}
export function avanzaPantalla(dt: number, C: Tono) {
  const e = lcd.estado; lcd.tonos = C
  if (e === 'apagada' || e === 'basura' || e === 'vacia' || e === 'foto') return
  if (e === 'juego' || e === 'pausa' || e === 'fin') { // el juego corre a la velocidad del monitor
    const p = lcd.partida!; lcd.t += dt; if (e !== 'pausa') p.avanza(Math.min(dt, 0.05)); p.pinta(x, C, lcd.t, idiomaActual())
    const es = idiomaActual() === 'es'
    if (e === 'pausa') letrero([[es ? 'PAUSA' : 'PAUSED', 3, 2], ['START', 2, 1]], C)
    if (e === 'juego' && p.fin) { lcd.estado = 'fin'; lcd.t = 0; suena.calla(); lcd.alTerminar?.(lcd.juego, p.puntos) }
    if (e === 'fin' && lcd.t > 0.9) letrero([[es ? 'FIN' : 'GAME OVER', 2, 1], [String(p.puntos), 3, 2], [(es ? 'RECORD ' : 'BEST ') + estado().records[lcd.juego], 2, 1], ...(Math.floor(lcd.t * 2) % 2 ? [['START', 3, 1] as [string, number, number]] : [[' ', 3, 1] as [string, number, number]])], C)
    listo(); return
  }
  acum += dt; if (acum < 1 / 12) return
  const paso = acum; acum = 0; lcd.t += paso; const t = lcd.t
  if (e === 'titulo') { pintaPortada(t, C); listo(); return }
  if (e === 'inicio' && t < 0.7) { // encendido: una línea que se abre
    const a = Math.min(36, Math.floor((t / 0.6) ** 3 * 36)); llena(C[0]); x.fillStyle = C[3]; x.fillRect(0, 0, 80, 36 - a); x.fillRect(0, 36 + a, 80, 36 - a); x.fillStyle = C[2]; x.fillRect(0, 35 - a, 80, 1); x.fillRect(0, 36 + a, 80, 1); listo(); return
  }
  const letra = paisaje(t, C), s = lcd.nombre
  // el nombre cae letra por letra
  const n = Math.max(1, s.length), ancho = n <= 5 ? 2 : 1, w = ancho === 2 ? Math.min(16, Math.floor(77 / n)) : Math.min(10, 75.5 / n), x0 = 40 - ((n - 1) * w + 7 * ancho) / 2
  ;[...s].forEach((c, i) => {
    const q = e === 'libre' ? 9 : t - 1 - i * 0.16; if (q < 0) return
    const alto = q < 0.3 ? -20 + (q / 0.3) * 27 : q < 0.5 ? 7 - Math.sin(((q - 0.3) / 0.2) * Math.PI) * 4 : 7
    if (q >= 0.3 && caidas === i) { caidas++; suena.graba(i) }
    letra2(c, Math.round(x0 + i * w), Math.round(alto) + (e === 'libre' && Math.floor(t * 3) % (s.length + 6) === i ? -2 : 0), letra, ancho)
  })
  lcd.flores.forEach(f => { f.t += paso; const k = Math.min(3, Math.floor(f.t * 5)), d = FLOR[k]; sprite(x, d, f.x, 59 - d.length, { k: letra, m: C[lcd.noche ? 0 : 1], l: C[lcd.noche ? 1 : 0] }) })
  // el gato
  if (e === 'inicio') { if (t > 1.6) { lcd.px = Math.min(34, lcd.px + 1.6); lcd.anda += lcd.px < 34 ? 1 : 0 } if (t > 2 + s.length * 0.16 + 2.4) { lcd.estado = 'libre'; planta() } }
  else {
    const d = (lcd.der ? 1 : 0) - (lcd.izq ? 1 : 0); if (d) { lcd.dir = d; lcd.px = Math.max(0, Math.min(69, lcd.px + d * 2)); lcd.anda++ }
    if (lcd.y > 0 || lcd.vy > 0) { lcd.y = Math.max(0, lcd.y + lcd.vy); lcd.vy = lcd.y > 0 ? lcd.vy - 1.1 : 0 }
  }
  sprite(x, lcd.y > 0 ? GATO.s : Math.floor(lcd.anda / 2) % 2 ? GATO.b : GATO.a, lcd.px, 47 - lcd.y, { k: lcd.noche ? C[0] : C[3], l: lcd.noche ? C[3] : C[0], m: C[lcd.noche ? 2 : 1] }, lcd.dir < 0)
  lcd.corazones = lcd.corazones.filter(c => c.t < 1.4); lcd.corazones.forEach(c => { c.t += paso; c.y -= 1.5; sprite(x, ['k.k', 'kkk', '.k.'], c.x + (Math.floor(c.t * 6) % 2), c.y, { k: letra }) })
  listo()
}
