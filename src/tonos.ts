import { BOTONES, CARCASAS, DISENO_INICIAL, LENTES, PANTALLAS, TORNILLOS, type Opcion, type Tono } from './config'
import type { PiezaId } from './parts'

export type Diseno = typeof DISENO_INICIAL
const busca = (l: Opcion[], id: string) => l.find(o => o.id === id) ?? l[0]

export const PCB: Tono = ['#1a9a4a', '#0f7040', '#0a4a38', '#0a5a35']
export const PCB2: Tono = ['#4fb53c', '#2c863c', '#165539', '#1a6a38']
const ORO: Tono = ['#ffd45c', '#dc9a2c', '#8a5a22', '#a8701f']
const CHIP: Tono = ['#3a4152', '#272c3d', '#181b2a', '#5a6478']
const CONECTOR: Tono = ['#f7f3dc', '#c6c4a8', '#83866f', '#8d8a6c']
const LATA: Tono = ['#dbe5ea', '#97a7b8', '#596a80', '#60708a']
const PLOMO: Tono = ['#8f97a6', '#646c80', '#434a5e', '#4c5468']
const LED: Tono = ['#ff4d74', '#c42561', '#7d1a52', '#a0234f']
const OSCURO: Tono = ['#565f6b', '#3a414e', '#262b38', '#2c3340']
const CONTACTO: Tono = ['#2c2a36', '#211f2b', '#17151f', '#17151f']
const PILA: Tono = ['#2e8f96', '#1f6679', '#173f59', '#174a5e']
const PILA2: Tono = ['#ffc445', '#dc8a2a', '#8e4f24', '#a8641f']

export const carcasaDe = (d: Diseno, cual: 'frente' | 'atras' | 'tapa') => {
  const id = cual === 'frente' || d[cual] === 'igual' ? (cual === 'tapa' && d.tapa === 'igual' && d.atras !== 'igual' ? d.atras : d.frente) : d[cual]
  return busca(CARCASAS, id)
}
export const translucida = (d: Diseno, cual: 'frente' | 'atras' | 'tapa'): boolean =>
  cual === 'frente' ? d.frenteT : cual === 'atras' ? (d.atras === 'igual' ? d.frenteT : d.atrasT) : d.tapa === 'igual' ? translucida(d, 'atras') : !!carcasaDe(d, 'tapa').translucido

const hundido = (t: Tono): Tono => [t[1], t[1], t[2], t[1]]

/** Colores de una pieza según el diseño elegido. El orden coincide con el `pal` de cada trozo. */
export function tonosDe(id: PiezaId, d: Diseno): Tono[] {
  if (id.startsWith('tp') || id.startsWith('tt')) { const t = busca(TORNILLOS, d.tornillos).tono; return [t, [t[3], t[3], t[3], t[3]]] }
  if (id.startsWith('bat')) return [PILA, PILA2, LATA]
  const b = (k: string) => busca(BOTONES, k).tono
  switch (id) {
    case 'carcasaFrontal': { const t = carcasaDe(d, 'frente').tono; return [t, hundido(t), OSCURO] }
    case 'carcasaTrasera': { const t = carcasaDe(d, 'atras').tono; return [t, t, OSCURO, LATA] }
    case 'tapa': return [carcasaDe(d, 'tapa').tono]
    case 'lente': { const t = busca(LENTES, d.lente).tono; return [t, [t[1], t[1], t[2], t[1]], LED] }
    case 'pantalla': return [busca(PANTALLAS, d.pantalla).tono, LATA, ORO]
    case 'cruceta': { const t = b(d.cruceta); return [t, hundido(t)] }
    case 'botonA': return [b(d.a)]
    case 'botonB': return [b(d.b)]
    case 'start': case 'select': return [b(d.ss)]
    case 'membCruceta': case 'membAB': case 'membSS': return [b(d.membranas), CONTACTO]
    case 'placaFrontal': return [PCB, ORO, CHIP, CONECTOR, PILA]
    case 'placaPrincipal': return [PCB2, ORO, CHIP, CONECTOR, PILA, OSCURO]
    case 'parlante': return [LATA, PLOMO, OSCURO]
    case 'cable': return [ORO, CONECTOR]
    case 'cartucho': { const t = b(d.cartucho); return [t, hundido(t), ORO] }
  }
  return [PCB]
}
export const tonoPantalla = (d: Diseno) => busca(PANTALLAS, d.pantalla).tono
export const tonoCartucho = (d: Diseno) => busca(BOTONES, d.cartucho).tono
