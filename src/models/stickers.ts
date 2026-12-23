import type * as THREE from 'three'
import type { PiezaId } from '../parts'
import { lienzo } from './calcos'

/* Los stickers del regalo, dibujados pixel por pixel, y las láminas con lo que está pegado.
   Una lámina cubre una cara completa de la consola: cada pieza muestra el trozo que le toca,
   así un sticker puede cruzar botones, lente y carcasa, y se separa con ellos. */

/** Lado de un pixel de sticker, en cm de la consola. */
export const CELDA = 0.08
export const LAMINA = { w: 116, h: 188 }

const DIBUJOS: { id: string; pal: Record<string, string>; f: string[] }[] = [
  { id: 'corazon', pal: { k: '#8d2c3e', o: '#f65d88', r: '#fd82a5', l: '#fdc6d0' }, f: [
    '..kkkk...kkkk..', '.korrrk.krrrrk.', 'korrrrrkrrllrrk', 'korrrrrrrrrlrrk', 'korrrrrrrrrrlrk', 'korrrrrrrrrrrrk', '.korrrrrrrrrrk.',
    '.koorrrrrrrrok.', '..kooorrrrrok..', '...kooorrrok...', '....koorrok....', '.....koook.....', '......kok......', '.......k.......'] },
  { id: 'gato', pal: { k: '#151116', n: '#edc185', r: '#eb6c9b', c: '#c28464', p: '#faacc9', b: '#f7e9d5', v: '#66000e', m: '#a83232', l: '#d74042' }, f: [
    '................kk....', '.kk............knrk...', 'krnk..........kcrpk...', 'kprnkk.......kccbpk...', 'kpprnckkkkkkkkbbbbk...', 'kpppccnnnnnnbbbbkkbk..', 'kppppcnnkkknnpprbbbk..', 'kppppcnnnnnbbbpbbbbck.', '.kprccnnnbbkkkkkkbbbck',
    '.krccnnnbbkkvvvvvkkbck', '..kcnnnbbkkvvvvvvvvbck', '..kcnbbbbkvvvvvvvmmbbk', '..kccccbbkvvvvvvmmmbbk', '..kcccbbbkvllmmlllmbbk', '..kccbbbbkmllmmllmmbbk', '...kbbbbbbmlllllmmbbk.', '...kbbbbbbbmmmmmmbbk..', '...knbbbbbbbbbbbbbbk..',
    '..knnbbbbbbbbbbbbbbk..', '..knnbbbbbbbbbbbbbbk..', '.knnnbbbbbbbbbbbbbbk..', 'knnnbbbbbbbbbbbbbbbk..', 'knnbbbbbbbbbbbbbbbbk..', 'kkkkkkkkkkkkkkkkkkkk..'] },
  { id: 'control', pal: { k: '#2c2626', w: '#ffffff', g: '#d6d5d5', n: '#020202', a: '#03b1e7', v: '#4cbd45', r: '#e60615', y: '#fce603' }, f: [
    '...kkkkk.........kkkkk...', '..kwwwwgk.......kgwwwwk..', '.kgwwwwwgkkkkkkkgwwwwwgk.', 'kgwwwwwwwwwgggwwwwwwwwwgk', 'kwwwnnwwwwwwwwwwwwwaawwwk', 'kwwwnnwwwwwwwwwwwwwaawwwk', 'kwnnnnnnwwnnwnnwwvvwwrrwk', 'kwnnnnnnwwwwwwwwwvvwwrrwk',
    'kwwwnnwwwwwwwwwwwwwyywwwk', 'kwwwnnwwwwwgggwwwwwyywwwk', 'kwwwwwwwgggggggggwwwwwwwk', 'kgwwwwwgkkkkkkkkkgwwwwwgk', 'kggwwwgk.........kgwwwggk', 'kggwggk...........kggwggk', '.kgggk.............kgggk.', '..kkk...............kkk..'] },
  { id: 'creeper', pal: { v: '#8ac14a', s: '#4baf4d', o: '#538c2e', p: '#ffcdd2' }, f: [
    'vvvvvvvvss', 'vvvvvvvvss', 'voovvoovss', 'voovvoovss', 'ppvoovppss', 'vvoooovvss', 'vvovvovvss', 'vvvvvvvvss', '.ssssssss.', '.vvvvvvss.', '.vvvvvvss.', '.vvvvvvss.', 'vvssvvssss', 'vvssvvssvs', 'vvssvvssvs'] },
  { id: 'largo', pal: { k: '#17151c', w: '#ffffff' }, f: [
    '..kk......kk.........................', '.kwwk....kwwk........................', '.kwwwk...kwwwk.......................', '.kwwwwkkkwwwwwkkkkkkkkkk.............', 'kwwkkkkwwwkkkwwwwwwwwwwwk............', 'kwkwwwwkwkwwwkwwwwwwwwwwwk.......kkk.', 'kwkwkwwkwkwkwkwwwwwwwwwwwk...kkkkwwwk',
    'kwkwwwwkwkwwwkwwwwwwwwwwwkkkkwwwwwwk.', 'kwwkkkkwwwkkkwwwwwwwwwwwwwwwwwwwkkk..', 'kwwwwwwwwwwwwwwwwwwwwwwwwwwwkkkk.....', 'kwwkkkwwwkkkkkkkkkwwwkwwwkkk.........', 'kwk...kwk.........kwk.kwk............', '.k....kwk.........kwk.kwk............', '.......k...........k...k.............'] },
  { id: 'naranjo', pal: { k: '#17151c', o: '#ffa94d', d: '#ff8a14', c: '#ffecc8', y: '#ffd592', p: '#ffb5a8', n: '#ff9a84', t: '#ff6f78' }, f: [
    '...................kkk....', '..................kdpck...', '.................kdkppck..', '................kddkppck..', '..kkkkk...kkkkkkcdkpppck..', '.kddccckkkcccccccdkpppck..', 'kpkkdddcccddddddoookkpck..', 'kpppkkdddddoodddddoookck..', 'kppppkoddodoooddodooooock.', '.kpppkoodoodooodoodoooock.', '.kppkoooooooooooooyyyyock.', '.kpkoooooooooooooyykkkyock', '..koooooyyyyooooyykyyykock', '..kooooykkkyokkkkyyyyoodck', '..koooykyyykyknnkyyyyoodck', '..kdoooyyyyooykkyyyyoooock', '..kddoooooyyyykkyyyyyoodck', '..koddoooyyykkkkkkkkyooock', '..kodddooyykkttkttkyyooock', '...kdodooyyykttkttkyyoock.', '...kdodooyyyykttttkyyoock.', '....kddoooyyykttttkyoock..', '....kkdoooooyyykkkyoock...', '...kddokooooooooooockkk...', '..kddooooooooooockkkoock..', '.kodddooooookkkkkooddoock.', '.kdddoooooooooooooooooock.', 'kddddoooooooooooooodddoock', 'kodddddoooooooooooooodddck', '.kkooooooooooooooooooookk.', '...kkkkooooooooooookkkk...', '.......kkkkkkkkkkkk.......'] },
  { id: 'bicho', pal: { k: '#17151c', w: '#ffffff' }, f: [
    '........k........', '....kk..kk..kk...', '..k..kk..k.kk....', '..kk.kkkkkkkk..k.', '...kkkkkkkkkkkkk.', '....kkkkkkkkkkk..', '.kkkkwwkkkwwkk...', '...kwwwwkwwwwkkk.', 'kk.kwwkwkwkwwkwkk', '.kkkkwwkkkwwkkk..', '...kkkkkkkkkkwkk.', '..kkkkkkkkkkkk...', '.kkwkkkkkkkkwkk..', '...kk..k.kwkk....', '...k..kk.kk.kk...', '......k...k......'] },
  { id: 'perro', pal: { k: '#17151c', w: '#ffffff', r: '#dc3224' }, f: [
    '.......kkkkk....', '......kwwwwwk...', '.....kwwwwwwwk..', '..kkkwwwwwwwwwk.', '.kwwwwkwwwwkwkk.', 'kwwwwwkwwwkwkkwk', 'kwwwwwwwwwkwkkkk', 'kwwwwwwwwwkwkkkk', '.kwwwwwwwwkwkkkk', '..kkwwwwwwkwkkkk', '....kkkwwk.kwkk.', '......rrr...kk..', '.....kwwwk......', '....kwwkwk......', '....kwwkwk......', '...kwwwkwwk.....', '...kwwwkwwk.....', '...kwwwwkk......', '....kwwwwkk.....', '.....kwwwwwk....', '......kwkkk.....', '....kkwwwk......', '...kwwwwwwk.....', '...kkkkkkkk.....'] },
  { id: 'dino', pal: { k: '#17151c', w: '#ffffff' }, f: [
    '...........kkkkkkkk.', '..........kkwkkkkkkk', '..........kkkkkkkkkk', '..........kkkkkkkkkk', '..........kkkkkkkkkk', '..........kkkkk.....', '..........kkkkkkkk..', 'k........kkkkk......', 'k......kkkkkkk......', 'kk....kkkkkkkkkk....', 'kkk..kkkkkkkkk.k....', 'kkkkkkkkkkkkkk......', 'kkkkkkkkkkkkkk......', '.kkkkkkkkkkkkk......', '..kkkkkkkkkkk.......', '...kkkkkkkkk........', '....kkkkkkk.........', '.....kkk.kk.........', '.....kk...k.........', '.....k....k.........', '.....kk...kk........'] },
]
/** El dibujo del corazón, para que la pantalla de la consola muestre el mismo. */
export const CORAZON_DIBUJO = DIBUJOS[0].f
/** Orden de los stickers: no cambiarlo, los links guardan el número. El primero es el que entrega el gato. */
export const CORAZON = 0
export type DefSticker = { id: string; w: number; h: number; c: HTMLCanvasElement; t: THREE.CanvasTexture; lleno: (x: number, y: number) => boolean }
/** Cada dibujo va recortado con un borde blanco de un pixel, un poco más oscuro abajo: el canto del vinilo. */
export const STICKERS: DefSticker[] = DIBUJOS.map(({ id, pal, f }) => {
  const W = Math.max(...f.map(l => l.length)), w = W + 2, h = f.length + 2, { c, x, t } = lienzo(w, h)
  const hay = (i: number, j: number) => { const k = f[j - 1]?.[i - 1]; return !!k && k !== '.' }
  const lleno = (i: number, j: number) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (hay(i + a, j + b)) return true; return false }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (lleno(i, j)) { x.fillStyle = hay(i, j) ? pal[f[j - 1][i - 1]] : lleno(i, j + 1) ? '#ffffff' : '#ccd6dc'; x.fillRect(i, j, 1, 1) }
  t.needsUpdate = true; return { id, w, h, c, t, lleno }
})

/** Un sticker puesto. `x` e `y`: su esquina de arriba a la izquierda en la lámina, mirando esa cara de frente. `c`: el cartucho que estaba puesto al pegarlo por detrás. */
export type Pegado = { s: number; cara: 1 | -1; x: number; y: number; c?: 'cartucho' | 'cartucho2' }
export const laminas = { frente: lienzo(LAMINA.w, LAMINA.h), atras: lienzo(LAMINA.w, LAMINA.h), cartucho: lienzo(LAMINA.w, LAMINA.h), cartucho2: lienzo(LAMINA.w, LAMINA.h) }
export const laminaDe = (id: PiezaId): { t: THREE.CanvasTexture; cara: 1 | -1 } | null => {
  if (id === 'cartucho' || id === 'cartucho2') return { t: laminas[id].t, cara: -1 }
  if (id === 'carcasaTrasera' || id === 'tapa') return { t: laminas.atras.t, cara: -1 }
  return ['carcasaFrontal', 'lente', 'pantalla', 'cruceta', 'botonA', 'botonB', 'start', 'select'].includes(id) ? { t: laminas.frente.t, cara: 1 } : null
}
/** Repinta las láminas. `sombra`: dónde caería el sticker que va en la mano. */
export function pintaPegados(lista: Pegado[], sombra: Pegado | null = null) {
  for (const [k, { x, t }] of Object.entries(laminas)) {
    x.clearRect(0, 0, LAMINA.w, LAMINA.h); const va = (p: Pegado) => k === 'frente' ? p.cara > 0 : p.cara < 0 && (k === 'atras' || p.c === k)
    for (const p of lista) if (va(p)) x.drawImage(STICKERS[p.s].c, p.x, p.y)
    if (sombra && va(sombra)) { const d = STICKERS[sombra.s]; x.fillStyle = 'rgba(0,0,0,.4)'; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (d.lleno(i, j)) { x.clearRect(sombra.x + i + 1, sombra.y + j + 2, 1, 1); x.fillRect(sombra.x + i + 1, sombra.y + j + 2, 1, 1) } }
    t.needsUpdate = true
  }
}

/* En el link, seis caracteres por sticker: cuál, dónde (0 delante, 1 y 2 detrás según el cartucho) y su esquina. */
const dos = (n: number) => (n + 40).toString(36).padStart(2, '0')
export const codificaPegados = (l: Pegado[]) => l.map(p => p.s.toString(36) + (p.cara > 0 ? 0 : p.c === 'cartucho2' ? 2 : 1) + dos(p.x) + dos(p.y)).join('')
export function decodificaPegados(t: string | null): Pegado[] {
  return valida((t ?? '').match(/.{6}/g)?.map(k => ({ s: parseInt(k[0], 36), cara: k[1] === '0' ? 1 : -1, x: parseInt(k.slice(2, 4), 36) - 40, y: parseInt(k.slice(4), 36) - 40, c: k[1] === '2' ? 'cartucho2' : 'cartucho' })) ?? [])
}
/** Descarta lo que no calza: stickers que no existen, repetidos o fuera de la consola. */
export function valida(l: unknown): Pegado[] {
  const vistos = new Set<number>(); if (!Array.isArray(l)) return []
  return (l as Pegado[]).filter(p => { const d = STICKERS[p?.s]; if (!d || vistos.has(p.s) || !Number.isInteger(p.x) || !Number.isInteger(p.y) || p.x < 0 || p.y < 0 || p.x + d.w > LAMINA.w || p.y + d.h > LAMINA.h) return false; vistos.add(p.s); return true })
    .map(p => ({ s: p.s, cara: p.cara === -1 ? -1 : 1, x: p.x, y: p.y, ...(p.cara === -1 ? { c: p.c === 'cartucho2' ? 'cartucho2' : 'cartucho' } as const : {}) }))
}
