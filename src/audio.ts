import { estado } from './store'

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
const hz = (n: string) => 440 * 2 ** ((S[n[0]] + (+n[1] - 4) * 12 - 9) / 12)

/** Melodía original: cada pieza que encaja toca la nota que sigue. */
const MELODIA = 'E5 G5 C6 B5 G5 A5 G5 E5 D5 F5 A5 G5 E5 F5 E5 C5 E5 G5 C6 D6 E6 D6 C6 A5 G5 A5 B5 C6 D6 B5 G5 C6'.split(' ')
const BAJO = 'C3 A2 D3 C3 C3 A2 G2 G2'.split(' ')

export const suena = {
  golpe: (i: number) => { ruido(0.07, 0.24, 0.5 + (i % 3) * 0.1); nota({ f: 150 + (i % 4) * 18, d: 0.07, v: 0.16, baja: 80 }) },
  rasga: () => { for (let i = 0; i < 7; i++) ruido(0.05, 0.26, 1 + i * 0.25, i * 0.035); nota({ f: 330, d: 0.3, v: 0.12, baja: 990 }) },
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
