import * as THREE from 'three'
import { AUTORIA, SITIO, type Tono } from './config'
import { cam } from './engine/camara'
import { comun } from './engine/pixelMaterial'
import { post } from './engine/pipeline'
import { aplica, explosion, marcos } from './engine/poses'
import { letras } from './models/calcos'
import { lcd, NOMBRE_JUEGO, retrato } from './models/pantalla'
import { motor } from './scene/Director'
import { estado, t, type JuegoId } from './store'
import { tonoCartucho, tonoPantalla } from './tonos'
import { COL, RETRATO } from './models/rostro'

/* La tarjeta para compartir es un cartucho gigante, del color del cartucho de cada quien:
   la etiqueta lleva la foto real de su consola, su nombre y su récord. */
export type Formato = 'historia' | 'post'
const TAM = { historia: { w: 270, h: 480, k: 4 }, post: { w: 640, h: 360, k: 3 } }
const TINTA = '#1f2430', PAPEL = '#fbfbe8'

/** La consola de frente, un pixel de su pantalla por pixel de la foto; el grosor se ve de lado. */
function foto(w: number, h: number, j: JuegoId, dy: number) {
  const m = marcos.heroe, p0 = m.p.clone(), q0 = m.q.clone(), e0 = explosion.v, n0 = post.uNoche.value, s0 = post.uSacude.value.clone(), j0 = lcd.juego, dir = new THREE.Vector3(Math.SQRT1_2 * Math.cos(Math.PI / 6), 0.5, Math.SQRT1_2 * Math.cos(Math.PI / 6))
  const gato = motor.escena!.getObjectByName('tuerca'), v0 = gato?.visible; if (gato) gato.visible = false
  const r = motor.tubo!.retrata(motor.gl!, motor.escena!, cam, w, h, () => {
    retrato(j, tonoPantalla(estado().diseno)); explosion.v = 0; post.uNoche.value = 0; post.uSacude.value.set(0, 0)
    const o = new THREE.Vector3(0, 6, 0); cam.position.copy(o).addScaledVector(dir, 110); cam.up.set(0, 1, 0); cam.lookAt(o); m.q.copy(cam.quaternion); m.p.copy(o); m.s = 1
    const a = w / 2 / 15.625, b = h / 2 / 15.625, d = dy / 15.625; cam.left = -a; cam.right = a; cam.top = b + d; cam.bottom = -b + d; cam.updateMatrixWorld(); cam.updateProjectionMatrix(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
    // la pantalla queda sin deformar y lo que está detrás se corre: se ve el costado
    const z = -(110 - 1.2), sx = -0.3, sy = -0.24, S = new THREE.Matrix4().set(1, 0, sx, -sx * z, 0, 1, sy, -sy * z, 0, 0, 1, 0, 0, 0, 0, 1); cam.projectionMatrix.multiply(S); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    comun.uFoco.value.copy(o); aplica()
  })
  m.p.copy(p0); m.q.copy(q0); explosion.v = e0; post.uNoche.value = n0; post.uSacude.value.copy(s0); lcd.juego = j0; aplica(); if (gato) gato.visible = v0!; return r
}
/** Texto con la letra de la consola, ampliado un número entero de veces. */
function rotula(x: CanvasRenderingContext2D, s: string, px: number, py: number, color: string, k = 1, centro = false) {
  const c = document.createElement('canvas'); c.width = s.length * 8; c.height = 12; letras(c.getContext('2d')!, s, 0, 3, color); x.imageSmoothingEnabled = false
  x.drawImage(c, centro ? Math.round(px - (s.length * 8 - 1) * k / 2) : px, py - 3 * k, c.width * k, 12 * k); return s.length * 8 * k
}
export function creaTarjeta(j: JuegoId, f: Formato): HTMLCanvasElement {
  const { w, h, k } = TAM[f], s = estado(), T = tonoCartucho(s.diseno, j === 'gatobra' ? 'cartucho' : 'cartucho2') as Tono, c = document.createElement('canvas'); c.width = w; c.height = h
  const x = c.getContext('2d')!, r = (q: string, a: number, b: number, u: number, v: number) => { x.fillStyle = q; x.fillRect(a, b, u, v) }, puntos = s.records[j], nombre = s.nombre.toUpperCase(), alto = f === 'historia'
  // plástico: cuerpo, luces y estrías
  r(T[1], 0, 0, w, h); r(T[0], 0, 0, w, 3); r(T[0], 0, 0, 3, h); r(T[2], w - 3, 3, 3, h - 3); r(T[2], 3, h - 3, w - 3, 3)
  for (let i = 0; i < (alto ? 5 : 4); i++) { const y = 10 + i * 6; r(T[2], 14, y, w - 28, 2); r(T[0], 14, y + 2, w - 28, 1) }
  for (let j2 = 0; j2 < h; j2 += 2) for (let i = (j2 % 4) / 2; i < 10; i += 2) if (i > 3) { r(T[0], i, j2, 1, 1); r(T[2], w - i - 1, j2, 1, 1) }
  const L = alto ? { x: 16, y: 44, w: 238, h: 384 } : { x: 22, y: 38, w: 596, h: 286 }
  r(T[2], L.x - 3, L.y - 3, L.w + 6, L.h + 6); r(T[0], L.x - 2, L.y + L.h + 2, L.w + 5, 1); r(T[0], L.x + L.w + 2, L.y - 2, 1, L.h + 5); r(PAPEL, L.x, L.y, L.w, L.h)
  // cinta con el nombre del juego
  const REC = t('record').normalize('NFD').replace(/[^a-z ]/gi, '').toUpperCase()
  const G = j === 'gatobra' ? ['#ffb14a', '#ff7a5c', '#8f2f6c'] : ['#5a5fc4', '#2b2f77', '#0f7d74']
  if (alto) {
    r(G[1], L.x + 4, L.y + 4, L.w - 8, 26); r(G[0], L.x + 4, L.y + 4, L.w - 8, 3); rotula(x, NOMBRE_JUEGO[j], w / 2, L.y + 11, '#ffffff', 2, true)
    let y = L.y + 38; const ancho = nombre.length * 16; rotula(x, nombre, w / 2, y, TINTA, ancho < L.w - 10 ? 2 : 1, true); y += 23
    if (puntos) { rotula(x, REC, w / 2, y, G[2], 1, true); y += 14; const e = String(puntos).length < 7 ? 4 : 3; rotula(x, String(puntos), w / 2, y, G[2], e, true); y += 8 * e + 6 }
    const fh = L.y + L.h - 4 - y, im = foto(L.w - 8, fh, j, 0); x.drawImage(im, L.x + 4, y)
    rotula(x, AUTORIA, w / 2, h - 41, T[3], 1, true); rotula(x, AUTORIA, w / 2, h - 42, claro(T) ? TINTA : '#ffffff', 1, true); rotula(x, SITIO, w / 2, h - 25, T[3], 1, true); rotula(x, SITIO, w / 2, h - 26, claro(T) ? TINTA : '#ffffff', 1, true)
  } else {
    const fw = 306, im = foto(fw, L.h - 8, j, 0), cx = L.x + 4 + (L.w - fw - 12) / 2; x.drawImage(im, L.x + L.w - fw - 4, L.y + 4); const W = L.w - fw - 12
    r(G[1], L.x + 4, L.y + 4, W, 40); r(G[0], L.x + 4, L.y + 4, W, 4); rotula(x, NOMBRE_JUEGO[j], cx, L.y + 15, '#ffffff', 3, true)
    rotula(x, nombre, cx, L.y + 78, TINTA, nombre.length < 8 ? 4 : 3, true); if (puntos) { rotula(x, REC, cx, L.y + 138, G[2], 2, true); const n = String(puntos).length; rotula(x, String(puntos), cx, L.y + 166, G[2], n < 6 ? 6 : 4, true) }
    else { // sin récord todavía, firma Tuerca
      const K = 6, a = Math.round(cx - 12 * K), b = L.y + 118; RETRATO.forEach((l, v) => [...l].forEach((q, u) => { if (COL[q]) r(COL[q], a + u * K, b + v * K, K, K) })); rotula(x, t('aMano'), cx, L.y + L.h - 20, G[2], 1, true)
    }
    const col = claro(T) ? TINTA : '#ffffff'; rotula(x, AUTORIA, L.x + 4, h - 20, col); rotula(x, SITIO, L.x + L.w - 4 - SITIO.length * 8, h - 20, col)
  }
  const g = document.createElement('canvas'); g.width = w * k; g.height = h * k; const y = g.getContext('2d')!; y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, g.width, g.height); return g
}
/** El plástico es claro: el texto encima va oscuro. */
function claro(T: Tono) { const n = parseInt(T[1].slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) > 135 }
