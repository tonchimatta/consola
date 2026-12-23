import { PANTALLA_SORPRESA, type Tono } from '../config'
import { suena } from '../audio'
import { creaCablebra, culebra, manzanaSuelta } from '../juegos/cablebra'
import { ALTO, ANCHO, BOTON, caja, centrado, mosaico } from '../juegos/dibujo'
import { creaGatobra, piezaSuelta, type Tipo } from '../juegos/gatobra'
import { NIVELES, type Partida, type Tecla } from '../juegos/tipos'
import { esperado, estado, idiomaActual, type JuegoId } from '../store'
import { GATO, letras, lienzo, mini, puntosMini, sprite } from './calcos'
import { CIERRA, RETRATO } from './rostro'
import { CORAZON_DIBUJO } from './stickers'

/* Pantalla de la consola: 160 x 144 pixeles y cuatro tonos. Al encenderse escribe el nombre;
   después queda un juguete (el gato camina, salta y planta flores) o corre un cartucho.
   El juguete se dibuja con pixeles del doble; los juegos usan la pantalla completa. */
export const pantallaCalco = lienzo(ANCHO, ALTO)
const { x } = pantallaCalco; x.imageSmoothingEnabled = false
const pixel = (n: 1 | 2) => x.setTransform(n, 0, 0, n, 0, 0)
const FLOR = [['.....', '.....', '..k..', '..k..'], ['.....', '..m..', '..k..', '.kk..'], ['..k..', '.klk.', '..k..', '.kkk.'], ['.klk.', 'klmlk', '.klk.', '..k..', '.kkk.']]
const JUEGOS = { gatobra: creaGatobra, cablebra: creaCablebra }
export const NOMBRE_JUEGO: Record<JuegoId, string> = { gatobra: 'GATOBRA', cablebra: 'CABLEBRA' }

export const lcd = {
  estado: 'apagada' as 'apagada' | 'inicio' | 'libre' | 'titulo' | 'juego' | 'pausa' | 'fin' | 'basura' | 'vacia' | 'foto',
  t: 0, tonos: ['#9bbc0f', '#7a9e14', '#30622f', '#0f380f'] as unknown as Tono, nombre: '',
  px: 34, y: 0, vy: 0, dir: 1, izq: false, der: false, noche: false, flores: [] as { x: number; t: number }[], corazones: [] as { x: number; y: number; t: number }[], anda: 0,
  /** Mostrando el corazón de la sorpresa. */ amor: false,
  juego: 'gatobra' as JuegoId, partida: null as Partida | null, nivel: { gatobra: NIVELES.gatobra[0], cablebra: NIVELES.cablebra[0] } as Record<JuegoId, number>, toca: 0, reloj: 0, alTerminar: null as ((j: JuegoId, puntos: number) => void) | null,
}
let acum = 0, caidas = 0, latidos = 0
const listo = () => { pantallaCalco.t.needsUpdate = true }
const llena = (c: string) => { pixel(2); x.fillStyle = c; x.fillRect(0, 0, 80, 72) }

/* Letras del doble de alto: así ningún trazo se pierde cuando la pantalla se ve chica. */
const glifos = new Map<string, HTMLCanvasElement>()
function letra2(c: string, px: number, py: number, color: string, ancho: number) {
  const k = c + color; let g = glifos.get(k)
  if (!g) { g = document.createElement('canvas'); g.width = 8; g.height = 10; letras(g.getContext('2d')!, c, 0, 2, color); glifos.set(k, g) }
  x.drawImage(g, px, py - 4, 8 * ancho, 20)
}
export function enciende(nombre: string, tonos: Tono) { Object.assign(lcd, { estado: 'inicio', t: 0, nombre: nombre.toUpperCase(), tonos, flores: [], corazones: [], px: -14, y: 0, vy: 0, dir: 1, noche: false, partida: null, amor: esperado(nombre) }); caidas = latidos = 0 }
export function apagada(t: Tono) { lcd.estado = 'apagada'; lcd.partida = null; lcd.tonos = t; llena(t[0]); listo() }
/** Cartucho con polvo: bloques sin sentido. */
export function basura(t: Tono) { lcd.estado = 'basura'; lcd.tonos = t; pixel(2); for (let j = 0; j < 18; j++) for (let i = 0; i < 20; i++) { const k = Math.floor(Math.random() * 7); x.fillStyle = t[Math.min(3, k)]; x.fillRect(i * 4, j * 4, 4, 4); if (k > 3) { x.fillStyle = t[k - 4]; x.fillRect(i * 4 + (k % 2), j * 4, 2, 4 - (k % 3)) } } listo() }
/** Sin cartucho: la barra negra de siempre. */
export function vacia(t: Tono) { lcd.estado = 'vacia'; llena(t[0]); x.fillStyle = t[3]; x.fillRect(20, 28, 40, 9); listo() }
export function retinta(t: Tono) { lcd.tonos = t; if (lcd.estado === 'apagada') apagada(t) }
export function salta() { if (lcd.estado === 'libre' && lcd.y === 0) { lcd.vy = 5.4; suena.salta() } }
export function planta() { if (lcd.estado !== 'libre') return; const p = Math.max(2, Math.min(73, lcd.px + (lcd.dir > 0 ? 11 : -4))); lcd.flores = [...lcd.flores.filter(f => Math.abs(f.x - p) > 4), { x: p, t: 0 }].slice(-9) }
export function quiere() { if (lcd.estado === 'libre') lcd.corazones.push({ x: lcd.px + 3, y: 40 - lcd.y, t: 0 }) }

/* ---- cartuchos ---- */
export function portada(j: JuegoId) { suena.calla(); Object.assign(lcd, { estado: 'titulo', juego: j, t: 9, reloj: 0, partida: null, amor: false }) }
export function empieza() { lcd.partida = JUEGOS[lcd.juego](suena.juego, lcd.nivel[lcd.juego]); lcd.estado = 'juego'; lcd.t = 0; suena.musica(lcd.juego) }
export function pausa(si = lcd.estado === 'juego') { if (si && lcd.estado === 'juego') { lcd.estado = 'pausa'; suena.calla(); suena.menu() } else if (!si && lcd.estado === 'pausa') { lcd.estado = 'juego'; suena.menu(); suena.musica(lcd.juego) } }
export const reposo = () => { suena.calla(); lcd.partida = null; lcd.estado = 'libre'; lcd.px = 34 }
/** En la portada, izquierda y derecha eligen el nivel en que se parte. */
function cambiaNivel(d: number) { const [a, b] = NIVELES[lcd.juego], n = lcd.nivel[lcd.juego], m = Math.max(a, Math.min(b, n + d)); if (m !== n) { lcd.nivel[lcd.juego] = m; lcd.toca = d; lcd.t = 0; suena.menu() } }
/** Un botón de la consola mientras hay un cartucho corriendo. Devuelve si lo usó. */
export function boton(t: Tecla, abajo: boolean): boolean {
  if (lcd.estado === 'titulo') { if (abajo && (t === 'start' || t === 'a')) empieza(); else if (abajo && (t === 'izq' || t === 'der')) cambiaNivel(t === 'izq' ? -1 : 1); return true }
  if (lcd.estado === 'pausa') { if (abajo && t === 'start') pausa(false); return true }
  if (lcd.estado === 'fin') { if (abajo && lcd.t > 0.9 && (t === 'start' || t === 'a')) empieza(); return true }
  if (lcd.estado !== 'juego') return false
  if (abajo && t === 'start') pausa(true); else if (abajo) lcd.partida!.pulsa(t); else lcd.partida!.suelta(t)
  return true
}

/* Portada de cada juego, a pixel completo. */
const FLECHA = ['...33...', '..333...', '.3333...', '33333...', '.3333...', '..333...', '...33...', '........']
const TONO: Record<string, string> = { o: '3', x: '3', r: '2', b: '1', g: '1', l: '1', p: '1' }
const cara = (f: string[]) => f.map(l => [...l].map(c => c === '.' ? '.' : TONO[c] ?? '0').join('')), DESPIERTO = cara(RETRATO), DORMIDO = cara(RETRATO.map((l, i) => CIERRA[i] ?? l))
/** Las letras del título: bloques en Gatobra, un cable continuo en Cablebra. */
function logo(s: string, y: number, C: Tono, cable: boolean) {
  const x0 = Math.round((ANCHO - (s.length * 4 - 1) * 5) / 2)
  ;[...s].forEach((l, k) => puntosMini(l).forEach(([i, j]) => { const a = x0 + (k * 4 + i) * 5, b = y + j * 6; if (cable) { caja(x, C[0], a, b, 5, 6); caja(x, C[1], a, b + 5, 5, 1) } else { caja(x, C[1], a, b, 4, 5); caja(x, C[0], a, b, 4, 4); caja(x, C[1], a + 3, b, 1, 5) } }))
  if (cable) [...s].forEach((l, k) => puntosMini(l).forEach(([i, j]) => caja(x, C[2], x0 + (k * 4 + i) * 5 + 2, y + j * 6 + 2, 1, 1)))
}
const PILA: [Tipo, number, number, number][] = [['I', 0, 0, 6], ['O', 0, -1, 4], ['T', 2, 2, 5], ['S', 0, 4, 5], ['L', 2, 10, 6], ['Z', 0, 6, 5], ['O', 0, 12, 5], ['J', 1, 17, 5], ['I', 1, 18, 4], ['S', 1, 15, 5]]
const CAEN: [Tipo, number, number, number][] = [['T', 0, 4, 4], ['J', 0, 4, 4], ['O', 0, 4, 3], ['L', 0, 4, 4], ['I', 0, 3, 3]]
function pintaPortada(t: number, C: Tono) {
  const j = lcd.juego, g = j === 'gatobra', es = idiomaActual() === 'es', Y = 40, rostro = Math.floor(t * 5) % 17 === 3 ? DORMIDO : DESPIERTO
  pixel(1); caja(x, C[0], 0, 0, ANCHO, ALTO); caja(x, C[3], 0, 0, ANCHO, 38); caja(x, C[2], 0, 2, ANCHO, 34); logo(NOMBRE_JUEGO[j], 4, C, !g)
  for (let b = Y; b < 104; b += 4) for (let a = (b / 4) % 2 ? 0 : 4; a < ANCHO; a += 8) caja(x, C[1], a, b, 1, 1)
  const gato = (y: number) => { x.save(); x.translate(56, y); x.scale(2, 2); mosaico(x, rostro, 0, 0, C); x.restore() }
  if (g) {
    gato(54); for (const [k, r, a, b] of PILA) piezaSuelta(x, C, k, r, a * 8, Y + b * 8)
    const ciclo = 2.6, n = Math.floor(t / ciclo), [k, r, a, h] = CAEN[n % CAEN.length], f = Math.floor((t % ciclo) / 0.26); if (f < 9 || f % 2 === 0) piezaSuelta(x, C, k, r, a * 8, Y + Math.min(h, f - 3) * 8); caja(x, C[2], 0, 36, ANCHO, 1); caja(x, C[3], 0, 37, ANCHO, 1); if (f < 4) { caja(x, C[3], 0, 0, ANCHO, 38); caja(x, C[2], 0, 2, ANCHO, 34); logo(NOMBRE_JUEGO[j], 4, C, false) }
  } else {
    // la culebra persigue la manzana alrededor del gato
    gato(54); const W = 11, H = 7, L = 2 * (W + H), en = (i: number) => { const p = ((i % L) + L) % L; return p < W ? [p, 0] : p < W + H ? [W, p - W] : p < 2 * W + H ? [2 * W + H - p, H] : [0, L - p] }, px = (i: number) => { const [a, b] = en(i); return [32 + a * 8, Y + b * 8] as const }
    const i = Math.floor(t * 9), [a, b] = en(i), [c, d] = en(i + 1), l = Array.from({ length: 13 }, (_, k) => px(i - k)); manzanaSuelta(x, C, ...px(i + 6)); culebra(x, C, l, { x: c - a, y: d - b }, [], false, i % 14 < 2)
  }
  // nivel, récord y el botón que parte
  caja(x, C[3], 0, 104, ANCHO, 40); caja(x, C[2], 0, 105, ANCHO, 1); const [n0, n1] = NIVELES[j], n = lcd.nivel[j], s = `${es ? 'NIVEL' : 'LEVEL'} ${n}`, claros = [C[0], C[0], C[0], C[0]] as unknown as Tono, m = Math.floor(t * 2) % 2, luz = lcd.t < 0.18 && lcd.toca
  centrado(x, s, 80, 110, C[0]); if (n > n0) mosaico(x, FLECHA, 36 - m - (luz && lcd.toca < 0 ? 2 : 0), 110, claros); if (n < n1) mosaico(x, FLECHA, 116 + m + (luz && lcd.toca > 0 ? 2 : 0), 110, claros, 2)
  centrado(x, `${es ? 'RÉCORD' : 'BEST'} ${estado().records[j]}`, 80, 122, C[1]); if (Math.floor(t * 2) % 4) centrado(x, `${es ? 'PULSA' : 'PRESS'} ${BOTON}`, 80, 134, C[0])
}
/** La pantalla que sale en la tarjeta para compartir: se ve chica, así que va con pixeles del doble. */
export function retrato(j: JuegoId, C: Tono) {
  lcd.juego = j; const g = j === 'gatobra', es = idiomaActual() === 'es', r = (c: string, a: number, b: number, w: number, h: number) => caja(x, c, a, b, w, h)
  llena(C[0]); for (let v = 0; v < 72; v += 2) for (let i = (v / 2) % 4; i < 80; i += 4) r(C[1], i, v, 1, 1)
  r(C[3], 0, 6, 80, 19); r(C[2], 0, 8, 80, 15); mini(x, NOMBRE_JUEGO[j], 40, 10, C[0], g ? 3 : 2, 2, true); r(C[2], 0, 56, 80, 16); r(C[3], 0, 56, 80, 1)
  // las mismas piezas de los juegos, a pixel doble
  if (g) { mosaico(x, DESPIERTO, 28, 32, C); for (const [k, r, u, v] of [['L', 2, 0, 40], ['O', 0, -8, 18], ['J', 2, 56, 40], ['Z', 0, 56, 24]] as [Tipo, number, number, number][]) piezaSuelta(x, C, k, r, u, v) }
  else { mosaico(x, DESPIERTO, 54, 32, C); culebra(x, C, [[32, 48], [24, 48], [24, 40], [24, 32], [16, 32], [8, 32], [8, 40], [8, 48], [0, 48]], { x: 1, y: 0 }, [], false, false); manzanaSuelta(x, C, 44, 48) }
  mini(x, lcd.nombre || estado().nombre, 40, 59, C[0], 1, 1, true); mini(x, (es ? 'RECORD ' : 'BEST ') + estado().records[j], 40, 66, C[1], 1, 1, true); listo()
}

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
/* El corazón de la sorpresa: cae la última letra, aparece un corazón que late y desde él la pantalla
   entera se pone rosada. Al rato el rosado vuelve al corazón, que se deshace en corazones chicos. */
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), ROSA = PANTALLA_SORPRESA.map(rgb), CX = 40, CY = 32
/** Pasa a rosado lo que cae dentro de un corazón de radio `r`, en pixeles del doble. */
function tine(r: number, C: Tono) {
  const im = x.getImageData(0, 0, ANCHO, ALTO), d = im.data, de = C.map(rgb)
  for (let j = 0; j < 72; j++) for (let i = 0; i < 80; i++) {
    const u = (i + 0.5 - CX) / r, v = (CY - j) / r + 0.2, q = u * u + v * v - 1; if (q * q * q - u * u * v * v * v > 0) continue
    for (const o of [0, 4, ANCHO * 4, ANCHO * 4 + 4]) {
      const p = (j * 2 * ANCHO + i * 2) * 4 + o; let k = 0, m = 1e9
      de.forEach((c, n) => { const e = Math.abs(c[0] - d[p]) + Math.abs(c[1] - d[p + 1]) + Math.abs(c[2] - d[p + 2]); if (e < m) { m = e; k = n } }); d[p] = ROSA[k][0]; d[p + 1] = ROSA[k][1]; d[p + 2] = ROSA[k][2]
    }
  }
  x.putImageData(im, 0, 0)
}
function enamora(a: number, C: Tono) {
  if (a < 0) return
  const [claro, , , borde] = PANTALLA_SORPRESA, r = a < 0.3 ? 0 : a < 1.1 ? ((a - 0.3) / 0.8) ** 2 * 100 : a < 4 ? 100 : (1 - Math.min(1, (a - 4) / 0.5)) ** 2 * 100
  if (r > 1) tine(r, C)
  if (a > 4.6) { lcd.amor = false; for (let i = 0; i < 7; i++) lcd.corazones.push({ x: CX - 2 + Math.cos(i * 0.9) * 9, y: CY + Math.sin(i * 0.9) * 7, t: (i % 3) * 0.12 }); return }
  const f = CORAZON_DIBUJO, W = f[0].length, px = CX - (W - 1) / 2, py = CY - 7, nuevo = a < 0.17
  if (nuevo) { sprite(x, ['.kk.kk.', 'krrkrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'], CX - 3, CY - 3, { k: borde, r: '#ff4d86' }); return }
  const late = (a - 0.17) % 0.85, k = late < 0.1 ? 2 : late < 0.2 ? 1 : 0; if (Math.floor((a - 0.17) / 0.85) >= latidos && a < 3.9) { latidos++; suena.late() }
  // en cada latido crece un pixel por lado
  const todo = (c: string) => ({ k: c, o: c, r: c, l: c }), corre = (n: number, c: string) => { for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.abs(i) + Math.abs(j) <= n) sprite(x, f, px + i, py + j, todo(c)) }
  corre(k + 1, claro); if (k) { corre(k, borde); corre(k - 1, '#ff4d86') }
  sprite(x, f, px, py, { k: k ? '#ff4d86' : borde, o: '#ec2f70', r: '#ff4d86', l: claro })
}
export function avanzaPantalla(dt: number, C: Tono) {
  const e = lcd.estado; lcd.tonos = C
  if (e === 'apagada' || e === 'basura' || e === 'vacia' || e === 'foto') return
  if (e === 'juego' || e === 'pausa' || e === 'fin') { // el juego corre a la velocidad del monitor
    const p = lcd.partida!; lcd.t += dt; if (e !== 'pausa') p.avanza(Math.min(dt, 0.05)); pixel(1); p.pinta(x, C, idiomaActual(), e === 'pausa')
    if (e === 'juego' && p.fin) { lcd.estado = 'fin'; lcd.t = 0; suena.calla(); lcd.alTerminar?.(lcd.juego, p.puntos) }
    listo(); return
  }
  if (e === 'titulo') { lcd.t += dt; lcd.reloj += dt; pintaPortada(lcd.reloj, C); listo(); return }
  acum += dt; if (acum < 1 / 12) return
  const paso = acum; acum = 0; lcd.t += paso; const t = lcd.t; pixel(2)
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
  if (lcd.amor) enamora(t - 1.6 - s.length * 0.16, C)
  listo()
}
