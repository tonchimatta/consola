/* ------------------------------------------------------------------
   Las reglas físicas de la consola. Sin animaciones ni interfaz: dado
   un estado, dicen qué entra, qué tapa a qué, por qué no prende y cuál
   sería el próximo movimiento útil.
------------------------------------------------------------------- */
import { CARTUCHOS, PILAS, POLO, SUELTAS, TP, TT, type PiezaId } from './parts'

export type Armado = {
  puestas: PiezaId[]
  /** La carcasa frontal (o la consola cerrada) mira hacia arriba. */
  arriba: boolean
  cerrada: boolean
  /** Cuánto asoma cada tornillo puesto: 1 recién puesto, 0 a fondo. */
  sale: Partial<Record<PiezaId, number>>
  /** Media vuelta de cada pila: 0 o 1. */
  vuelta: Partial<Record<PiezaId, number>>
  /** Soplidos que lleva cada cartucho; con `limpios` ya lee. */
  limpios: PiezaId[]
}
export type Razon =
  | 'boca' | 'porFuera' | 'cerrada' | 'abierta' | 'cara' | 'tapado' | 'sinBase' | 'faltaPlaca' | 'ocupado' | 'apretado' | 'sujeta'
  | 'seCae' | 'cableado' | 'sinTornillos' | 'seCaenPilas' | 'cierraBoca' | 'asoma' | 'atornillada' | 'cartuchoPuesto'
export type No = { r: Razon; por?: PiezaId } | null
export type Accion =
  | { t: 'pon' | 'quita' | 'aprieta' | 'afloja' | 'gira' | 'limpia'; id: PiezaId }
  | { t: 'voltea' | 'cierra' | 'abre' | 'enciende' }

const TAPAN: Partial<Record<PiezaId, PiezaId[]>> = {
  cruceta: ['membCruceta', 'placaFrontal'], botonA: ['membAB', 'placaFrontal'], botonB: ['membAB', 'placaFrontal'],
  select: ['membSS', 'placaFrontal'], start: ['membSS', 'placaFrontal'],
  membCruceta: ['placaFrontal'], membAB: ['placaFrontal'], membSS: ['placaFrontal'], pantalla: ['placaFrontal'], parlante: ['placaFrontal'],
  bat1: ['tapa'], bat2: ['tapa'], bat3: ['tapa'], bat4: ['tapa'],
}
/** Lo que va dentro de la mitad frontal, en un orden que funciona. */
export const DENTRO: PiezaId[] = ['cruceta', 'botonB', 'botonA', 'select', 'start', 'membCruceta', 'membAB', 'membSS', 'pantalla', 'parlante', 'placaFrontal']
/** Lo que queda debajo de cada membrana o de la placa. */
export const DEBAJO: Partial<Record<PiezaId, PiezaId[]>> = { membCruceta: ['cruceta'], membAB: ['botonA', 'botonB'], membSS: ['select', 'start'], placaFrontal: DENTRO.slice(0, -1) }
const ATRAS = new Set<PiezaId>([...TT, ...PILAS, 'tapa', ...CARTUCHOS])

export const tiene = (a: Armado, id: PiezaId) => a.puestas.includes(id)
const sale = (a: Armado, id: PiezaId) => a.sale[id] ?? 1
const firme = (a: Armado, l: PiezaId[]) => l.some(id => tiene(a, id) && sale(a, id) < 0.05)
export const cartuchoPuesto = (a: Armado) => CARTUCHOS.find(c => tiene(a, c))

/** Llega la mano hasta ese lugar, tal como está la consola ahora. */
function alcanza(a: Armado, id: PiezaId): No {
  if (id === 'lente') return a.arriba ? null : { r: 'porFuera' }
  if (ATRAS.has(id)) return !a.cerrada ? { r: 'abierta' } : a.arriba ? { r: 'cara' } : null
  if (a.cerrada) return { r: 'cerrada' }
  if (id !== 'placaPrincipal' && a.arriba) return { r: 'boca' }
  const por = TAPAN[id]?.find(k => tiene(a, k)); return por ? { r: 'tapado', por } : null
}
export function porQueNoEntra(a: Armado, id: PiezaId): No {
  const n = alcanza(a, id); if (n) return n
  if (TP.includes(id) && !tiene(a, 'placaFrontal')) return { r: 'sinBase' }
  if (id === 'cable' && !(tiene(a, 'placaFrontal') && tiene(a, 'placaPrincipal'))) return { r: 'faltaPlaca', por: tiene(a, 'placaFrontal') ? 'placaPrincipal' : 'placaFrontal' }
  if (PILAS.includes(id) && tiene(a, 'tapa')) return { r: 'tapado', por: 'tapa' }
  if (CARTUCHOS.includes(id)) { const c = cartuchoPuesto(a); if (c && c !== id) return { r: 'ocupado', por: c } }
  return null
}
export function porQueNoSale(a: Armado, id: PiezaId): No {
  const n = alcanza(a, id); if (n) return n
  if ((TP.includes(id) || TT.includes(id)) && sale(a, id) < 0.98) return { r: 'apretado', por: id }
  if (id === 'placaFrontal') { const por = [...TP, 'cable' as PiezaId].find(k => tiene(a, k)); if (por) return { r: 'sujeta', por } }
  if (id === 'placaPrincipal' && tiene(a, 'cable')) return { r: 'sujeta', por: 'cable' }
  if (PILAS.includes(id) && tiene(a, 'tapa')) return { r: 'tapado', por: 'tapa' }
  return null
}
export function porQueNoVoltea(a: Armado): No {
  if (a.cerrada) {
    if (!firme(a, TT)) return { r: 'sinTornillos' }
    if (!a.arriba && !tiene(a, 'tapa') && PILAS.some(p => tiene(a, p))) return { r: 'seCaenPilas' }
    return null
  }
  if (a.arriba) return null
  if (tiene(a, 'cable')) return { r: 'cableado' }
  if (DENTRO.some(id => tiene(a, id)) && !(tiene(a, 'placaFrontal') && firme(a, TP))) return { r: 'seCae' }
  return null
}
export function porQueNoCierra(a: Armado): No {
  if (a.arriba) return { r: 'cierraBoca' }
  const t = TP.find(id => tiene(a, id) && sale(a, id) > 0.4); return t ? { r: 'asoma', por: t } : null
}
export function porQueNoAbre(a: Armado): No {
  const t = TT.find(id => tiene(a, id)); if (t) return { r: 'atornillada', por: t }
  const c = cartuchoPuesto(a); return c ? { r: 'cartuchoPuesto', por: c } : null
}

export type Falla = 'sinPilas' | 'pilas' | 'placa' | 'cable' | 'pantalla' | 'sinCartucho' | 'polvo' | 'boton' | 'membrana' | 'parlante' | 'lente' | 'tornillosDentro' | 'tornillos' | 'tapa'
export const alReves = (a: Armado, id: PiezaId) => tiene(a, id) && (a.vuelta[id] ?? 0) !== POLO[id]
/** Lo que está mal, de lo más grave a lo menos. Vacío: lista para encender. */
export function fallas(a: Armado): Falla[] {
  const f: Falla[] = [], falta = (l: PiezaId[]) => l.some(id => !tiene(a, id)), c = cartuchoPuesto(a)
  if (falta(PILAS)) f.push('sinPilas'); else if (PILAS.some(p => alReves(a, p))) f.push('pilas')
  if (falta(['placaPrincipal', 'placaFrontal'])) f.push('placa'); else if (falta(['cable'])) f.push('cable')
  if (falta(['pantalla'])) f.push('pantalla')
  if (!c) f.push('sinCartucho'); else if (!a.limpios.includes(c)) f.push('polvo')
  if (falta(['cruceta', 'botonA', 'botonB', 'select', 'start'])) f.push('boton')
  if (falta(['membCruceta', 'membAB', 'membSS'])) f.push('membrana')
  if (falta(['parlante'])) f.push('parlante')
  if (falta(['lente'])) f.push('lente')
  if (TP.some(id => !tiene(a, id) || sale(a, id) > 0.05)) f.push('tornillosDentro')
  if (TT.some(id => !tiene(a, id) || sale(a, id) > 0.05)) f.push('tornillos')
  if (falta(['tapa'])) f.push('tapa')
  return f
}
/** Con estas fallas la pantalla ni siquiera se ilumina. */
export const SIN_LUZ: Falla[] = ['sinPilas', 'pilas', 'placa', 'cable', 'pantalla']

/* ---- El próximo movimiento útil: alimenta las pistas y la ayuda del gato ---- */
function abrir(a: Armado): Accion {
  if (a.arriba) return { t: 'voltea' }
  const c = cartuchoPuesto(a); if (c) return { t: 'quita', id: c }
  const t = TT.find(id => tiene(a, id)); if (t) return sale(a, t) < 0.98 ? { t: 'afloja', id: t } : { t: 'quita', id: t }
  return { t: 'abre' }
}
function resuelve(a: Armado, n: NonNullable<No>): Accion {
  switch (n.r) {
    case 'boca': case 'cara': return { t: 'voltea' }
    case 'porFuera': return porQueNoVoltea(a) ? a.cerrada ? alCerrarla(a) : { t: 'voltea' } : { t: 'voltea' }
    case 'cerrada': return abrir(a)
    case 'abierta': return { t: 'cierra' }
    case 'apretado': return { t: 'afloja', id: n.por! }
    case 'sinBase': return poner(a, 'placaFrontal')
    case 'faltaPlaca': return poner(a, n.por!)
    default: return quitar(a, n.por!)
  }
}
const quitar = (a: Armado, id: PiezaId): Accion => { const n = porQueNoSale(a, id); return n ? resuelve(a, n) : { t: 'quita', id } }
const poner = (a: Armado, id: PiezaId): Accion => { const n = porQueNoEntra(a, id); return n ? resuelve(a, n) : CARTUCHOS.includes(id) && !a.limpios.includes(id) ? { t: 'limpia', id } : { t: 'pon', id } }
/** Lo que falta por la parte de atrás, con la consola cerrada. */
function alCerrarla(a: Armado): Accion {
  const t = TT.find(id => !tiene(a, id) || sale(a, id) > 0.05); if (t) return tiene(a, t) ? { t: 'aprieta', id: t } : poner(a, t)
  const p = PILAS.find(id => !tiene(a, id)); if (p) return poner(a, p)
  const v = PILAS.find(id => alReves(a, id)); if (v) return tiene(a, 'tapa') ? { t: 'quita', id: 'tapa' } : { t: 'gira', id: v }
  if (!tiene(a, 'tapa')) return poner(a, 'tapa')
  const c = cartuchoPuesto(a); if (!c) return poner(a, CARTUCHOS.find(k => a.limpios.includes(k)) ?? 'cartucho')
  if (!a.limpios.includes(c)) return { t: 'quita', id: c }
  return { t: 'enciende' }
}
export function siguiente(a: Armado): Accion {
  const falta = (id: PiezaId) => !tiene(a, id)
  if (!a.cerrada) {
    if (a.arriba) return falta('lente') ? { t: 'pon', id: 'lente' } : { t: 'voltea' }
    for (const id of DENTRO) if (falta(id)) return poner(a, id)
    for (const id of TP) { if (falta(id)) return { t: 'pon', id }; if (sale(a, id) > 0.05) return { t: 'aprieta', id } }
    if (falta('placaPrincipal')) return poner(a, 'placaPrincipal')
    if (falta('cable')) return poner(a, 'cable')
    return { t: 'cierra' }
  }
  const malDentro = [...DENTRO, ...TP, 'placaPrincipal' as PiezaId, 'cable' as PiezaId].some(falta) || TP.some(id => sale(a, id) > 0.05)
  if (malDentro) return abrir(a)
  if (a.arriba) { if (falta('lente')) return { t: 'pon', id: 'lente' }; return fallas(a).length ? { t: 'voltea' } : { t: 'enciende' } }
  const s = alCerrarla(a); return s.t === 'enciende' && falta('lente') ? { t: 'voltea' } : s
}
export const avance = (a: Armado) => { const c = a.puestas.filter(id => !CARTUCHOS.includes(id)).length + (cartuchoPuesto(a) ? 1 : 0); return c / (SUELTAS.length - 1) }
