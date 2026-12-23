import { create } from 'zustand'
import { DISENO_INICIAL, NOMBRE, NOMBRE_MAX, SORPRESA, type Idioma } from './config'
import { CARTUCHOS, PIEZA, RANURAS, SUELTAS, TP, TT, type PiezaId, type Ranura } from './parts'
import type { Armado } from './reglas'
import { decodificaPegados, valida, type Pegado } from './models/stickers'
import { lee, TX, type Clave } from './textos'
import { base, esTranslucido, type Diseno } from './tonos'

export type Etapa = 'idioma' | 'regalo' | 'elegir' | 'armar' | 'revelar'
export type JuegoId = 'gatobra' | 'cablebra'
export const CARTUCHO_DE: Record<JuegoId, PiezaId> = { gatobra: 'cartucho', cablebra: 'cartucho2' }
export const JUEGO_DE = { cartucho: 'gatobra', cartucho2: 'cablebra' } as Record<PiezaId, JuegoId>

/* Diseño en la URL: un carácter por pieza, en el orden de RANURAS. */
export const codifica = (d: Diseno) => RANURAS.map(r => { const i = Math.max(0, r.opciones.findIndex(o => o.id === base(d[r.id]))); return (i + (esTranslucido(d[r.id]) ? r.opciones.length : 0)).toString(36) }).join('')
export function decodifica(t: string | null): Diseno | null {
  if (!t || t.length !== RANURAS.length) return null
  const d = { ...DISENO_INICIAL }
  for (const [k, r] of RANURAS.entries()) { const i = parseInt(t[k], 36), l = r.opciones.length; if (!(i >= 0 && i < l * (r.plastico ? 2 : 1))) return null; d[r.id] = r.opciones[i % l].id + (i >= l ? '*' : '') }
  return d
}
export const limpia = (t: string, n: number) => [...t.normalize('NFC')].filter(c => /[\p{L}\p{N} .,!?¡¿'&+\-]/u.test(c)).join('').slice(0, n)

export type Records = Record<JuegoId, number>
type Estado = Armado & {
  idioma: Idioma | null
  etapa: Etapa
  diseno: Diseno
  nombre: string
  barra: number
  ranura: Ranura
  /** Colores de antes de un cambio en varias piezas, para poder deshacerlo. */
  previo: Diseno | null
  silencio: boolean
  /** Abierta desde un link compartido: muestra la consola sin el mensaje. */
  visita: boolean
  ocupado: boolean
  /** Cuadro de diálogo. `espera`: hay que tocar o elegir para seguir. */
  dialogo: { texto: string; opciones?: string[]; espera: boolean; n: number; carta?: boolean } | null
  fin: 'sube' | 'nombre' | 'graba' | 'mensaje' | 'libre' | 'juego' | 'gato' | 'stickers'
  /** Stickers puestos en la consola, del de más abajo al de más arriba. */
  pegados: Pegado[]
  /** Cuántos trajo el gato hasta ahora: 0 ninguno, 1 el corazón, 2 todos. */
  bolsa: 0 | 1 | 2
  explota: number
  /** Eligiendo colores con la consola ya armada. */
  retoque: boolean
  /** Nombre de la pieza bajo el cursor. */
  rotulo: { id: PiezaId | 'destornillador'; hace?: 'voltea' | 'abre' | 'cierra'; x: number; y: number } | null
  /** Enseñando los controles de la vista. */
  ensena: boolean
  /** Cartucho puesto a jugar. `empezo` es falso en la portada; `fin`, verdadero al perder. */
  partida: { juego: JuegoId; empezo: boolean; fin: boolean; puntos: number; nuevo: boolean; cerca: boolean } | null
  records: Records
  tarjeta: JuegoId | null
  set: (p: Partial<Estado>) => void
  pinta: (p: Partial<Diseno>) => void
}

const LLAVE = 'consola-taller-v2', LLAVE_R = 'consola-records-2'
const url = new URLSearchParams(location.hash.slice(1))
const deUrl = decodifica(url.get('c'))
const visita = url.get('v') === '1' && !!deUrl
const lee1 = <T,>(k: string): Partial<T> => { try { return JSON.parse(localStorage.getItem(k) ?? '{}') as Partial<T> } catch { return {} } }
const guarda1 = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* sin almacenamiento */ } }
const guardado = visita ? {} as Partial<Estado> : lee1<Estado>(LLAVE)
const idioma = (guardado.idioma ?? lee1<{ idioma: Idioma }>(LLAVE).idioma ?? null) as Idioma | null

const CERO: Records = { gatobra: 0, cablebra: 0 }
export const VACIO: Armado = { puestas: [], arriba: true, cerrada: false, sale: {}, vuelta: { bat1: 1, bat2: 0, bat3: 0, bat4: 0 }, limpios: [] }
/** La consola terminada, con el cartucho indicado. */
export const COMPLETA = (c: PiezaId = 'cartucho'): Armado => ({ puestas: SUELTAS.filter(id => !CARTUCHOS.includes(id) || id === c), arriba: true, cerrada: true, sale: Object.fromEntries([...TP, ...TT].map(t => [t, 0])), vuelta: { bat1: 0, bat2: 1, bat3: 0, bat4: 1 }, limpios: [...CARTUCHOS] })
const recordsDe = (n: string): Records => ({ ...CERO, ...(lee1<Record<string, Records>>(LLAVE_R)[n.toUpperCase()] ?? {}) })
const nombre0 = limpia(visita ? url.get('n') ?? '' : guardado.nombre ?? NOMBRE, NOMBRE_MAX)
const entero = (t: string | null) => Math.max(0, Math.min(9999999, Math.floor(Number(t)) || 0))

export const useStore = create<Estado>((set, get) => ({
  ...VACIO,
  ...(visita ? COMPLETA(url.get('j') === '2' ? 'cartucho2' : 'cartucho') : { ...VACIO, puestas: (guardado.puestas ?? []).filter(i => PIEZA[i]), arriba: guardado.arriba ?? true, cerrada: guardado.cerrada ?? false, sale: guardado.sale ?? {}, vuelta: guardado.vuelta ?? VACIO.vuelta, limpios: guardado.limpios ?? [] }),
  idioma,
  etapa: !idioma ? 'idioma' : visita ? 'revelar' : guardado.etapa ?? 'regalo',
  diseno: deUrl ?? { ...DISENO_INICIAL, ...(guardado.diseno ?? {}) },
  nombre: nombre0,
  barra: 0, ranura: RANURAS.some(r => r.id === guardado.ranura) ? guardado.ranura! : 'frente', previo: null, silencio: guardado.silencio ?? false, visita, ocupado: false, dialogo: null, fin: 'sube', explota: 0,
  retoque: guardado.retoque ?? false, rotulo: null, ensena: false, partida: null,
  records: visita ? { gatobra: entero(url.get('g')), cablebra: entero(url.get('b')) } : recordsDe(nombre0),
  tarjeta: null,
  pegados: visita ? decodificaPegados(url.get('s')) : valida(guardado.pegados), bolsa: 0,
  set: p => set(p),
  pinta: p => set({ diseno: { ...get().diseno, ...p } }),
}))
export const estado = () => useStore.getState()
/** Si a este nombre le toca la sorpresa de los stickers. */
export const esperado = (n: string) => SORPRESA.includes(n.trim().toLowerCase())

useStore.subscribe((s, a) => {
  if (s.idioma !== a.idioma && s.idioma) { document.documentElement.lang = s.idioma; document.title = TX.titulo[s.idioma] }
  if (s.visita) return
  if (s.diseno !== a.diseno) { const h = new URLSearchParams(location.hash.slice(1)); h.set('c', codifica(s.diseno)); history.replaceState(null, '', '#' + h.toString()) }
  if (s.nombre !== a.nombre) s.set({ records: recordsDe(s.nombre) })
  const K = ['idioma', 'etapa', 'diseno', 'nombre', 'puestas', 'arriba', 'cerrada', 'sale', 'vuelta', 'limpios', 'silencio', 'retoque', 'ranura', 'pegados'] as const
  if (K.some(k => s[k] !== a[k])) guarda1(LLAVE, Object.fromEntries(K.map(k => [k, k === 'etapa' && s.etapa === 'idioma' ? 'regalo' : s[k]])))
})
if (idioma) { document.documentElement.lang = idioma; document.title = TX.titulo[idioma] }

/** Guarda el puntaje si es el mejor. Devuelve si es un récord nuevo. */
export function anota(j: JuegoId, puntos: number): boolean {
  const s = estado(); if (puntos <= s.records[j]) return false
  const r = { ...s.records, [j]: puntos }; s.set({ records: r })
  if (!s.visita && s.nombre) guarda1(LLAVE_R, { ...lee1<Record<string, Records>>(LLAVE_R), [s.nombre.toUpperCase()]: r }); return true
}
export const olvida = () => { const { idioma: i, silencio } = estado(); guarda1(LLAVE, { idioma: i, silencio }) }
export const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches
export const TACTIL = matchMedia('(pointer: coarse)').matches

export const idiomaActual = (): Idioma => estado().idioma ?? (navigator.language.startsWith('es') ? 'es' : 'en')
export const t = (k: Clave, v?: Record<string, string | number>) => lee(TX[k], idiomaActual(), v)
/** Textos que se actualizan solos al cambiar el idioma. */
export function useT() { const i = useStore(s => s.idioma) ?? idiomaActual(); return Object.assign((k: Clave, v?: Record<string, string | number>) => lee(TX[k], i, v), { i }) }
