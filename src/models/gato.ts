import * as THREE from 'three'
import type { Tono } from '../config'
import { CAPA, G, pixelMaterial, type PixelMat } from '../engine/pixelMaterial'

/* Tuerca: gato atigrado con lentes, casco, chaleco y una hoja de paraguas.
   Mira hacia +z y pisa y = 0. Todo se genera por código; las manchas no son textura:
   se pintan en el shader, así caen en pixeles enteros. */

// ───────── colores: [luz, medio, sombra, línea interna]
const CREMA: Tono = ['#fbe6b4', '#ecc98c', '#c99a62', '#a8733f']
const CAFE: Tono = ['#d99550', '#b87038', '#8a4d2a', '#6b3a22']
const RAYA: Tono = ['#7a4a2c', '#613722', '#47271a', '#3a1f17']
const BLANCO: Tono = ['#fff8ea', '#f8e2cd', '#e2bda4', '#b98a78']
const ROSA: Tono = ['#f6b3a4', '#e58f86', '#b8686a', '#9c5258']
const TINTA: Tono = ['#3b2019', '#3b2019', '#3b2019', '#3b2019']
const LENTE: Tono = ['#7d4430', '#5f3025', '#46221c', '#3b1c18']
const HAZ: Tono = ['#b9d92a', '#8fb51c', '#5f8f22', '#3f6f22']
const ENVES: Tono = ['#86b53c', '#549037', '#3b7032', '#2a5428']
const NERVIO: Tono = ['#e2f07a', '#b9d92a', '#8fb51c', '#5f8f22']
const TALLO: Tono = ['#c3d65a', '#8fa83a', '#5d7a2c', '#43592a']
const CORTE: Tono = ['#4a4a28', '#4a4a28', '#363620', '#2c2c1c']
const CASCO: Tono = ['#ffffff', '#cfdfe2', '#8aa3b0', '#7b93a3'], CHALECO: Tono = ['#f2ff5e', '#d0ee3a', '#93bd2c', '#7da327'], REFLEJO: Tono = ['#dde6ea', '#b4c2ca', '#8795a1', '#7c8995'], COSTURA: Tono = ['#6d9426', '#6d9426', '#55751f', '#55751f']

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const { lerp, smoothstep: suave } = THREE.MathUtils

// ───────── superficies: una grilla de (nu + 1) x (nv + 1) puntos con normales suaves
type Punto = (u: number, v: number, o: THREE.Vector3) => void
type Pinta = (u: number, v: number, p: THREE.Vector3) => [number, number, number]
const _a = V(), _b = V(), _n = V()
class Superficie {
  g = new THREE.BufferGeometry(); P: Float32Array; private N: Float32Array; private listo = false
  constructor(readonly nu: number, readonly nv: number, private pinta: Pinta, sub = 0, private centro?: (u: number, v: number) => THREE.Vector3) {
    const n = (nu + 1) * (nv + 1), at = (k: string, a: Float32Array, t: number) => this.g.setAttribute(k, new THREE.BufferAttribute(a, t))
    this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3)
    at('position', this.P, 3); at('normal', this.N, 3); at('aPinta', new Float32Array(n * 3), 3); at('aPal', new Float32Array(n), 1); at('aSub', new Float32Array(n).fill(sub), 1)
  }
  traza(f: Punto) { const { nu, nv, P } = this, o = V(); for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) { f(i / nu, j / nv, o); o.toArray(P, k) } return this.cierra() }
  /** Con los puntos ya puestos en P: normales por diferencias. La primera vez arma además los triángulos y la pintura. */
  cierra() {
    const { nu, nv, P, N, g } = this, w = nu + 1, L = w * nv * 3, junta = Math.hypot(P[0] - P[nu * 3], P[1] - P[nu * 3 + 1], P[2] - P[nu * 3 + 2]) < 1e-4
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const fila = Math.min(nv - 1, Math.max(1, j)) * w * 3 * (nv > 1 ? 1 : 0) // las puntas usan la fila vecina: en el polo no hay ancho
      const i0 = i > 0 ? i - 1 : junta ? nu - 1 : 0, i1 = i < nu ? i + 1 : junta ? 1 : nu, k = (j * w + i) * 3, a = fila + i0 * 3, b = fila + i1 * 3, c = Math.min(L + i * 3, k + w * 3), d = Math.max(i * 3, k - w * 3)
      _a.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]); _b.set(P[c] - P[d], P[c + 1] - P[d + 1], P[c + 2] - P[d + 2])
      _n.crossVectors(_a, _b); const l = _n.length() || 1; N[k] = _n.x / l; N[k + 1] = _n.y / l; N[k + 2] = _n.z / l
    }
    if (!this.listo) {
      this.listo = true; const at = g.attributes.aPinta.array, idx: number[] = [], o = V()
      let afuera = 0; if (this.centro) for (let j = 1; j < nv; j++) for (let i = 0; i < nu; i++) { const k = (j * w + i) * 3; o.fromArray(P, k).sub(this.centro(i / nu, j / nv)); afuera += o.x * N[k] + o.y * N[k + 1] + o.z * N[k + 2] }
      this.signo = afuera < 0 ? -1 : 1
      for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) (at as Float32Array).set(this.pinta(i / nu, j / nv, o.fromArray(P, k * 3)), k * 3)
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * w + i; idx.push(...(this.signo > 0 ? [k, k + 1, k + w, k + 1, k + w + 1, k + w] : [k, k + w, k + 1, k + 1, k + w, k + w + 1])) }
      g.setIndex(idx)
    }
    if (this.signo < 0) for (let k = 0; k < N.length; k++) N[k] = -N[k]
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return this
  }
  private signo = 1
}
/** Tubo curvo que se puede volver a doblar en cada cuadro. pinta = (ángulo desde `frente`, avance 0 a 1). */
const _T = V(), _S = V(), _F = V(), _C = V()
class Tubo {
  s: Superficie; private a = V(); private b = V(); private c = V(); private radios: [number, number][]; private seno: [number, number][]
  constructor(radio: (t: number) => [number, number], private frente = V(0, 0, 1), nu = 18, nv = 22, sub = 0) {
    this.s = new Superficie(nu, nv, (u, v) => [(u - 0.5) * Math.PI * 2, v, 0], sub, (_u, v) => this.eje(v, V()))
    this.radios = Array.from({ length: nv + 1 }, (_, j) => radio(j / nv)); this.seno = Array.from({ length: nu + 1 }, (_, i) => { const h = (i / nu - 0.5) * Math.PI * 2; return [Math.sin(h), Math.cos(h)] })
  }
  private eje(t: number, o: THREE.Vector3) { const k = 1 - t; return o.set(0, 0, 0).addScaledVector(this.a, k * k).addScaledVector(this.b, 2 * k * t).addScaledVector(this.c, t * t) }
  curva(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
    this.a.copy(a); this.b.copy(b); this.c.copy(c); const { nu, nv, P } = this.s; let k = 0
    for (let j = 0; j <= nv; j++) {
      const t = j / nv, [rx, rz] = this.radios[j]; this.eje(t, _C); _T.subVectors(b, a).multiplyScalar(1 - t).addScaledVector(_S.subVectors(c, b), t).normalize(); _S.crossVectors(_T, this.frente).normalize(); _F.crossVectors(_S, _T)
      for (let i = 0; i <= nu; i++, k += 3) { const [n, m] = this.seno[i], x = n * rx, z = m * rz; P[k] = _C.x + _S.x * x + _F.x * z; P[k + 1] = _C.y + _S.y * x + _F.y * z; P[k + 2] = _C.z + _S.z * x + _F.z * z }
    }
    this.s.cierra(); return this
  }
}
/** Redondea las puntas de un tubo. */
const punta = (t: number, a = 0.12, b = 0.12) => Math.sqrt(Math.max(0, 1 - (t < a ? 1 - t / a : t > 1 - b ? (t - 1 + b) / b : 0) ** 2))
const bola = (rx: number, ry: number, rz: number, sub = 0, n = 20) => new Superficie(n, Math.ceil(n * 0.7), (_u, _v, p) => [p.x / rx, p.y / ry, p.z / rz], sub, () => V())
  .traza((u, v, o) => { const a = u * Math.PI * 2, b = v * Math.PI; o.set(Math.sin(b) * Math.sin(a) * rx, -Math.cos(b) * ry, Math.sin(b) * Math.cos(a) * rz) }).g

// ───────── material: el del juego, con un patrón de pelaje
const AYUDA = /* glsl */ `
float seg(vec2 p, vec2 a, vec2 b){ vec2 k = b - a; return length(p - a - k * clamp(dot(p - a, k) / dot(k, k), 0., 1.)); }
uniform float uOjos, uHabla;
`
const TONOS: Tono[] = [CREMA, CAFE, RAYA, BLANCO, ROSA, TINTA, LENTE, ['#ffffff', '#ffffff', '#ffffff', '#ffffff']]
const NADA = { uOjos: { value: 0 }, uHabla: { value: 0 } }, LUZ = 'dot(N, normalize(vec3(.56, 1., .34)))'
function piel(patron: string, parte: number, tonos = TONOS, lado: THREE.Side = THREE.FrontSide, grupo: number = G.regalo, u: Record<string, { value: unknown }> = NADA): PixelMat {
  const m = pixelMaterial({ tonos, parte, grupo, lado })
  m.vertexShader = m.vertexShader.replace('in float aPal;', 'in vec3 aPinta; out vec3 vPinta; in float aPal;').replace('vP = position;', 'vP = position; vPinta = aPinta;')
  m.fragmentShader = m.fragmentShader.replace('void main(){', AYUDA + 'in vec3 vPinta;\nvoid main(){').replace('if(l > 0.12){', 'if(false){').replace('dot(N, uL)', LUZ)
    .replace('int pi = int(vPal + 0.5) * 4;', `int pal = int(vPal + .5); float by = bayer(ivec2(gl_FragCoord.xy)); vec3 q = vPinta; float px = max(length(dFdx(q.xy)), length(dFdy(q.xy))) * .5;
  { ${patron} } int pi = pal * 4;`)
  Object.assign(m.uniforms, u); return m
}
const P_CABEZA = /* glsl */ `
  float a = atan(abs(q.x), q.z), s = sign(q.x), y = q.y;
  float lim = 1.12 + .34 * y + .05 * sin(y * 11.) - .5 * smoothstep(.45, .95, y);
  bool cafe = (a - lim) * 5. + .5 > by; if(cafe) pal = 1;
  // rayas de las mejillas: parten finas en la cara y se ensanchan hacia la nuca
  float g = smoothstep(lim - .1, lim + .55, a);
  if(a > lim - .1 && a < 2.55){ if(abs(y + .12 + .05 * a) < .085 * g || abs(y + .52 - .04 * a) < .1 * g || abs(y - .3 + .03 * a) < .06 * g) pal = 2; }
  // rayas largas de la coronilla
  if(y > .1 && q.z < .22 - .1 * abs(q.x)){ float w = .075 * smoothstep(.22, -.15, q.z); if(abs(q.x) < w || abs(abs(q.x) - .33) < w * .85) pal = 2; }
  if(q.z > 0.){
    float ax = abs(q.x);
    // hocico y lista blanca
    float b = 1. - length(vec2(ax, y + .44) / vec2(.52, .44)); float c = (.05 + .3 * smoothstep(.3, -.25, y)) - ax;
    if(max(b * 6., y < .3 && y > -.7 ? c * 14. : -1.) + .5 > by) pal = 3;
    vec2 p = vec2(ax, y);
    float gr = max(.03, px);
    if(uOjos < .5){ if(seg(p, vec2(.39, .13), vec2(.63, .055)) < gr * 1.1) pal = 5; }
    else { if(length((p - vec2(.5, .09)) / vec2(.115, .175)) < 1.) { pal = 5; if(length(vec2(q.x, y) - vec2(.5 * s - .035, .165)) < max(.045, px)) pal = 7; } }
    if(y > -.24 && y < -.08 && ax < .14 * smoothstep(-.27, -.12, y) + .012) { pal = 4; q.z = 9.; }
    if(uHabla > .5 && length((p - vec2(0., -.4)) / vec2(.13, .1)) < 1.) pal = p.y < -.4 ? 4 : 5;
    if(seg(p, vec2(0., -.24), vec2(0., -.31)) < gr * .8 || seg(p, vec2(0., -.31), vec2(.11, -.39)) < gr * .9) pal = 5;
  }
  // bigotes
  vec2 k = vec2(a, y); if(seg(k, vec2(1.0, -.27), vec2(1.24, -.24)) < max(.022, px) || seg(k, vec2(.97, -.38), vec2(1.2, -.4)) < max(.022, px)) pal = 5;`
const P_OREJA = /* glsl */ `
  if(q.z < -.08) pal = 1; else if(q.z > .02 && q.y < .76 && abs(q.x) < .7 * pow(max(0., 1. - q.y * 1.12), .8)) pal = 4;`
/* Chaleco: cáscara abierta en V, con dos tirantes y una cinta reflectante. */
const P_CHALECO = /* glsl */ `
  float a = abs(q.x), y = q.y, v = .16 + .72 * smoothstep(.5, .98, y); if(y < .26 || y > .955 || a < v) discard;
  pal = 0; if(abs(y - .43) < .05 || (y > .43 && (abs(a - v - .36) < .13 || abs(a - 2.3) < .16))) pal = 1; if(a < v + .1 || y < .285) pal = 2;`
const P_CUERPO = /* glsl */ `
  float a = abs(q.x), y = q.y; float w = .05 * sin(y * 31.) + .04 * sin(y * 13. + 1.);
  if((a - 1.12 - w) * 5. + .5 > by) pal = 1;
  if((.82 + w - a) * 5. + .5 > by) pal = 3;
  if(a > 1.2){ float g = smoothstep(1.2, 2.2, a); for(int i = 0; i < 4; i++) if(abs(y - .22 - .17 * float(i) + .03 * a) < .036 * g) pal = 2; if(a > 2.95 && y > .1) pal = 2; }`
const P_BRAZO = /* glsl */ `
  float y = q.y + .012 * sin(q.x * 3.); pal = 1; if(y > .7) pal = 0; if(abs(q.x) < .7 && y > .36) pal = 0;
  if(abs(y - .62) < .055 || abs(y - .42) < .05 || abs(y - .22) < .045) pal = 2;`
const P_PIERNA = /* glsl */ `
  float y = q.y + .012 * sin(q.x * 3.); pal = abs(q.x) > 1.7 ? 0 : 1; if(y > .86) pal = 0;
  if(abs(y - .78) < .06 || abs(y - .56) < .055 || abs(y - .34) < .05) pal = 2;`
const P_COLA = /* glsl */ `
  pal = 1; float y = q.y; if(y > .86) pal = 0; if(abs(y - .8) < .065 || abs(y - .59) < .055 || abs(y - .39) < .05 || abs(y - .2) < .045) pal = 2;`
const P_PIE = /* glsl */ `
  pal = q.z < -.15 ? 0 : 3;
  if(q.y < -.25){ vec2 p = q.xz; if(length((p - vec2(0., -.12)) / vec2(.5, .36)) < 1.) pal = 4;
    p.x = abs(p.x); if(length((p - vec2(.52, .42)) / vec2(.2, .2)) < 1. || length((p - vec2(0., .6)) / vec2(.22, .2)) < 1.) pal = 4; }`
const P_HOJA = /* glsl */ `
  float r = length(q.xy), f = atan(q.x, q.y); bool haz = !gl_FrontFacing; pal = haz ? 0 : 1;
  float gr = max(.035, px * 1.1); bool nervio = q.y > 0. && abs(q.x) < gr;
  for(int i = 1; i < 5; i++){ float k = float(i) * .56; float d = abs(f) - k - .05 * r; if(abs(d) < 1. && abs(sin(d)) * r < gr * .8 && q.z < .86) nervio = true; }
  if(nervio) pal = haz ? 2 : 3;`

// ───────── poses
type P3 = [number, number, number]
type Lado = { mano: number; pie: P3; rodilla: P3; giroPie: P3 }
export type Pose = {
  cuerpo: { y: number; rot: P3; cadera: P3; vientre: P3; cuello: P3 }
  cabeza: P3; agarre: P3; tallo: P3; hoja: { arriba: P3; punta: P3 }; largo: number; pliegue: number
  der: Lado; izq: Lado; cola: [P3, P3]; cola2: P3
}
/** Colgando de la hoja, con las patas al frente. */
export const VUELA: Pose = {
  cuerpo: { y: 0, rot: [-0.1, 0, 0.1], cadera: [0, -0.28, -0.02], vientre: [0, 0.55, 0.05], cuello: [0, 1.5, 0] },
  cabeza: [0.08, 0.02, -0.26], agarre: [-0.3, 0.84, 0.72], tallo: [-0.84, 0.87, -0.3], hoja: { arriba: [-0.34, 1, -0.74], punta: [0.82, 0.55, -0.22] }, largo: 3.62, pliegue: 0.2,
  der: { mano: 0.18, pie: [-0.36, -0.72, 1.0], rodilla: [-0.52, 0.12, 0.95], giroPie: [-1.0, -0.1, 0] },
  izq: { mano: -0.16, pie: [0.5, -0.5, 1.2], rodilla: [0.5, 0.22, 0.95], giroPie: [-1.15, 0.15, 0] },
  cola: [[0, -0.12, -0.35], [-0.15, -0.95, -0.75]], cola2: [-0.4, -0.45, -1.9],
}
/** De pie, con la hoja al hombro: queda detrás de la cabeza y no le tapa la cara. */
export const TALLER: Pose = {
  cuerpo: { y: 0.72, rot: [0, 0, 0], cadera: [0, -0.42, -0.05], vientre: [0, 0.42, 0.06], cuello: [0, 1.45, 0] },
  cabeza: [0, 0, 0], agarre: [-0.52, 0.72, 0.62], tallo: [-0.42, 0.8, -0.5], hoja: { arriba: [-0.1, 0.5, -1], punta: [0.95, 0.42, 0.1] }, largo: 2.75, pliegue: 0.14,
  der: { mano: 0.05, pie: [-0.33, -0.6, 0.1], rodilla: [-0.36, -0.25, 0.12], giroPie: [0, -0.15, 0] },
  izq: { mano: 0, pie: [0.33, -0.6, 0.1], rodilla: [0.36, -0.25, 0.12], giroPie: [0, 0.15, 0] },
  cola: [[0, -0.12, -0.45], [1.0, -1.0, -1.0]], cola2: [1.5, 0.3, -0.7],
}
const ABRE = 0.38
const mez = (a: P3, b: P3, k: number) => V(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k))

export function hazGato() {
  const raiz = new THREE.Group(), torso = new THREE.Group(), cabeza = new THREE.Group(), paraguas = new THREE.Group(), gesto = { uOjos: { value: 1 }, uHabla: { value: 0 } }
  raiz.add(torso); torso.add(cabeza)
  const malla = (g: THREE.BufferGeometry, m: PixelMat, padre: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.enable(CAPA.sombra); padre.add(o); return o }

  // cabeza: esfera achatada, con cachetes y hocico apenas salido
  malla(new Superficie(40, 28, (_u, _v, p) => [p.x, p.y, p.z], 0, () => V()).traza((u, v, o) => {
    const a = u * Math.PI * 2, b = v * Math.PI, x = Math.sin(b) * Math.sin(a), y = -Math.cos(b), z = Math.sin(b) * Math.cos(a)
    const n = 2.35, k = 1 / (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (1 / n)
    let X = x * k * 1.14, Z = z * k * 0.98; const Y = y * k * 0.93; X *= 1 - 0.13 * Y - 0.05 * Y * Y; if (Z > 0) Z += 0.09 * Math.exp(-((X / 0.34) ** 2) - ((Y + 0.28) / 0.24) ** 2)
    o.set(X, Y, Z)
  }).g, piel(P_CABEZA, 146, TONOS, THREE.FrontSide, G.regalo, gesto), cabeza)

  const mOreja = piel(P_OREJA, 146), orejas = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * 0.72, 0.54, -0.02); p.rotation.set(-0.06, s * 0.16, -s * ABRE)
    malla(new Superficie(18, 10, (_u, v, q) => [q.x / 0.45, v, q.z], 0, (_u, v) => V(0, v * 0.6, 0)).traza((u, v, q) => {
      const r = Math.max(0, 1 - v ** 1.5) ** 0.8, a = u * Math.PI * 2, z = Math.cos(a); q.set(Math.sin(a) * 0.45 * r + s * 0.05 * v, v * 0.7, (z > 0 ? z * 0.13 : z * 0.24) * r - 0.08 * v)
    }).g, mOreja, p); cabeza.add(p); return p
  })

  { // lentes
    const m = piel('pal = 6;', 150), aro = new Superficie(30, 7, () => [0, 0, 0], 0, u => V(Math.sin(u * Math.PI * 2) * 0.42, Math.cos(u * Math.PI * 2) * 0.42, 0))
      .traza((u, v, o) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, r = 0.42 + Math.cos(b) * 0.05; o.set(Math.sin(a) * r, Math.cos(a) * r, Math.sin(b) * 0.05) }).g
    for (const s of [-1, 1]) {
      const l = malla(aro, m, cabeza); l.position.set(s * 0.54, 0.13, 1.0); l.rotation.y = s * 0.3
      malla(new Tubo(() => [0.04, 0.04], V(0, 1, 0), 6, 6).curva(V(s * 0.9, 0.34, 0.88), V(s * 1.15, 0.36, 0.7), V(s * 1.1, 0.38, -0.05)).s.g, m, cabeza)
    }
    malla(new Tubo(() => [0.045, 0.045], V(0, 0, 1), 6, 6).curva(V(-0.15, 0.18, 1.1), V(0, 0.27, 1.15), V(0.15, 0.18, 1.1)).s.g, m, cabeza)
  }
  { // casco entre las orejas, echado hacia atrás: cúpula con tres nervios y visera
    const c = new THREE.Group(), m = piel('pal = 0; if(q.z > .5) pal = 1;', 151, [CASCO, [CASCO[1], CASCO[2], CASCO[2], CASCO[3]]]); c.position.set(0, 0.72, -0.06); c.rotation.x = -0.24; cabeza.add(c)
    malla(new Superficie(28, 10, () => [0, 0, 0], 0, () => V()).traza((u, v, o) => { const a = u * Math.PI * 2, b = v * Math.PI / 2, n = Math.exp(-(((Math.abs(Math.sin(a) * Math.cos(b)) - 0.0) / 0.13) ** 2)) * 0.05; o.set(Math.sin(a) * Math.cos(b) * 0.66, Math.sin(b) * 0.56 + n * Math.sin(b), Math.cos(a) * Math.cos(b) * 0.74) }).g, m, c)
    for (const s of [-1, 1]) malla(new Tubo(() => [0.045, 0.05], V(1, 0, 0), 6, 10, 2).curva(V(s * 0.3, 0.04, 0.68), V(s * 0.3, 1.02, 0), V(s * 0.3, 0.04, -0.68)).s.g, m, c)
    malla(new Superficie(28, 6, () => [0, 0, 0], 1, () => V()).traza((u, v, o) => { const a = u * Math.PI * 2, b = v * Math.PI, z = Math.cos(a); o.set(Math.sin(a) * Math.sin(b) * 0.78, -Math.cos(b) * 0.05, z * Math.sin(b) * (z > 0 ? 1.02 : 0.84)) }).g, m, c)
  }

  const ancho = (t: number) => t < 0.38 ? lerp(0.6, 0.67, suave(t, 0, 0.36)) : lerp(0.67, 0.29, suave(t, 0.36, 1))
  const cuerpo = new Tubo(t => { const r = ancho(t) * punta(t, 0.24, 0.04); return [r, r * 0.92] }, V(0, 0, 1), 22, 16); malla(cuerpo.s.g, piel(P_CUERPO, 144), torso)
  const chaleco = new Tubo(t => { const r = ancho(t) + 0.06; return [r, r * 0.94] }, V(0, 0, 1), 26, 14); malla(chaleco.s.g, piel(P_CHALECO, 145, [CHALECO, REFLEJO, COSTURA], THREE.DoubleSide), torso)
  const lados = [-1, 1], mBrazo = piel(P_BRAZO, 147), mPierna = piel(P_PIERNA, 144), mPie = piel(P_PIE, 148), gPie = bola(0.25, 0.19, 0.34, 1, 16)
  const brazos = lados.map(() => { const t = new Tubo(k => { const r = lerp(0.17, 0.215, suave(k, 0.55, 0.95)) * punta(k, 0.1, 0.2); return [r, r] }, V(0, 1, 0.3), 12, 14); malla(t.s.g, mBrazo, torso); return t })
  const piernas = lados.map(() => { const t = new Tubo(k => { const r = lerp(0.3, 0.215, suave(k, 0, 0.7)) * punta(k, 0.12, 0.08); return [r, r] }, V(0, 0.3, 1), 12, 12); malla(t.s.g, mPierna, torso); return t })
  const pies = lados.map(() => { const p = new THREE.Group(); malla(gPie, mPie, p).position.z = 0.1; torso.add(p); return p })
  const cola = new Tubo(k => { const r = lerp(0.17, 0.205, k) * punta(k, 0.1, 0.13); return [r, r] }, V(1, 0, 0.2), 12, 18); malla(cola.s.g, piel(P_COLA, 149), torso)

  // hoja y tallo
  const THOJA: Tono[] = [HAZ, ENVES, NERVIO, [ENVES[1], ENVES[2], ENVES[3], ENVES[3]], TALLO, CORTE], TAM = 0.86
  const lamina = new Superficie(44, 7, (_u, v, p) => [p.x, p.z, v])
  const orilla = (f: number) => { const a = Math.abs(f); return TAM * (2.0 + 0.62 * Math.cos(f)) * (1 + 0.16 * Math.exp(-((a / 0.3) ** 2))) * (1 - 0.6 * Math.exp(-(((Math.PI - a) / 0.26) ** 2))) }
  const borde = Array.from({ length: 45 }, (_, i) => { const f = (i / 44 - 0.5) * Math.PI * 2; return [f, Math.sin(f) * orilla(f), Math.cos(f) * orilla(f), orilla(f)] })
  const dobla = (aleteo: number, fase: number, pliegue: number) => lamina.traza((u, v, o) => {
    const [f, sx, sz, R] = borde[Math.round(u * 44)], x = sx * v, r = R * v
    o.set(x * (1 - 0.05 * Math.abs(x)), 0.1 - pliegue * Math.sqrt(x * x + 0.004) - (0.07 + aleteo) * r * r + 0.07 * Math.sin(f * 6 + fase) * v ** 3, sz * v)
  })
  malla(lamina.g, piel(P_HOJA, 152, THOJA, THREE.DoubleSide, G.consola), paraguas); torso.add(paraguas)
  const prisma = new THREE.CylinderGeometry(0.075, 0.15, 1, 6, 1, true).toNonIndexed(); prisma.translate(0, 0.5, 0); prisma.computeVertexNormals(); prisma.deleteAttribute('uv')
  { const n = prisma.attributes.position.count, cero = (t: number) => new THREE.BufferAttribute(new Float32Array(n * t), t); prisma.setAttribute('aPal', cero(1)); prisma.setAttribute('aSub', cero(1)); prisma.setAttribute('aPinta', cero(3)) }
  const tallo = malla(prisma, piel('pal = 4;', 153, THOJA, THREE.FrontSide, G.consola), torso), corte = new THREE.Group()
  malla(new Superficie(6, 1, () => [0, 0, 0]).traza((u, v, o) => { const a = (u - 0.5) * Math.PI * 2; o.set(Math.sin(a) * 0.15 * (1 - v), 0, Math.cos(a) * 0.15 * (1 - v)) }).g, piel('pal = 5;', 154, THOJA, THREE.DoubleSide, G.consola), corte); torso.add(corte)

  const base = new THREE.Matrix4(), X = V(), Y = V(), Z = V()
  return {
    raiz,
    /** Un cuadro. `paso`: contador a 12 por segundo. `vuelo`: 0 de pie, 1 colgando de la hoja. La cabeza gira con `yaw`, `cabeceo` y `ladea`. */
    anima(paso: number, vuelo: number, habla: boolean, yaw: number, cabeceo: number, ladea: number) {
      const f = paso / 12, k = 1 - vuelo, A = VUELA, B = TALLER, s1 = Math.sin(f * 1.7), s2 = Math.sin(f * 1.7 - 0.9), s3 = Math.sin(f * 1.7 - 1.7), resp = Math.sin(f * 2.4) * k
      const r = mez(A.cuerpo.rot, B.cuerpo.rot, k); raiz.position.y = B.cuerpo.y; torso.rotation.set(r.x, r.y, r.z + s1 * 0.02)
      const cad = mez(A.cuerpo.cadera, B.cuerpo.cadera, k), vie = mez(A.cuerpo.vientre, B.cuerpo.vientre, k), cue = mez(A.cuerpo.cuello, B.cuerpo.cuello, k); cue.y += resp * 0.025
      cuerpo.curva(cad, vie, cue); chaleco.curva(cad, vie, cue)
      cabeza.position.set(cue.x, cue.y + 0.74, cue.z + 0.08); cabeza.rotation.set(cabeceo, yaw, ladea, 'YXZ')
      orejas[0].rotation.z = ABRE + (paso % 53 < 2 ? 0.16 : 0); orejas[1].rotation.z = -ABRE - (paso % 67 < 2 ? 0.16 : 0)
      gesto.uOjos.value = vuelo < 0.5 && paso % 41 > 1 ? 1 : 0; gesto.uHabla.value = habla && paso % 3 !== 0 ? 1 : 0

      const ag = mez(A.agarre, B.agarre, k), d = mez(A.tallo, B.tallo, k).normalize(); ag.y += resp * 0.02
      const cima = ag.clone().addScaledVector(d, lerp(A.largo, B.largo, k)), pie = ag.clone().addScaledVector(d, lerp(-1.2, -0.7, k))
      tallo.position.copy(pie); tallo.scale.y = pie.distanceTo(cima); tallo.quaternion.setFromUnitVectors(V(0, 1, 0), d); corte.position.copy(pie); corte.quaternion.copy(tallo.quaternion)
      Y.copy(mez(A.hoja.arriba, B.hoja.arriba, k)).add(V(s2 * 0.05, 0, s3 * 0.04)).normalize(); Z.copy(mez(A.hoja.punta, B.hoja.punta, k)); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z)
      paraguas.quaternion.setFromRotationMatrix(base.makeBasis(X, Y, Z)); paraguas.position.copy(cima); dobla(0.012 * s1, f * 2.4, lerp(A.pliegue, B.pliegue, k))

      lados.forEach((s, i) => {
        const a = i ? A.izq : A.der, b = i ? B.izq : B.der, g = mez(a.giroPie, b.giroPie, k), p = mez(a.pie, b.pie, k)
        const hom = V(s * 0.29, cue.y - 0.3, 0.06), man = ag.clone().addScaledVector(d, lerp(a.mano, b.mano, k)).add(V(s * 0.03, 0, 0.1)), codo = hom.clone().lerp(man, 0.5).add(V(s * 0.42, -0.36, -0.02))
        if (i) { // la mano libre cuelga y acompaña lo que dice; en el aire se toma del tallo
          const libre = habla ? V(0.78, 0.86 + Math.sin(paso * 0.9) * 0.1, 0.62) : V(0.62, 0.4 - 0.02 * resp, 0.3); man.lerp(libre, k); codo.lerp(habla ? V(0.82, 0.55, 0.2) : V(0.72, 0.72, 0.05), k)
        }
        brazos[i].curva(hom, codo, man); piernas[i].curva(V(s * 0.27, cad.y + 0.28, 0.06), mez(a.rodilla, b.rodilla, k), p.clone().add(V(0, 0.06, 0)))
        pies[i].position.copy(p); pies[i].rotation.set(g.x, g.y, g.z)
      })
      const c1 = mez(A.cola[1], B.cola[1], k), c2 = mez(A.cola2, B.cola2, k); c1.x += s2 * 0.2; c2.add(V(Math.sin(f * 2.1) * 0.32, s3 * 0.14, 0)); cola.curva(mez(A.cola[0], B.cola[0], k).add(V(0, 0.1, 0.1)), c1, c2)
    },
  }
}
