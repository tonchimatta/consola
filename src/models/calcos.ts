import * as THREE from 'three'
import { MUNDO, type Tono } from '../config'

/* Texturas dibujadas pixel por pixel en canvas chicos, siempre con NearestFilter. */
export function lienzo(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })!
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false
  t.colorSpace = THREE.NoColorSpace
  return { c, x, t }
}

/** Escribe con Press Start 2P a 8 px y elimina el suavizado. */
export function letras(x: CanvasRenderingContext2D, texto: string, px: number, py: number, color: string, tam = 8, centro = false) {
  const cv = document.createElement('canvas'); cv.width = Math.max(1, texto.length * tam + 4); cv.height = tam * 2
  const k = cv.getContext('2d', { willReadFrequently: true })!
  k.font = `${tam}px "Press Start 2P"`; k.textBaseline = 'top'; k.fillStyle = '#fff'; k.fillText(texto, 0, Math.floor(tam / 4))
  const d = k.getImageData(0, 0, cv.width, cv.height)
  const ancho = texto.length * tam
  x.fillStyle = color
  const ox = centro ? Math.round(px - ancho / 2) : px
  for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) if (d.data[(j * cv.width + i) * 4 + 3] > 110) x.fillRect(ox + i, py + j - Math.floor(tam / 4), 1, 1)
}

/** Dibuja un sprite escrito como filas de texto. */
export function sprite(x: CanvasRenderingContext2D, filas: string[], px: number, py: number, pal: Record<string, string>, espejo = false) {
  filas.forEach((f, j) => [...f].forEach((c, i) => {
    const col = pal[c]; if (!col) return
    x.fillStyle = col; x.fillRect(Math.round(px) + (espejo ? f.length - 1 - i : i), Math.round(py) + j, 1, 1)
  }))
}

const azar = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }

/** Pistas de circuito: líneas a 45 y 90 grados, puntos de soldadura y chips serigrafiados. */
export function pistas(w: number, h: number, semilla: number, n: number) {
  const { x, t } = lienzo(w, h); const r = azar(semilla)
  const claro = '#54c455', oro = '#f0c23c', osc = '#0a5a35'
  x.clearRect(0, 0, w, h)
  for (let i = 0; i < n; i++) {
    let px = Math.floor(r() * w), py = Math.floor(r() * h); x.fillStyle = i % 5 === 0 ? osc : claro
    x.fillRect(px - 1, py - 1, 2, 2)
    for (let k = 0; k < 4; k++) {
      const dx = [1, 0, -1, 0, 1, 1][Math.floor(r() * 6)], dy = dx === 0 ? (r() > .5 ? 1 : -1) : r() > .6 ? (r() > .5 ? 1 : -1) : 0
      const l = 3 + Math.floor(r() * 12)
      for (let q = 0; q < l; q++) { px += dx; py += dy; x.fillRect(px, py, 1, 1) }
    }
    x.fillRect(px - 1, py - 1, 2, 2)
  }
  for (let i = 0; i < n * 1.2; i++) { x.fillStyle = r() > .55 ? oro : '#eaf7c8'; x.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1) }
  t.needsUpdate = true
  return t
}

/** Nombre de quien arma la consola, en el lugar del logo. */
export const nombreCalco = lienzo(96, 14)
export function pintaNombre(nombre: string, color: string, letrasVisibles = 99) {
  const { x, c, t } = nombreCalco
  x.clearRect(0, 0, c.width, c.height)
  const s = nombre.toUpperCase().slice(0, letrasVisibles)
  // plaquita: casi invisible en el dibujo; el shader la usa solo sobre carcasas translúcidas
  if (nombre) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 1, Math.min(96, nombre.length * 8 + 12), 13) }
  letras(x, s, 2, 4, color)
  if (s) { x.fillStyle = color; for (let i = 0; i < 3; i++) x.fillRect(nombre.length * 8 + 3 + i * 3, 9 - i * 2, 2, 2 + i * 2) }
  t.needsUpdate = true
}

/* Letra de 3 x 5 para la pantalla de la consola y las etiquetas: cinco filas en octal. */
const MINI: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', 'Ñ': '70655', O: '75557', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', '.': '00002', ',': '00024', ':': '02020', '-': '00700', '!': '22202', '+': '02720', '/': '11244', '?': '71202', "'": '22000', '&': '25253', '¡': '20222', '¿': '20247',
}
const sinTilde = (c: string) => c === 'Ñ' ? c : c.normalize('NFD')[0]
/** Escribe en letra chica. `ex` y `ey` agrandan cada punto. Devuelve el ancho. */
export function mini(x: CanvasRenderingContext2D, texto: string, px: number, py: number, color: string, ex = 1, ey = ex, centro = false) {
  const s = [...texto.toUpperCase()], paso = 3 * ex + 1, ancho = s.length * paso - 1; let ox = centro ? Math.round(px - ancho / 2) : px; x.fillStyle = color
  for (const c of s) { const m = MINI[sinTilde(c)]; if (m) [...m].forEach((f, j) => { const v = +f; for (let i = 0; i < 3; i++) if (v & (4 >> i)) x.fillRect(ox + i * ex, py + j * ey, ex, ey) }); ox += paso }
  return ancho
}
/** El gato, con casco y chaleco, para la pantalla de la consola. */
export const GATO = {
  a: ['......kkkk.', '.....kllllk', 'k...kkkkkkk', 'k...kllklk.', 'k...kllllmk', '.kkkkkllkk.', '.kmmkmmmk..', '.kllmmllk..', '.klllllk...', '.kkllkkk...', '.k.k.k.k...', 'kk.kk.kk...'],
  b: ['......kkkk.', '.....kllllk', '....kkkkkkk', '.k..kllklk.', 'k...kllllmk', '.kkkkkllkk.', '.kmmkmmmk..', '.kllmmllk..', '.klllllk...', '.kkllkkk...', '..kk..kk...', '..k....k...'],
  s: ['......kkkk.', '.....kllllk', 'k...kkkkkkk', 'k...kllklk.', 'k...kllllmk', '.kkkkkllkk.', '.kmmkmmmk..', '.kllmmllk..', '.klllllk...', '.kkllkkkk..', 'k.k..k..k..', '...........'],
}

/* Etiquetas de los cartuchos, 64 x 48. */
export const etiquetas = { cartucho: lienzo(64, 48), cartucho2: lienzo(64, 48) }
const MARCO = '#fbfbe8', TINTA = '#1f2430'
export function pintaEtiqueta(cual: 'cartucho' | 'cartucho2', tono: Tono, polvo: number) {
  const { x, t } = etiquetas[cual], r = (c: string, a: number, b: number, w: number, h: number) => { x.fillStyle = c; x.fillRect(a, b, w, h) }
  r(MARCO, 0, 0, 64, 48)
  if (cual === 'cartucho') { // obra al atardecer: bloques que caen y el gato arriba
    r('#ffb14a', 2, 2, 60, 44); r('#ff7a5c', 2, 26, 60, 20); for (let i = 0; i < 60; i++) if (i % 2) r('#ff7a5c', 2 + i, 25, 1, 1)
    for (const [a, b, w, c, d] of [[2, 40, 12, '#8f2f6c', '#6a1f5a'], [14, 40, 12, '#1f98a0', '#1c5f7b'], [38, 40, 24, '#8f2f6c', '#6a1f5a'], [2, 34, 18, '#1f98a0', '#1c5f7b'], [44, 34, 18, '#ffe27a', '#dc9a2c'], [50, 28, 12, '#8f2f6c', '#6a1f5a']] as [number, number, number, string, string][]) for (let k = 0; k < w; k += 6) { r(TINTA, a + k, b, 6, 6); r(c, a + k, b, 5, 5); r(d, a + k + 3, b + 1, 2, 4) }
    for (const [a, b] of [[28, 22], [28, 28], [34, 28], [28, 34]]) { r(TINTA, a, b, 6, 6); r('#ffffff', a, b, 5, 5); r('#c6d8de', a + 3, b + 1, 2, 4) }
    sprite(x, GATO.a, 5, 22, { k: TINTA, l: '#f3c98a', m: '#d3f03a' })
  } else { // noche: el cable persigue una pila
    r('#2b2f77', 2, 2, 60, 44); for (let i = 0; i < 22; i++) r(i % 3 ? '#5a5fc4' : '#ffe27a', 3 + (i * 37) % 58, 16 + (i * 23) % 29, 1, 1)
    const via: [number, number][] = [[5, 40], [5, 24], [20, 24], [20, 38], [36, 38], [36, 24], [46, 24]]
    for (const [g, c] of [[6, TINTA], [4, '#3ed2ba'], [1, '#b8fff0']] as [number, string][]) for (let i = 0; i < via.length - 1; i++) { const [a, b] = via[i], [d, e] = via[i + 1], o = g === 1 ? 1 : 0; r(c, Math.min(a, d) - g / 2 + 3 - o, Math.min(b, e) - g / 2 + 3 - o, Math.abs(d - a) + g, Math.abs(e - b) + g) }
    r(TINTA, 46, 20, 9, 14); r('#fff6d0', 47, 21, 7, 12); r(TINTA, 51, 23, 2, 2); r(TINTA, 51, 29, 2, 2); r('#ffd45c', 55, 23, 4, 2); r('#ffd45c', 55, 29, 4, 2)
  }
  r(tono[2], 2, 2, 60, 14); r(MARCO, 2, 16, 60, 1); mini(x, cual === 'cartucho' ? 'GATOBRA' : 'CABLEBRA', 32, 4, MARCO, 2, 2, true)
  if (polvo > 0) for (let j = 0; j < 48; j++) for (let i = 0; i < 64; i++) { const k = (((i * 7 + j * 13) % 5) + ((i ^ j) & 3)) / 7; if (k < polvo * 0.95) r(k < 0.4 ? '#b7ad8e' : '#968c70', i, j, 1, 1) }
  t.needsUpdate = true
}

/** Papeles de regalo, un dibujo por capa. */
export function papel(tipo: number) {
  const { x, t, c } = lienzo(48, 48)
  const f = [['#e8425a', '#ffd9c2', '#a82450'], ['#2f9aa6', '#f7e27a', '#1d6480'], ['#f2b13c', '#c23b4e', '#fff3c4'], ['#7a4fc0', '#a4e05a', '#ffd0ec']][tipo]
  x.fillStyle = f[0]; x.fillRect(0, 0, 48, 48)
  if (tipo === 0) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { // crucetas
    const a = i * 12 + (j % 2) * 6, b = j * 12; x.fillStyle = (i + j) % 2 ? f[1] : f[2]; x.fillRect(a + 2, b + 4, 7, 3); x.fillRect(a + 4, b + 2, 3, 7)
  }
  if (tipo === 1) for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) { const d = (i + j) % 16; if (d < 4) { x.fillStyle = f[1]; x.fillRect(i, j, 1, 1) } else if (d === 8) { x.fillStyle = f[2]; x.fillRect(i, j, 1, 1) } }
  if (tipo === 2) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { // tornillos
    const a = i * 12 + (j % 2) * 6, b = j * 12; x.fillStyle = f[(i + j) % 2 + 1]; x.fillRect(a + 3, b + 2, 4, 6); x.fillRect(a + 2, b + 3, 6, 4); x.fillStyle = f[0]; x.fillRect(a + 3, b + 4, 4, 1)
  }
  if (tipo === 3) for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) { const z = Math.abs(((i + 24) % 12) - 6); const k = (j + z) % 12; if (k < 3) { x.fillStyle = f[1]; x.fillRect(i, j, 1, 1) } else if (k === 6) { x.fillStyle = f[2]; x.fillRect(i, j, 1, 1) } }
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true
  return { t, c, colores: f }
}
export const VERDES = MUNDO.pasto
