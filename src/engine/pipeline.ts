import * as THREE from 'three'
import { LADO_CORTO, MUNDO } from '../config'
import { CAPA, comun, hex } from './pixelMaterial'
import { medida } from './medida'
import { sprites } from './sprites'


export const post = {
  uNoche: { value: 0 },
  uTiempo: { value: 0 },
  uParpadeo: { value: 0 },
  uSacude: { value: new THREE.Vector2() },
}

const gbuf = (w: number, h: number) => {
  const depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType)
  depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter
  return new THREE.WebGLRenderTarget(w, h, {
    count: 3, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    generateMipmaps: false, depthTexture, depthBuffer: true,
  })
}

const pantalla = /* glsl */ `void main(){ gl_Position = vec4(position.xy, 0., 1.); }`

const compone = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) out vec4 o;
uniform sampler2D aC, aN, aL, aD, bC, bN, bL, bD;
uniform float uHayB, uUPP, uRango, uNoche, uTiempo, uParpadeo;
uniform vec3 uCont, uContNoche, uNegro, uAmbar, uAzul;
uniform vec2 uCentro;

float bayer(ivec2 p){
  int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  return (float(m[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0;
}
float h1(float n){ return fract(sin(n * 91.17) * 43758.5453); }

struct S { vec3 col; float op; vec3 n; float parte; float sub; vec3 lin; float g; float d; };
S lee(sampler2D c, sampler2D n, sampler2D l, sampler2D d, ivec2 p){
  S s; vec4 a = texelFetch(c, p, 0), b = texelFetch(n, p, 0), e = texelFetch(l, p, 0);
  s.col = a.rgb; s.op = a.a; vec2 xy = b.xy * 2. - 1.; s.n = vec3(xy, sqrt(max(0.02, 1. - dot(xy, xy))));
  s.parte = floor(b.z * 255. + .5); s.sub = floor(b.a * 255. + .5); s.lin = e.rgb; s.g = floor(e.a * 255. + .5);
  s.d = texelFetch(d, p, 0).r * uRango; return s;
}
bool mundo(float g){ return g < .5 || (g > .5 && g < 3.5) || (g > 5.5 && g < 6.5); }

// Devuelve el color con contorno. tipo: 0 nada, 1 línea suave, 2 contorno oscuro. duenio: grupo que lo dibuja.
vec3 contorno(sampler2D c, sampler2D nn, sampler2D l, sampler2D d, ivec2 p, S s, out float tipo, out float duenio, out float prof){
  tipo = 0.; prof = 1e5; duenio = s.g; vec3 r = s.col; ivec2 lim = textureSize(c, 0) - 1;
  for(int i = 0; i < 4; i++){
    ivec2 of = i == 0 ? ivec2(1,0) : i == 1 ? ivec2(-1,0) : i == 2 ? ivec2(0,1) : ivec2(0,-1);
    ivec2 k = p + of;
    if(k.x < 0 || k.y < 0 || k.x > lim.x || k.y > lim.y) continue;
    S q = lee(c, nn, l, d, k);
    if(q.g < .5 || q.sub > 254.) continue;
    if(s.sub > 254. ) continue;
    bool fondo = s.g < .5;
    float dz = q.d - s.d;
    vec2 fo = vec2(of) * uUPP;
    float es = dot(s.n.xy, fo) / max(s.n.z, .12), eq = dot(q.n.xy, fo) / max(q.n.z, .12);
    float err = fondo ? 99. : min(abs(dz - es), abs(dz - eq));
    if(s.sub == 254. && q.sub == 254. && err < .5) continue; // un sticker cruza de una pieza a otra sin que se marque la unión
    bool corte = err > .10 + uUPP * .55;
    bool misma = !fondo && q.parte == s.parte && q.sub == s.sub;
    if(q.g == 6.) continue; // las siluetas del fondo van sin contorno
    if(corte && (fondo || dz < 0.)){
      bool fuerte = fondo || (q.g != s.g) || err > .85 || (q.parte != s.parte && err > .42);
      if(fuerte){ if(tipo < 2.){ tipo = 2.; duenio = q.g; prof = q.d; r = uCont; } }
      else if(tipo < 1.){ tipo = 1.; duenio = q.g; prof = q.d; r = q.lin; }
    } else if(!corte && !misma && (q.parte > s.parte || (q.parte == s.parte && q.sub > s.sub))){
      if(q.g != s.g){ if(tipo < 2.){ tipo = 2.; duenio = q.g; prof = q.d; r = uCont; } }
      else if(tipo < 1.){ tipo = 1.; duenio = q.g; prof = q.d; r = q.lin; }
    }
  }
  return r;
}

// Noche de circuito: trazos isométricos 2:1 en ámbar y azul que avanzan por pasos.
vec3 noche(ivec2 p){
  vec3 c = uNegro;
  int v = p.y - (p.x >> 1); // cada valor es una línea 2:1 perfecta
  float fila = float(v);
  if(h1(fila) > .925){
    float vel = (h1(fila + 7.) - .35) * 9.;
    float x = float(p.x) + floor(uTiempo * 12.) / 12. * vel * 2.;
    float largo = 26. + 60. * h1(fila + 3.);
    float k = floor(x / largo), u = x - k * largo;
    float cual = h1(k * 13.7 + fila);
    float ini = 4. + h1(k + fila * 3.) * 10., fin = ini + 3. + floor(h1(k * 5. + fila) * largo * .5);
    if(cual > .42 && u > ini && u < fin && mod(floor(u), 9.) > (cual > .8 ? -1. : 1.)) c = cual > .74 ? uAmbar : uAzul;
  }
  return c;
}

void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  S a = lee(aC, aN, aL, aD, p);
  float t, du, pr; vec3 col = contorno(aC, aN, aL, aD, p, a, t, du, pr);
  bool esMundo = mundo(a.g) && !(t > .5 && !mundo(du));
  if(t > 1.5 && !mundo(du)) col = mix(uCont, uContNoche, step(.5, uNoche));
  if(esMundo && uNoche > 0. && bayer(p) < uNoche) col = noche(p);

  if(uHayB > .5){
    S b = lee(bC, bN, bL, bD, p);
    float t2, du2, pr2; vec3 c2 = contorno(bC, bN, bL, bD, p, b, t2, du2, pr2);
    bool delante = b.g > .5 && (a.g < .5 || b.d < a.d + .02);
    if(b.g > 4.5 && b.g < 5.5){
      // silueta que marca el lugar: dos tonos que parpadean, dibujada en tablero
      if(t2 > .5) col = uParpadeo > .5 ? vec3(1.) : uAmbar;
      else if(((p.x + p.y) & 1) == 0) col = uParpadeo > .5 ? b.col : b.lin;
    } else if(t2 > .5 && (a.g < .5 || pr2 < a.d + .02)) { col = t2 > 1.5 ? mix(uCont, uContNoche, step(.5, uNoche)) : c2; }
    else if(delante && bayer(p) < b.op) col = c2;
  }
  o = vec4(col, 1.);
}`

const amplia = /* glsl */ `
precision highp float; precision highp int;
layout(location=0) out vec4 o; uniform sampler2D t, uLcd; uniform float f; uniform vec2 uSacude; uniform vec4 uMarco; uniform vec3 uTonos[4];
void main(){
  vec2 g = gl_FragCoord.xy / f + uSacude; vec3 c = texelFetch(t, clamp(ivec2(floor(g)), ivec2(0), textureSize(t, 0) - 1), 0).rgb;
  // jugando, la pantalla de la consola se dibuja con los pixeles del monitor: ninguno de los suyos se pierde
  if(uMarco.z > uMarco.x){
    vec2 u = (g - uMarco.xy) / (uMarco.zw - uMarco.xy); bool es = false; for(int i = 0; i < 4; i++) if(distance(c, uTonos[i]) < .02) es = true;
    vec2 borde = 1.5 / (uMarco.zw - uMarco.xy); // el vidrio asoma un pixel alrededor: repite el borde
    if(es && all(greaterThan(u, -borde)) && all(lessThan(u, 1. + borde))){
      vec2 n = vec2(textureSize(uLcd, 0)), k = u * n - .5, b = floor(k), w = clamp((k - b - .5) * (uMarco.zw - uMarco.xy) * f / n + .5, 0., 1.); ivec2 q = ivec2(b), m = ivec2(n) - 1;
      #define L(x, y) texelFetch(uLcd, clamp(q + ivec2(x, y), ivec2(0), m), 0).rgb
      c = mix(mix(L(0, 0), L(1, 0), w.x), mix(L(0, 1), L(1, 1), w.x), w.y);
    }
  }
  o = vec4(c, 1.);
}`
/** La pantalla de la consola mientras se juega. `obj` es nulo el resto del tiempo. Mide 5,12 x 4,608 cm. */
export const visor = { obj: null as THREE.Object3D | null, tex: null as THREE.Texture | null, tonos: ['#000', '#000', '#000', '#000'] as readonly string[] }
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3()

const tri = new THREE.BufferGeometry()
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
const camPlana = new THREE.Camera()

export class Pipeline {
  a = gbuf(4, 4); b = gbuf(4, 4)
  c = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })
  sombra: THREE.WebGLRenderTarget
  camSombra = new THREE.OrthographicCamera(-26, 26, 26, -26, 1, 120)
  matSombra = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
  mc: THREE.ShaderMaterial; mf: THREE.ShaderMaterial
  escC = new THREE.Scene(); escF = new THREE.Scene()

  constructor() {
    const dt = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType)
    this.sombra = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: dt, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    this.camSombra.layers.set(CAPA.sombra)
    this.mc = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: pantalla, fragmentShader: compone, depthTest: false, depthWrite: false,
      uniforms: {
        ...post,
        aC: { value: this.a.textures[0] }, aN: { value: this.a.textures[1] }, aL: { value: this.a.textures[2] }, aD: { value: this.a.depthTexture },
        bC: { value: this.b.textures[0] }, bN: { value: this.b.textures[1] }, bL: { value: this.b.textures[2] }, bD: { value: this.b.depthTexture },
        uHayB: { value: 0 }, uUPP: { value: 0.1 }, uRango: { value: 1 }, uCentro: { value: new THREE.Vector2() },
        uCont: { value: hex(MUNDO.contorno) }, uContNoche: { value: hex(MUNDO.contornoNoche) },
        uNegro: { value: hex(MUNDO.noche) }, uAmbar: { value: hex(MUNDO.ambar) }, uAzul: { value: hex(MUNDO.azulNoche) },
      },
    })
    this.mf = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: pantalla, fragmentShader: amplia, depthTest: false, depthWrite: false,
      uniforms: { t: { value: this.c.texture }, f: { value: 1 }, uSacude: post.uSacude, uLcd: { value: null }, uMarco: { value: new THREE.Vector4() }, uTonos: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) } },
    })
    for (const [e, m] of [[this.escC, this.mc], [this.escF, this.mf]] as const) {
      const q = new THREE.Mesh(tri, m); q.frustumCulled = false; e.add(q)
    }
  }

  /** Calcula la grilla: factor entero para que todos los pixeles midan lo mismo. */
  ajusta(gl: THREE.WebGLRenderer, cssW: number, cssH: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr)
    const factor = Math.max(1, Math.floor(Math.min(W, H) / LADO_CORTO))
    const w = Math.ceil(W / factor), h = Math.ceil(H / factor)
    if (medida.w === w && medida.h === h && medida.factor === factor && medida.dpr === dpr && this.a.width === w) return
    Object.assign(medida, { w, h, factor, dpr })
    gl.setPixelRatio(dpr); gl.setSize(cssW, cssH, false)
    this.a.setSize(w, h); this.b.setSize(w, h); this.c.setSize(w, h)
    this.mf.uniforms.f.value = factor
    const px = factor / dpr; medida.t = Math.max(Math.round(factor * 0.55), Math.ceil(1.5 * dpr)) / dpr
    document.documentElement.style.setProperty('--px', `${px}px`)
    // pixel de las letras: también un número entero de pixeles reales
    document.documentElement.style.setProperty('--t', `${medida.t}px`)
  }

  dibuja(gl: THREE.WebGLRenderer, escena: THREE.Scene, cam: THREE.OrthographicCamera, alMonitor = true) {
    const foco = comun.uFoco.value
    // sombras
    this.camSombra.position.copy(comun.uL.value).multiplyScalar(60).add(foco)
    this.camSombra.lookAt(foco); this.camSombra.updateMatrixWorld()
    comun.uSombraM.value.multiplyMatrices(this.camSombra.projectionMatrix, this.camSombra.matrixWorldInverse)
    gl.autoClear = true
    gl.setClearColor(0, 0)
    escena.overrideMaterial = this.matSombra
    gl.setRenderTarget(this.sombra); gl.render(escena, this.camSombra)
    escena.overrideMaterial = null
    comun.uSombra.value = this.sombra.depthTexture!

    // primero lo translúcido: su profundidad permite dibujar el interior de las carcasas
    let hayB = 0
    escena.traverseVisible(o => { if (!hayB && (o as THREE.Mesh).isMesh && o.layers.isEnabled(CAPA.translucida)) hayB = 1 })
    if (hayB) { cam.layers.set(CAPA.translucida); gl.setRenderTarget(this.b); gl.render(escena, cam) }
    comun.uPela.value = this.b.depthTexture!
    cam.layers.set(CAPA.opaca)
    gl.setRenderTarget(this.a); gl.render(escena, cam)
    cam.layers.enableAll()

    const u = this.mc.uniforms
    u.uHayB.value = hayB
    u.uUPP.value = (cam.top - cam.bottom) / medida.h
    u.uRango.value = cam.far - cam.near
    gl.setRenderTarget(this.c); gl.render(this.escC, camPlana)
    gl.autoClear = false
    sprites.dibuja(gl, cam, this.a.depthTexture!)
    gl.autoClear = true
    gl.setRenderTarget(null); if (alMonitor) { this.enmarca(cam); gl.render(this.escF, camPlana) }
  }

  /** Dónde cae la pantalla de la consola, en pixeles de la escena. Solo cuando mira de frente. */
  enmarca(cam: THREE.OrthographicCamera) {
    const u = this.mf.uniforms, m = u.uMarco.value as THREE.Vector4, { obj, tex, tonos } = visor; m.set(0, 0, 0, 0); if (!obj || !tex) return
    const { w, h } = medida, en = (v: THREE.Vector3, x: number, y: number) => { v.set(x, y, 0).applyMatrix4(obj.matrixWorld).project(cam); v.set((v.x + 1) / 2 * w, (v.y + 1) / 2 * h, 0) }
    en(v1, -2.56, 0.02 - 2.304); en(v2, 2.56, 0.02 - 2.304); en(v3, 2.56, 0.02 + 2.304); if (Math.abs(v1.y - v2.y) > 0.4 || Math.abs(v2.x - v3.x) > 0.4) return
    m.set(Math.round(v1.x), Math.round(v1.y), Math.round(v3.x), Math.round(v3.y)); u.uLcd.value = tex; tonos.forEach((c, i) => (u.uTonos.value as THREE.Vector3[])[i].copy(hex(c)))
  }

  /** Dibuja una toma de otro tamaño sin tocar lo que se ve en el monitor. */
  retrata(gl: THREE.WebGLRenderer, escena: THREE.Scene, cam: THREE.OrthographicCamera, w: number, h: number, prepara: () => void) {
    const m = { ...medida }, tam = (a: number, b: number) => { this.a.setSize(a, b); this.b.setSize(a, b); this.c.setSize(a, b) }
    tam(w, h); Object.assign(medida, { w, h, factor: 1, dpr: 1 }); prepara(); this.dibuja(gl, escena, cam, false); const c = this.foto(gl, 1); Object.assign(medida, m); tam(m.w, m.h); return c
  }

  /** Copia la imagen pixelada a un canvas, ampliada por un factor entero. */
  foto(gl: THREE.WebGLRenderer, escala: number) {
    const { w, h } = medida
    const buf = new Uint8Array(w * h * 4)
    gl.readRenderTargetPixels(this.c, 0, 0, w, h, buf)
    const chico = document.createElement('canvas'); chico.width = w; chico.height = h
    const id = new ImageData(w, h)
    for (let y = 0; y < h; y++) id.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4)
    chico.getContext('2d')!.putImageData(id, 0, 0)
    const c = document.createElement('canvas'); c.width = w * escala; c.height = h * escala
    const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; x.drawImage(chico, 0, 0, c.width, c.height)
    return c
  }
}
