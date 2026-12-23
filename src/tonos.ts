import { DISENO_INICIAL, PANTALLAS, PLASTICOS, TORNILLOS, type Opcion, type Tono } from './config'
import type { PiezaId, Ranura } from './parts'

export type Diseno = typeof DISENO_INICIAL
/** Un color translúcido se guarda con un asterisco: 'rojo*'. */
export const base = (v: string) => v.replace('*', '')
export const esTranslucido = (v: string) => v.endsWith('*')
const busca = (l: Opcion[], v: string) => l.find(o => o.id === base(v)) ?? l[0]

export const PCB: Tono = ['#1a9a4a', '#0f7040', '#0a4a38', '#0a5a35']
export const PCB2: Tono = ['#4fb53c', '#2c863c', '#165539', '#1a6a38']
const ORO: Tono = ['#ffd45c', '#dc9a2c', '#8a5a22', '#a8701f']
const CHIP: Tono = ['#3a4152', '#272c3d', '#181b2a', '#5a6478']
const CONECTOR: Tono = ['#f7f3dc', '#c6c4a8', '#83866f', '#8d8a6c']
const LATA: Tono = ['#dbe5ea', '#97a7b8', '#596a80', '#60708a']
const PLOMO: Tono = ['#8f97a6', '#646c80', '#434a5e', '#4c5468']
export const LED: Tono = ['#ff4d74', '#c42561', '#7d1a52', '#a0234f']
export const LED_APAGADO: Tono = ['#7a2a48', '#5c1f40', '#401634', '#4a1a3a']
const OSCURO: Tono = ['#565f6b', '#3a414e', '#262b38', '#2c3340']
const FONDO: Tono = ['#343b48', '#272c38', '#1b1f2a', '#1f2430']
const CONTACTO: Tono = ['#2c2a36', '#211f2b', '#17151f', '#17151f']
const PILA: Tono = ['#2e8f96', '#1f6679', '#133b52', '#174a5e']
const PILA2: Tono = ['#ffc445', '#dc8a2a', '#7a3d1c', '#a8641f']

const RANURA_DE: Partial<Record<PiezaId, Ranura>> = {
  carcasaFrontal: 'frente', carcasaTrasera: 'atras', tapa: 'tapa', lente: 'lente', cruceta: 'cruceta', botonA: 'a', botonB: 'b', start: 'start', select: 'select',
  membCruceta: 'membranas', membAB: 'membranas', membSS: 'membranas', cartucho: 'cartucho', cartucho2: 'cartucho2', pantalla: 'pantalla',
}
export const ranuraDe = (id: PiezaId): Ranura | undefined => /^t[pt]\d/.test(id) ? 'tornillos' : RANURA_DE[id]
export const translucida = (id: PiezaId, d: Diseno) => { const r = ranuraDe(id); return !!r && esTranslucido(d[r]) }
const hundido = (t: Tono): Tono => [t[1], t[1], t[2], t[1]]

/** Colores de una pieza según el diseño elegido. El orden coincide con el `pal` de cada trozo. */
export function tonosDe(id: PiezaId, d: Diseno): Tono[] {
  if (/^t[pt]\d/.test(id)) { const t = busca(TORNILLOS, d.tornillos).tono; return [t, [t[3], t[3], t[3], t[3]]] }
  if (id.startsWith('bat')) return [PILA, PILA2, LATA]
  const r = ranuraDe(id), t = r && r !== 'pantalla' ? busca(PLASTICOS, d[r]).tono : PCB
  switch (id) {
    case 'carcasaFrontal': return [t, hundido(t), OSCURO]
    case 'carcasaTrasera': return [t, t, OSCURO, LATA, FONDO]
    case 'lente': return [t, hundido(t), LED]
    case 'pantalla': return [busca(PANTALLAS, d.pantalla).tono, LATA, ORO]
    case 'cruceta': return [t, hundido(t)]
    case 'membCruceta': case 'membAB': case 'membSS': return [t, CONTACTO]
    case 'placaFrontal': return [PCB, ORO, CHIP, CONECTOR, PILA]
    case 'placaPrincipal': return [PCB2, ORO, CHIP, CONECTOR, PILA, OSCURO]
    case 'parlante': return [LATA, PLOMO, OSCURO]
    case 'cable': return [ORO, CONECTOR]
    case 'cartucho': case 'cartucho2': return [t, hundido(t), ORO]
  }
  return [t]
}
export const tonoPantalla = (d: Diseno) => busca(PANTALLAS, d.pantalla).tono
export const tonoFrente = (d: Diseno) => busca(PLASTICOS, d.frente).tono
export const tonoCartucho = (d: Diseno, c: 'cartucho' | 'cartucho2') => busca(PLASTICOS, d[c]).tono
