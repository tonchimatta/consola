import * as THREE from 'three'
import { MUNDO, type Tono } from '../config'

/** Grupos que usa el postproceso para decidir contornos y el paso a la noche. */
export const G = { suelo: 1, planta: 2, mesa: 3, consola: 4, fantasma: 5, silueta: 6, regalo: 7 } as const
/** Capas: opaca, translúcida y objetos que proyectan sombra. */
export const CAPA = { opaca: 0, translucida: 1, sombra: 4 } as const

export const hex = (h: string) => {
  const n = parseInt(h.slice(1), 16)
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

const vacia = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
vacia.needsUpdate = true

/** Uniforms compartidos por todos los materiales. */
export const comun = {
  uL: { value: new THREE.Vector3(0.44, 1, 0.1).normalize() },
  uSombra: { value: vacia as THREE.Texture },
  uSombraM: { value: new THREE.Matrix4() },
  uMundo: { value: MUNDO.pasto.map(hex) },
  uPaso: { value: 0 }, // reloj a 12 cuadros por segundo
  uFoco: { value: new THREE.Vector3() },
  uHaciaCam: { value: new THREE.Vector2(0.7, 0.7) },
  uFlor: { value: 0 }, // cuánto ha florecido la selva
  uPela: { value: vacia as THREE.Texture }, // profundidad de la capa translúcida, para dibujar lo que hay detrás
  uClaro: { value: 0 }, // 1 cuando la mesa ya no está
}

const vert = /* glsl */ `
in float aPal; in float aSub;
#ifdef FLORA
in vec3 aRaiz; in vec4 aFase; // x: umbral de floración, y: solo sin mesa, z: vaivén, w: altura
uniform vec3 uFoco; uniform vec2 uHaciaCam; uniform float uFlor, uClaro, uPaso;
#endif
uniform mat4 uSombraM;
out vec3 vP; out vec3 vPN; out vec3 vWN; out vec3 vVN; out vec3 vW; out vec4 vS;
flat out float vPal; flat out float vSub;
void main(){
  vec3 p = position;
  #ifdef FLORA
    float s = 1.0;
    if(aFase.x > 0.0){ float t = clamp((uFlor - aFase.x) * 14.0, 0.0, 1.0); s *= t < 1.0 ? t * (1.0 + 0.9 * (1.0 - t)) : 1.0; }
    if(aFase.y > 0.5) s *= clamp(uClaro * 1.6 - aFase.x * 0.0 - fract(aRaiz.x * 3.1) * 0.6, 0.0, 1.0);
    // las plantas que quedan entre la cámara y la mesa se agachan
    vec2 rel = aRaiz.xz - uFoco.xz;
    float frente = dot(rel, uHaciaCam);
    if(aFase.y < 0.5 && aFase.w > 2.6) s *= 1.0 - smoothstep(13.0, 17.0, frente);
    p = aRaiz + (p - aRaiz) * s;
    p.x += sin(uPaso * 0.55 + aRaiz.x * 1.7 + aRaiz.z) * aFase.z * max(0.0, position.y - aRaiz.y);
  #endif
  vP = position; vPN = normal;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vWN = mat3(modelMatrix) * normal;
  vVN = mat3(viewMatrix) * vWN;
  vS = uSombraM * w;
  vPal = aPal; vSub = aSub;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const frag = /* glsl */ `
precision highp float; precision highp int;
layout(location=0) out vec4 oCol;
layout(location=1) out vec4 oNrm;
layout(location=2) out vec4 oLin;
in vec3 vP; in vec3 vPN; in vec3 vWN; in vec3 vVN; in vec3 vW; in vec4 vS;
flat in float vPal; flat in float vSub;
uniform vec3 uPal[32]; uniform vec3 uMundo[3]; uniform vec3 uL;
uniform sampler2D uSombra;
uniform float uPart, uGrupo, uGris, uDisuelve, uOpaco, uBrillo, uPaso, uRasga;
uniform vec4 uSeg[14]; uniform int uSegN; uniform float uSegCara; uniform float uSegOscuro;
uniform sampler2D uCalco; uniform vec4 uCalcoR; uniform float uCalcoOn, uCalcoCara, uCalcoPal, uCalcoLuz, uCalcoSuave;
uniform float uGrilla;
uniform sampler2D uPega; uniform float uPegaCara; uniform vec3 uPegaC;
#ifdef INTERIOR
uniform sampler2D uPela;
#endif

float bayer(ivec2 p){
  int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
  return (float(m[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0;
}
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }

void main(){
  if(uDisuelve > 0.0 && bayer(ivec2(gl_FragCoord.xy)) < uDisuelve) discard;
  #ifdef INTERIOR
    if(gl_FragCoord.z < texelFetch(uPela, ivec2(gl_FragCoord.xy), 0).r + .0007) discard;
  #endif
  vec3 N = normalize(vWN), V = normalize(vVN);
  if(!gl_FrontFacing){ N = -N; V = -V; }
  float borde = 0.0;
  #ifdef PAPEL
    // el papel se abre en agujeros de borde quebrado a medida que se rasga
    vec3 an = abs(vPN); vec2 q = an.y > .5 ? vP.xz : an.x > .5 ? vP.zy + 7. : vP.xy + 19.;
    vec2 k = q * 0.62; vec2 t = vec2(abs(fract(k.x * 1.7 + k.y) - .5), abs(fract(k.y * 1.9 - k.x * .6) - .5));
    float r = vn(k * 1.15 + uPart) * .72 + (t.x + t.y) * .28;
    if(uRasga < 1.5 && r < uRasga) discard;
    if(uRasga > 0.0 && uRasga < 1.5 && r < uRasga + .045) borde = 1.0;
  #endif
  float l = dot(N, uL);
  int tono = l > 0.6 ? 0 : (l > 0.22 ? 1 : 2);
  if(l > 0.12){
    vec3 s = vS.xyz / vS.w * 0.5 + 0.5;
    if(s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1.){
      float d = texture(uSombra, s.xy).r;
      if(s.z - 0.0028 > d) tono = min(tono + 1, 2);
    }
  }
  int pi = int(vPal + 0.5) * 4;
  vec3 col = uPal[pi + tono]; vec3 lin = uPal[pi + 3];
  float cara = vPN.z;

  #ifdef SUELO
    vec2 g = vW.xz * 0.115;
    vec2 rag = floor(vW.xz * 5.0) / 5.0;
    float mata = h2(floor(vec2(vW.x - vW.z, 0.) * 3.2)) * 0.05;
    float m = vn(g) * .62 + vn(g * 2.3 + 9.) * .3 + (h2(rag) - .5) * .05 + mata;
    float lejos = smoothstep(18., 46., length((vW.xz) * vec2(.82, 1.05)));
    m += lejos * .42 - .1;
    int z = m > .82 ? 2 : (m > .53 ? 1 : 0);
    if(tono > 0) z = min(z + 1, 2);
    col = uMundo[z];
  #endif

  if(uGrilla > 0.0 && N.y > .9){
    vec2 f = vW.xz / uGrilla; vec2 a = abs(fract(f - .5) - .5) / max(abs(dFdx(f)), abs(dFdy(f)));
    if(min(a.x, a.y) < .5) col = lin;
  }
  if(uSegN > 0 && cara * uSegCara > .9){
    vec2 dx = dFdx(vP.xy), dy = dFdy(vP.xy);
    for(int i = 0; i < 14; i++){ if(i >= uSegN) break;
      vec2 a = uSeg[i].xy, b = uSeg[i].zw; vec2 d = normalize(b - a); vec2 n = vec2(-d.y, d.x);
      float f = dot(vP.xy - a, n), u = dot(vP.xy - a, d);
      float w = max(abs(dot(dx, n)), abs(dot(dy, n))) * .5;
      if(abs(f) <= w && u >= -w && u <= length(b - a) + w) col = uSegOscuro > .5 ? uPal[pi + 2] : lin;
    }
  }
  float luz = 0.0, op = uOpaco, sub = vSub;
  if(uCalcoOn > .5 && (uCalcoCara == 0. ? abs(cara) > .9 : cara * uCalcoCara > .9) && abs(vPal - uCalcoPal) < .5){
    vec2 uv = (vP.xy - uCalcoR.xy) / uCalcoR.zw + .5;
    if(cara < 0.) uv.x = 1. - uv.x;
    if(uv.x >= 0. && uv.x <= 1. && uv.y >= 0. && uv.y <= 1.){
      vec4 c = texture(uCalco, uv);
      if(uCalcoSuave > .5){ // letras: cobertura en vez de un solo punto, para que los trazos no se corten
        vec2 ux = dFdx(uv) / 3., uy = dFdy(uv) / 3.; float k = 0.;
        for(int i = -1; i <= 1; i++) for(int j = -1; j <= 1; j++) k += step(.5, texture(uCalco, uv + ux * float(i) + uy * float(j)).a);
bool letra = k >= 4., placa = uOpaco < 1. && c.a > .2; // sobre plástico translúcido el nombre va en una plaquita
        c = letra ? vec4(placa ? uPal[pi + 2] * .5 : lin, 1.) : vec4(uPal[pi], placa ? 1. : 0.); if(placa) op = 1.;
      }
      if(c.a > .5){ col = uCalcoLuz > .5 ? c.rgb : c.rgb * (tono == 0 ? 1. : tono == 1 ? .8 : .6); luz = uCalcoLuz; }
    }
  }
  // stickers: la lámina de esa cara se proyecta sobre todo lo que mira hacia afuera
  vec2 gx = dFdx(vP.xy) / 3., gy = dFdy(vP.xy) / 3.;
  if(uPegaCara != 0. && cara * uPegaCara > .5 && (vP.z + uPegaC.z) * uPegaCara > 1.38){
    vec4 s[9]; vec3 media = vec3(0.); float peso = 0., hay = 0., som = 0.;
    for(int i = 0; i < 9; i++){
      vec2 uv = (vP.xy + uPegaC.xy + gx * float(i % 3 - 1) + gy * float(i / 3 - 1)) / vec2(9.28, 15.04) + .5; if(uPegaCara < 0.) uv.x = 1. - uv.x;
      s[i] = texture(uPega, uv); if(s[i].a > .9){ float k = 1.9 - dot(s[i].rgb, vec3(.33)); media += s[i].rgb * k; peso += k; hay += 1.; } else if(s[i].a > .2) som += 1.;
    }
    if(hay > 4.5){ // de los colores que caen en el pixel queda el más parecido al promedio: no se inventan tonos
      media /= peso; float mejor = 9.; vec3 c = media; for(int i = 0; i < 9; i++) if(s[i].a > .9){ float d = distance(s[i].rgb, media); if(d < mejor){ mejor = d; c = s[i].rgb; } }
      col = c * (tono == 0 ? 1. : tono == 1 ? .86 : .68); op = 1.; sub = 254.;
    } else if(som > 4.5) { col = uPal[pi + min(tono + 1, 2)]; op = max(op, .8); }
  }
  #ifdef STICKER
    vec4 sk = texture(uCalco, (vP.xy - uCalcoR.xy) / uCalcoR.zw + .5); if(sk.a < .5) discard;
    col = (gl_FrontFacing ? sk.rgb : vec3(.93, .95, .9)) * (l > .5 ? 1. : l > .22 ? .88 : .74);
  #endif
  #ifdef PAPEL
    vec3 pa = texture(uCalco, q * .125).rgb; col = tono == 0 ? pa : pa * (tono == 1 ? vec3(.80,.74,.86) : vec3(.56,.5,.72));
    if(!gl_FrontFacing) col = tono == 0 ? vec3(1., 1., .93) : vec3(.84, .86, .78);
    if(borde > .5) col = vec3(1., 1., .93);
  #endif
  if(uGris > .5) { col = uMundo[tono]; lin = uMundo[2]; }
  if(uBrillo > .5) col = tono == 2 ? uPal[pi] : vec3(1.);
  oCol = vec4(col, op);
  oNrm = vec4(V.xy * .5 + .5, uPart / 255., (uDisuelve > 0.0 ? 255. : sub) / 255.);
  oLin = vec4(lin, uGrupo / 255.);
}`

export type OpcionesMat = {
  tonos: Tono[]
  parte: number
  grupo: number
  opaco?: number
  segmentos?: number[][]
  segCara?: number
  segOscuro?: boolean
  calco?: { tex: THREE.Texture; rect: [number, number, number, number]; cara: number; pal: number; luz?: boolean; suave?: boolean }
  grilla?: number
  /** Lámina de stickers de la cara de la consola que mira hacia `cara`. `c`: centro de la pieza. */
  pega?: { tex: THREE.Texture; cara: number; c: [number, number, number] }
  define?: 'SUELO' | 'FLORA' | 'PAPEL' | 'INTERIOR' | 'STICKER'
  lado?: THREE.Side
}

export type PixelMat = THREE.ShaderMaterial

export function pixelMaterial(o: OpcionesMat): PixelMat {
  const seg = Array.from({ length: 14 }, (_, i) => new THREE.Vector4(...((o.segmentos?.[i] ?? [0, 0, 1, 0]) as [number, number, number, number])))
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: vert,
    fragmentShader: frag,
    side: o.lado ?? THREE.FrontSide,
    defines: o.define ? { [o.define]: 1 } : {},
    blending: THREE.NoBlending,
    uniforms: {
      ...comun,
      uPal: { value: Array.from({ length: 32 }, () => new THREE.Vector3()) },
      uPart: { value: o.parte },
      uGrupo: { value: o.grupo },
      uGris: { value: 0 },
      uDisuelve: { value: 0 },
      uOpaco: { value: o.opaco ?? 1 },
      uBrillo: { value: 0 },
      uRasga: { value: 0 },
      uSeg: { value: seg },
      uSegN: { value: o.segmentos?.length ?? 0 },
      uSegCara: { value: o.segCara ?? 1 },
      uSegOscuro: { value: o.segOscuro ? 1 : 0 },
      uCalco: { value: o.calco?.tex ?? vacia },
      uCalcoR: { value: new THREE.Vector4(...(o.calco?.rect ?? [0, 0, 1, 1])) },
      uCalcoOn: { value: o.calco ? 1 : 0 },
      uCalcoCara: { value: o.calco?.cara ?? 1 },
      uCalcoPal: { value: o.calco?.pal ?? 0 },
      uCalcoLuz: { value: o.calco?.luz ? 1 : 0 },
      uCalcoSuave: { value: o.calco?.suave ? 1 : 0 },
      uGrilla: { value: o.grilla ?? 0 },
      uPega: { value: o.pega?.tex ?? vacia }, uPegaCara: { value: o.pega?.cara ?? 0 }, uPegaC: { value: new THREE.Vector3(...(o.pega?.c ?? [0, 0, 0])) },
    },
  })
  tonos(m, o.tonos)
  return m
}

export function tonos(m: PixelMat, lista: Tono[]) {
  const v = m.uniforms.uPal.value as THREE.Vector3[]
  lista.forEach((t, i) => t.forEach((c, j) => v[i * 4 + j]?.copy(hex(c))))
}
