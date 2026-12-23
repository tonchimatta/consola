import type { Evento } from './juegos/tipos'
import { estado, type JuegoId } from './store'

/* Chiptune original generado con Web Audio: ondas cuadradas, triangular y ruido. */
let ctx: AudioContext | null = null, salida: GainNode | null = null, ruidoBuf: AudioBuffer | null = null
export function despierta() {
  if (!ctx) {
    ctx = new AudioContext(); salida = ctx.createGain(); salida.gain.value = estado().silencio ? 0 : 0.5; salida.connect(ctx.destination)
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruidoBuf.getChannelData(0)
    let v = 0; for (let i = 0; i < d.length; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v }
  }
  if (ctx.state === 'suspended') void ctx.resume()
}
export function silencia(s: boolean) { if (ctx && salida) salida.gain.setTargetAtTime(s ? 0 : 0.5, ctx.currentTime, 0.01) }

const pulsos = new Map<number, PeriodicWave>()
function pulso(c: AudioContext, ciclo: number) {
  let w = pulsos.get(ciclo)
  if (!w) { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) { re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * ciclo) } w = c.createPeriodicWave(re, im); pulsos.set(ciclo, w) }
  return w
}
type N = { f: number; t?: number; d?: number; v?: number; ciclo?: number; baja?: number; tipo?: 'pulso' | 'triangle' }
function nota({ f, t = 0, d = 0.12, v = 0.2, ciclo = 0.25, baja, tipo = 'pulso' }: N) {
  if (!ctx || !salida) return
  const o = ctx.createOscillator(), g = ctx.createGain(), a = ctx.currentTime + t
  if (tipo === 'triangle') o.type = 'triangle'; else o.setPeriodicWave(pulso(ctx, ciclo))
  o.frequency.setValueAtTime(f, a); if (baja) o.frequency.exponentialRampToValueAtTime(baja, a + d)
  g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.004); g.gain.setValueAtTime(v, a + d * 0.55); g.gain.linearRampToValueAtTime(0, a + d)
  o.connect(g).connect(salida); o.start(a); o.stop(a + d + 0.02)
}
function ruido(d = 0.08, v = 0.2, vel = 1, t = 0) {
  if (!ctx || !salida || !ruidoBuf) return
  const s = ctx.createBufferSource(), g = ctx.createGain(), a = ctx.currentTime + t; s.buffer = ruidoBuf; s.playbackRate.value = vel
  g.gain.setValueAtTime(v, a); g.gain.linearRampToValueAtTime(0, a + d); s.connect(g).connect(salida); s.start(a, Math.random() * 0.5, d + 0.02)
}
const S: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const hz = (n: string) => 440 * 2 ** ((S[n[0]] + (n[1] === '#' ? 1 : 0) + (+n.at(-1)! - 4) * 12 - 9) / 12)

/** Melodía original: cada pieza que encaja toca la nota que sigue. */
const MELODIA = 'E5 G5 C6 B5 G5 A5 G5 E5 D5 F5 A5 G5 E5 F5 E5 C5 E5 G5 C6 D6 E6 D6 C6 A5 G5 A5 B5 C6 D6 B5 G5 C6'.split(' ')
const BAJO = 'C3 A2 D3 C3 C3 A2 G2 G2'.split(' ')

/* Música de los cartuchos, en corcheas; el punto es silencio y el guion alarga.
   Gatobra toca Korobéiniki, canción popular rusa de 1861, en un arreglo propio. Cablebra, una melodía original. */
const TEMAS: Record<JuegoId, { voz: string; bajo: string; bpm: number }> = {
  gatobra: {
    bpm: 144,
    voz: `E5 - B4 C5 D5 - C5 B4 A4 - A4 C5 E5 - D5 C5 B4 - - C5 D5 - E5 - C5 - A4 - A4 - . .
      D5 - - F5 A5 - G5 F5 E5 - - C5 E5 - D5 C5 B4 - B4 C5 D5 - E5 - C5 - A4 - A4 - . .
      E5 - - - C5 - - - D5 - - - B4 - - - C5 - - - A4 - - - G#4 - - - B4 - . .
      E5 - - - C5 - - - D5 - - - B4 - - - C5 - E5 - A5 - - - G#5 - - - - - . .`,
    bajo: `E2 . B2 . E3 . B2 . A2 . E3 . A3 . E3 . G#2 . E3 . B2 . E3 . A2 . E3 . A2 . C3 .
      D3 . A3 . F3 . A3 . C3 . G3 . E3 . G3 . B2 . E3 . G#2 . E3 . A2 . E3 . A2 . . .
      A2 . E3 . C3 . E3 . G#2 . E3 . B2 . E3 . A2 . E3 . C3 . E3 . E2 . B2 . G#2 . B2 .
      A2 . E3 . C3 . E3 . G#2 . E3 . B2 . E3 . A2 . C3 . E3 . A3 . E3 . B2 . G#2 . E2 .`,
  },
  cablebra: { bpm: 104, voz: 'E5 . . B4 . . G4 . A4 . B4 . D5 - . . E5 . . G5 . . D5 . B4 - . . . . . . C5 . . A4 . . E4 . F4 . A4 . C5 - . . B4 . . D5 . . F5 . E5 - . . . . . .', bajo: 'E2 . B2 . E3 . B2 . G2 . D3 . G3 . D3 . A2 . E3 . A3 . E3 . B2 . F3 . B2 . D3 .' },
}
let banda: ReturnType<typeof setInterval> | null = null
function toca(j: JuegoId) {
  const m = TEMAS[j], v = m.voz.split(/\s+/), b = m.bajo.split(/\s+/); let i = 0, sig = ctx!.currentTime + 0.05
  banda = setInterval(() => {
    if (!ctx) return; const p = 60 / m.bpm / 4 * 2
    if (sig < ctx.currentTime - 1) sig = ctx.currentTime + 0.05 // la pestaña estuvo dormida
    while (sig < ctx.currentTime + 0.25) {
      const k = v[i % v.length], c = b[i % b.length], t = sig - ctx.currentTime; let l = 1; while (v[(i + l) % v.length] === '-') l++
      if (k !== '.' && k !== '-') nota({ f: hz(k), t, d: p * l * 0.9, v: 0.055, ciclo: 0.25 }); if (c !== '.') nota({ f: hz(c), t, d: p * 0.8, v: 0.13, tipo: 'triangle' }); if (i % 4 === 2) ruido(0.02, 0.03, 2.4, t)
      i++; sig += p
    }
  }, 60)
}

export const suena = {
  musica: (j: JuegoId) => { suena.calla(); if (ctx) toca(j) },
  calla: () => { if (banda) clearInterval(banda); banda = null },
  juego: (e: Evento) => {
    if (e === 'mueve') nota({ f: 520, d: 0.03, v: 0.06, ciclo: 0.5 }); else if (e === 'gira') nota({ f: 700, d: 0.05, v: 0.08, baja: 880 })
    else if (e === 'fija') { ruido(0.04, 0.16, 0.8); nota({ f: 170, d: 0.05, v: 0.1, baja: 90 }) }
    else if (e === 'cuatro') ['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => nota({ f: hz(n), t: i * 0.07, d: 0.12, v: 0.15 }))
    else if (e === 'linea') ['E5', 'G5', 'B5', 'E6'].forEach((n, i) => nota({ f: hz(n), t: i * 0.05, d: 0.1, v: 0.14 })); else if (e === 'nivel') ['C5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => nota({ f: hz(n), t: 0.1 + i * 0.06, d: 0.12, v: 0.13 }))
    else if (e === 'come') { nota({ f: hz('C6'), d: 0.05, v: 0.13 }); nota({ f: hz('G6'), t: 0.05, d: 0.08, v: 0.13 }) }
    else if (e === 'fin') { ['E5', 'D5', 'C5', 'A4', 'E4'].forEach((n, i) => nota({ f: hz(n), t: i * 0.13, d: 0.16, v: 0.16 })); ruido(0.3, 0.2, 0.4) }
  },
  maulla: () => { nota({ f: 560, d: 0.13, v: 0.12, baja: 980, ciclo: 0.125 }); nota({ f: 980, t: 0.13, d: 0.24, v: 0.1, baja: 470, ciclo: 0.125 }) },
  choca: () => { ruido(0.05, 0.28, 0.55); nota({ f: 150, d: 0.1, v: 0.16, baja: 95 }) },
  falla: () => { nota({ f: 330, d: 0.18, v: 0.16, baja: 300 }); nota({ f: 247, t: 0.2, d: 0.42, v: 0.16, baja: 150 }) },
  sopla: () => { for (let i = 0; i < 5; i++) ruido(0.09, 0.12 - i * 0.015, 1.6 - i * 0.15, i * 0.06) },
  golpe: (i: number) => { ruido(0.07, 0.24, 0.5 + (i % 3) * 0.1); nota({ f: 150 + (i % 4) * 18, d: 0.07, v: 0.16, baja: 80 }) },
  rasga: () => { for (let i = 0; i < 7; i++) ruido(0.05, 0.26, 1 + i * 0.25, i * 0.035); nota({ f: 330, d: 0.3, v: 0.12, baja: 990 }) },
  /** Un tramo de cinta: el raspado sube con lo que va cortado. */
  corta: (k: number) => { ruido(0.05, 0.17, 1.5 + k * 1.1); nota({ f: 240 + k * 420, d: 0.03, v: 0.05, ciclo: 0.125 }) },
  abre: () => { ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => { nota({ f: hz(n), t: i * 0.07, d: 0.16, v: 0.17 }); nota({ f: hz(n) / 2, t: i * 0.07, d: 0.16, v: 0.1, ciclo: 0.5 }) }); ruido(0.5, 0.2, 0.7) },
  vuela: (i: number) => nota({ f: 300 + (i % 8) * 60, d: 0.08, v: 0.05, baja: 700 + (i % 8) * 60 }),
  toma: () => nota({ f: 520, d: 0.05, v: 0.12, baja: 780 }),
  vuelve: () => { nota({ f: 420, d: 0.09, v: 0.1, baja: 260 }); nota({ f: 300, t: 0.09, d: 0.1, v: 0.08, baja: 200 }) },
  iman: () => nota({ f: 1040, d: 0.03, v: 0.06, ciclo: 0.5 }),
  encaja: (i: number) => { const f = hz(MELODIA[i % MELODIA.length]); ruido(0.03, 0.3, 2.2); nota({ f, d: 0.2, v: 0.2, t: 0.02 }); nota({ f: f / 2, d: 0.2, v: 0.09, t: 0.02, ciclo: 0.5 }) },
  gira: (p: number) => { ruido(0.02, 0.1, 1.6 + p); nota({ f: 180 + p * 260, d: 0.03, v: 0.07, ciclo: 0.125 }) },
  menu: () => nota({ f: 660, d: 0.04, v: 0.09, ciclo: 0.5 }),
  elige: () => { nota({ f: 784, d: 0.06, v: 0.13 }); nota({ f: 1175, t: 0.06, d: 0.1, v: 0.13 }) },
  letra: (i: number) => { if (i % 2 === 0) nota({ f: 480 + ((i * 37) % 5) * 22, d: 0.022, v: 0.035, ciclo: 0.5 }) },
  voltea: () => { nota({ f: 220, d: 0.25, v: 0.1, baja: 520 }); ruido(0.12, 0.08, 0.6, 0.18) },
  cierra: () => { ruido(0.09, 0.4, 0.7); nota({ f: 130, d: 0.14, v: 0.25, baja: 65 }); nota({ f: hz('G5'), t: 0.08, d: 0.22, v: 0.16 }); nota({ f: hz('C6'), t: 0.18, d: 0.3, v: 0.16 }) },
  polvo: () => ruido(0.05, 0.08, 1.2 + Math.random()),
  desliza: () => { for (let i = 0; i < 5; i++) ruido(0.03, 0.14, 0.9 + i * 0.12, i * 0.05); ruido(0.05, 0.4, 0.8, 0.3); nota({ f: 160, t: 0.3, d: 0.08, v: 0.22, baja: 90 }) },
  graba: (i: number) => { ruido(0.04, 0.14, 2.4); nota({ f: 700 + i * 60, d: 0.05, v: 0.12, ciclo: 0.125 }) },
  boton: (i: number) => { const n = ['C5', 'E5', 'G5', 'B5', 'D5', 'F5', 'A5', 'C6'][i % 8]; ruido(0.02, 0.18, 2); nota({ f: hz(n), d: 0.14, v: 0.17 }) },
  salta: () => nota({ f: 260, d: 0.16, v: 0.12, baja: 620, ciclo: 0.5 }),
  /** El gato baja con el regalo: una caja de música que va cayendo con él. */
  trae: () => { 'E6 B5 G5 B5 D6 A5 F#5 A5 C6 G5 E5 G5 B5 G5 D5 G5 A5 E5 C5 E5 G5 - D5 - G5'.split(' ').forEach((n, i) => { if (n !== '-') nota({ f: hz(n), t: i * 0.15, d: 0.3, v: 0.11, ciclo: 0.125 }) }); ['E3', 'D3', 'C3', 'G2', 'A2', 'D3', 'G2'].forEach((n, i) => nota({ f: hz(n), t: i * 0.6, d: 0.55, v: 0.2, tipo: 'triangle' })) },
  /** Un latido. */
  late: () => { nota({ f: 96, d: 0.09, v: 0.3, baja: 58, tipo: 'triangle' }); nota({ f: 84, t: 0.15, d: 0.12, v: 0.24, baja: 48, tipo: 'triangle' }); nota({ f: hz('E6'), d: 0.16, v: 0.05, ciclo: 0.125 }) },
  despega: () => { for (let i = 0; i < 4; i++) ruido(0.03, 0.1, 1.6 + i * 0.4, i * 0.03); nota({ f: 420, d: 0.12, v: 0.1, baja: 900, ciclo: 0.5 }) },
  pega: (i: number) => { ruido(0.05, 0.36, 0.9); nota({ f: 190, d: 0.07, v: 0.2, baja: 100 }); const f = hz(['G5', 'A5', 'B5', 'D6', 'E6'][i % 5]); nota({ f, t: 0.05, d: 0.14, v: 0.16 }); nota({ f: f * 1.5, t: 0.13, d: 0.24, v: 0.12 }) },
  foto: () => { ruido(0.05, 0.3, 2.4); ruido(0.06, 0.24, 1.4, 0.09) },
  noche: (si: boolean) => nota({ f: si ? 520 : 200, d: 0.4, v: 0.07, baja: si ? 130 : 620, ciclo: 0.5 }),
  /** La melodía completa, con bajo y acompañamiento. */
  melodia: () => {
    const p = 0.165
    MELODIA.forEach((n, i) => { const ult = i === MELODIA.length - 1; nota({ f: hz(n), t: i * p, d: ult ? 0.9 : p * 0.92, v: 0.17 }); if (i % 2 === 0) nota({ f: hz(n) / 2 * 1.5, t: i * p + p / 2, d: p * 0.5, v: 0.045, ciclo: 0.125 }) })
    BAJO.forEach((n, i) => [0, 2].forEach(k => nota({ f: hz(n) * (k ? 1.5 : 1), t: (i * 4 + k) * p, d: p * 1.7, v: 0.26, tipo: 'triangle' })))
    for (let i = 0; i < 32; i += 2) ruido(0.025, i % 4 === 2 ? 0.1 : 0.045, i % 4 === 2 ? 1 : 2.6, i * p)
    nota({ f: hz('E6'), t: 31 * p, d: 0.9, v: 0.09 }); nota({ f: hz('C3'), t: 32 * p, d: 0.7, v: 0.26, tipo: 'triangle' })
    return 32 * p + 0.8
  },
}
export const vibra = (ms: number) => { try { navigator.vibrate?.(ms) } catch { /* sin vibración */ } }
