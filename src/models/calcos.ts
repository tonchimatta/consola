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

export const etiquetaCalco = lienzo(64, 48)
export function pintaEtiqueta(texto: string, tono: Tono, suciedad: number, limpio?: (x: number, y: number) => boolean) {
  const { x, t } = etiquetaCalco
  x.fillStyle = '#fbfbe8'; x.fillRect(0, 0, 64, 48)
  x.fillStyle = tono[0]; x.fillRect(2, 2, 60, 44)
  x.fillStyle = tono[1]; for (let j = 0; j < 44; j++) for (let i = 0; i < 60; i++) if (i + j > 62 && ((i + j) % 2 === 0 || i + j > 78)) x.fillRect(2 + i, 2 + j, 1, 1)
  // sol de pixeles y hoja, dibujo propio
  x.fillStyle = '#fbfbe8'; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) if (i * i + j * j < 46 && !(j > 1 && j % 2 === 0)) x.fillRect(32 + i, 34 + j, 1, 1)
  const palabras = texto.toUpperCase().split(' '); const filas: string[] = []
  for (const p of palabras) { const u = filas[filas.length - 1]; if (u !== undefined && (u + ' ' + p).length <= 7) filas[filas.length - 1] = u + ' ' + p; else filas.push(...(p.match(/.{1,7}/g) ?? [''])) }
  x.fillStyle = tono[2]; x.fillRect(2, 3, 60, 4 + Math.min(2, filas.length) * 9)
  filas.slice(0, 2).forEach((f, i) => letras(x, f, 32, 6 + i * 9, '#fbfbe8', 8, true))
  if (suciedad > 0) for (let j = 0; j < 48; j++) for (let i = 0; i < 64; i++) {
    if (limpio?.(i, j)) continue
    const n = ((i * 7 + j * 13) % 5) + ((i ^ j) & 3)
    if (n < 6) { x.fillStyle = n < 3 ? '#b7ad8e' : '#968c70'; x.fillRect(i, j, 1, 1) }
  }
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
