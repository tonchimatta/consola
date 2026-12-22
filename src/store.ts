import { create } from 'zustand'
import { BOTONES, CARCASAS, DISENO_INICIAL, ETIQUETA, ETIQUETA_MAX, LENTES, NOMBRE, NOMBRE_MAX, PANTALLAS, TORNILLOS, type Opcion } from './config'
import { ORDEN_IDS, PIEZA, PIEZAS, ULTIMO_PASO, type PiezaId, type Ranura } from './parts'
import type { Diseno } from './tonos'

export type Etapa = 'regalo' | 'elegir' | 'armar' | 'revelar'

/* Diseño en la URL: una letra por opción, en un orden fijo. */
const LISTAS: [keyof Diseno, Opcion[]][] = [
  ['frente', CARCASAS], ['atras', CARCASAS], ['lente', LENTES], ['pantalla', PANTALLAS], ['cruceta', BOTONES], ['a', BOTONES], ['b', BOTONES],
  ['ss', BOTONES], ['membranas', BOTONES], ['tapa', CARCASAS], ['tornillos', TORNILLOS], ['cartucho', BOTONES]]
export const codifica = (d: Diseno) =>
  LISTAS.map(([k, l]) => { const i = l.findIndex(o => o.id === d[k]); return i < 0 ? 'z' : i.toString(36) }).join('') + (d.frenteT ? 1 : 0) + (d.atrasT ? 1 : 0)
export function decodifica(t: string | null): Diseno | null {
  if (!t || t.length !== LISTAS.length + 2) return null
  const d: Record<string, unknown> = { ...DISENO_INICIAL }
  LISTAS.forEach(([k, l], i) => { d[k] = t[i] === 'z' ? 'igual' : (l[parseInt(t[i], 36)]?.id ?? DISENO_INICIAL[k]) })
  if (d.frente === 'igual') d.frente = DISENO_INICIAL.frente
  d.frenteT = t[LISTAS.length] === '1'; d.atrasT = t[LISTAS.length + 1] === '1'
  return d as Diseno
}

const limpia = (t: string, n: number) => [...t.normalize('NFC')].filter(c => /[\p{L}\p{N} .,!?¡¿'&+\-]/u.test(c)).join('').slice(0, n)

type Estado = {
  etapa: Etapa
  diseno: Diseno
  nombre: string
  etiqueta: string
  puestas: PiezaId[]
  paso: number
  barra: number
  ranura: Ranura
  silencio: boolean
  /** Abierta desde un link compartido: muestra la consola sin el mensaje. */
  visita: boolean
  ocupado: boolean
  pista: boolean
  limpio: boolean
  /** Cuadro de diálogo. `espera`: hay que tocar o elegir para seguir. */
  dialogo: { texto: string; opciones?: string[]; espera: boolean; n: number; carta?: boolean } | null
  tornillo: { id: PiezaId; p: number } | null
  fin: 'sube' | 'nombre' | 'graba' | 'mensaje' | 'libre'
  explota: number
  /** Eligiendo colores con la consola ya armada. */
  retoque: boolean
  aviso: string
  set: (p: Partial<Estado>) => void
  pinta: (p: Partial<Diseno>) => void
  coloca: (id: PiezaId) => void
}

const LLAVE = 'consola-taller-v1'
const url = new URLSearchParams(location.hash.slice(1))
const deUrl = decodifica(url.get('c'))
const visita = url.get('v') === '1' && !!deUrl
let guardado: Partial<Estado> = {}
try { guardado = JSON.parse(localStorage.getItem(LLAVE) ?? '{}') } catch { /* sin almacenamiento */ }
if (visita) guardado = {}

export const useStore = create<Estado>((set, get) => ({
  etapa: visita ? 'revelar' : guardado.etapa ?? 'regalo',
  diseno: deUrl ?? { ...DISENO_INICIAL, ...(guardado.diseno ?? {}) },
  nombre: limpia(visita ? url.get('n') ?? '' : guardado.nombre ?? NOMBRE, NOMBRE_MAX),
  etiqueta: limpia(visita ? url.get('e') ?? ETIQUETA : guardado.etiqueta ?? ETIQUETA, ETIQUETA_MAX),
  puestas: visita ? [...ORDEN_IDS] : (guardado.puestas ?? []).filter(i => PIEZA[i]),
  paso: guardado.paso ?? 1,
  barra: 0,
  ranura: 'frente',
  silencio: guardado.silencio ?? false,
  visita,
  ocupado: false,
  pista: false,
  limpio: guardado.limpio ?? false,
  dialogo: null,
  tornillo: null,
  fin: 'sube',
  explota: 0,
  retoque: guardado.retoque ?? false,
  aviso: '',
  set: p => set(p),
  pinta: p => set({ diseno: { ...get().diseno, ...p } }),
  coloca: id => { if (!get().puestas.includes(id)) set({ puestas: [...get().puestas, id] }) },
}))
export const estado = () => useStore.getState()
export { limpia }

useStore.subscribe((s, a) => {
  if (s.visita) return
  if (s.diseno !== a.diseno) {
    const h = new URLSearchParams(location.hash.slice(1)); h.set('c', codifica(s.diseno))
    history.replaceState(null, '', '#' + h.toString())
  }
  if (s.etapa !== a.etapa || s.diseno !== a.diseno || s.nombre !== a.nombre || s.etiqueta !== a.etiqueta || s.puestas !== a.puestas || s.paso !== a.paso || s.silencio !== a.silencio || s.limpio !== a.limpio)
    try { localStorage.setItem(LLAVE, JSON.stringify({ etapa: s.etapa, diseno: s.diseno, nombre: s.nombre, etiqueta: s.etiqueta, puestas: s.puestas, paso: s.paso, silencio: s.silencio, limpio: s.limpio, retoque: s.retoque })) } catch { /* sin almacenamiento */ }
})
export const olvida = () => { try { localStorage.removeItem(LLAVE) } catch { /* nada */ } }

/** Piezas que se pueden tomar ahora mismo. */
export function disponibles(s = estado()): PiezaId[] {
  if (s.etapa !== 'armar' || s.ocupado || s.paso > ULTIMO_PASO) return []
  const faltan = PIEZAS.filter(p => p.paso === s.paso && !s.puestas.includes(p.id))
  const min = Math.min(...faltan.map(p => p.orden ?? 0))
  return faltan.filter(p => (p.orden ?? 0) === min).map(p => p.id)
}
export const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches
