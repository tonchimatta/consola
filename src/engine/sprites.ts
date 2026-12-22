import * as THREE from 'three'
import { hex } from './pixelMaterial'
import { medida } from './medida'

/* Efectos: sprites de 8x8 pixeles, siempre alineados a la grilla y animados a 12 cuadros por segundo. */
const DIBUJOS: Record<string, string[]> = {
  brillo: [
    '........ ...1.... ........ ..111... ...1.... ........ ........ ........',
    '...1.... ...1.... ........ 11.1.11. ........ ...1.... ...1.... ........',
    '...1.... .1...1.. ........ 1.....1. ........ .1...1.. ...1.... ........',
    '........ ........ ...1.... ..1.1... ...1.... ........ ........ ........'],
  confeti: [
    '........ ........ ..111... ..111... ..111... ..111... ........ ........',
    '........ ........ ...11... ..11.... ..11.... ...11... ........ ........',
    '........ ........ ........ ..1111.. ..1111.. ........ ........ ........',
    '........ ........ ....1... ...11... ...11... ....1... ........ ........'],
  papel: [
    '........ .11..... .1111... .11111.. ..11111. ...111.. ....1... ........',
    '........ ....11.. ..1111.. ..1111.. .1111... .111.... .1...... ........',
    '........ ........ .1...1.. .111111. ..11111. ...1..1. ........ ........',
    '........ ..1..... ..111... ...111.. ...1111. ....111. .....1.. ........'],
  polvo: [
    '........ ........ ...11... ..1111.. ..1111.. ...11... ........ ........',
    '........ ..1.1... .1...1.. ........ .1...1.. ..1.1... ........ ........',
    '.1....1. ........ ........ ........ ........ ........ .1....1. ........',
    '........ ........ ........ ........ ........ ........ ........ ........'],
  nota: [
    '........ ....11.. ....1.1. ....1... ..111... ..111... ........ ........',
    '........ ....11.. ....1.1. ....1... ..111... ..111... ........ ........',
    '....11.. ....1.1. ....1... ..111... ..111... ........ ........ ........',
    '....11.. ....1.1. ....1... ..111... ..111... ........ ........ ........'],
  corazon: [
    '........ .11.11.. 1111111. 1111111. .11111.. ..111... ...1.... ........',
    '........ .11.11.. 1111111. 1111111. .11111.. ..111... ...1.... ........',
    '........ ........ .11.11.. .11111.. ..111... ...1.... ........ ........',
    '........ ........ .11.11.. .11111.. ..111... ...1.... ........ ........'],
  punto: [
    '........ ........ ........ ...11... ...11... ........ ........ ........',
    '........ ........ ........ ...1.... ........ ........ ........ ........',
    '........ ........ ........ ........ ........ ........ ........ ........',
    '........ ........ ........ ........ ........ ........ ........ ........'],
}
export type TipoSprite = keyof typeof DIBUJOS
const nombres = Object.keys(DIBUJOS)
const datos = new Uint8Array(32 * nombres.length * 8 * 4)
nombres.forEach((n, f) => DIBUJOS[n].forEach((cuadro, k) => cuadro.split(' ').forEach((fila, y) => {
  for (let x = 0; x < 8; x++) {
    const i = ((f * 8 + y) * 32 + k * 8 + x) * 4
    datos[i] = datos[i + 1] = datos[i + 2] = 255; datos[i + 3] = fila[x] === '1' ? 255 : 0
  }
})))
const atlas = new THREE.DataTexture(datos, 32, nombres.length * 8)
atlas.minFilter = atlas.magFilter = THREE.NearestFilter; atlas.needsUpdate = true

type P = { p: THREE.Vector3; v: THREE.Vector3; g: number; vida: number; t: number; tipo: number; c: THREE.Vector3; piso: number; giro: number }
const MAX = 420

class Sprites {
  lista: P[] = []
  geo = new THREE.BufferGeometry()
  escena = new THREE.Scene()
  mat: THREE.ShaderMaterial
  acum = 0; reducido = false
  constructor() {
    for (const [n, k] of [['position', 3], ['aCol', 3], ['aTipo', 2]] as const)
      this.geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage))
    this.mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
      uniforms: { uAtlas: { value: atlas }, uRes: { value: new THREE.Vector2() }, uD: { value: null as THREE.Texture | null } },
      vertexShader: /* glsl */ `in vec3 aCol; in vec2 aTipo; out vec3 vC; flat out vec2 vT; flat out float vD; uniform vec2 uRes;
        void main(){ vC = aCol; vT = aTipo; vec4 c = projectionMatrix * viewMatrix * vec4(position, 1.);
        vec2 px = floor((c.xy * .5 + .5) * uRes) ; c.xy = px / uRes * 2. - 1.; vD = c.z * .5 + .5; gl_Position = c; gl_PointSize = 8.; }`,
      fragmentShader: /* glsl */ `precision highp float; precision highp int; layout(location=0) out vec4 o; in vec3 vC; flat in vec2 vT; flat in float vD;
        uniform sampler2D uAtlas, uD;
        void main(){ ivec2 q = ivec2(floor(gl_PointCoord * 8.)); 
        if(texelFetch(uAtlas, ivec2(int(vT.y) * 8 + q.x, int(vT.x) * 8 + q.y), 0).a < .5) discard;
        if(texelFetch(uD, ivec2(gl_FragCoord.xy), 0).r < vD - .004) discard;
        o = vec4(vC, 1.); }`,
    })
    const pts = new THREE.Points(this.geo, this.mat); pts.frustumCulled = false; this.escena.add(pts)
  }
  lanza(tipo: TipoSprite, p: THREE.Vector3, n: number, o: { fuerza?: number; sube?: number; g?: number; vida?: number; colores: string[]; radio?: number; piso?: number }) {
    if (this.reducido) n = Math.ceil(n * 0.3)
    for (let i = 0; i < n; i++) {
      if (this.lista.length >= MAX) this.lista.shift()
      const a = Math.random() * Math.PI * 2, f = (o.fuerza ?? 6) * (0.4 + Math.random() * 0.6), r = (o.radio ?? 0) * Math.random()
      this.lista.push({
        p: p.clone().add(new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * r, Math.sin(a) * r)),
        v: new THREE.Vector3(Math.cos(a) * f, (o.sube ?? 7) * (0.5 + Math.random() * 0.7), Math.sin(a) * f),
        g: o.g ?? 18, vida: (o.vida ?? 1.1) * (0.7 + Math.random() * 0.6), t: 0, tipo: nombres.indexOf(tipo as string),
        c: hex(o.colores[Math.floor(Math.random() * o.colores.length)]), piso: o.piso ?? -99, giro: Math.floor(Math.random() * 4),
      })
    }
  }
  avanza(dt: number) {
    this.acum += dt
    const paso = 1 / 12
    while (this.acum > paso) {
      this.acum -= paso
      for (const s of this.lista) {
        s.t += paso; s.v.y -= s.g * paso; s.v.multiplyScalar(0.94); s.p.addScaledVector(s.v, paso)
        if (s.p.y < s.piso) { s.p.y = s.piso; s.v.set(0, 0, 0) } else s.giro++
      }
      this.lista = this.lista.filter(s => s.t < s.vida)
    }
    const P = this.geo.attributes.position as THREE.BufferAttribute, C = this.geo.attributes.aCol as THREE.BufferAttribute, T = this.geo.attributes.aTipo as THREE.BufferAttribute
    this.lista.forEach((s, i) => {
      P.setXYZ(i, s.p.x, s.p.y, s.p.z); C.setXYZ(i, s.c.x, s.c.y, s.c.z)
      const nombre = nombres[s.tipo]
      const cuadro = nombre === 'confeti' || nombre === 'papel' ? s.giro % 4 : Math.min(3, Math.floor((s.t / s.vida) * 4))
      T.setXY(i, s.tipo, cuadro)
    })
    this.geo.setDrawRange(0, this.lista.length)
    P.needsUpdate = C.needsUpdate = T.needsUpdate = true
  }
  dibuja(gl: THREE.WebGLRenderer, cam: THREE.Camera, prof: THREE.Texture) {
    if (!this.lista.length) return
    this.mat.uniforms.uRes.value.set(medida.w, medida.h); this.mat.uniforms.uD.value = prof
    gl.render(this.escena, cam)
  }
}
export const sprites = new Sprites()
