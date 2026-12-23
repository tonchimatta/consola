import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Tono } from '../config'
import { CAPA, G, pixelMaterial, type PixelMat } from '../engine/pixelMaterial'
import { papel } from '../models/calcos'
import { caja, cil, ext, poli, une, type Trozo } from '../models/geo'
import { Cortacarton } from './Cortacarton'
import { motor } from './Director'
import gsap from 'gsap'
import { sprites } from '../engine/sprites'

export const CAJA = { x: 6.4, y: 8, z: 5 } // medio ancho, alto y medio fondo
const PASO_CAPA = 0.13
const CARTON: Tono = ['#e6bd7e', '#bd8653', '#80543a', '#a8744a']
const CINTA: Tono = ['#fff6d8', '#f0c04a', '#b5702e', '#c98a34']
export const papeles = [0, 1, 2].map(papel)

export const regalo = {
  visible: false, giro: new THREE.Vector3(), alto: 0, aplasta: 0, capa: 0, rasga: 0, cinta: 0, tapas: 0, disuelve: 0,
  /** La caja misma: el cortacartón usa sus coordenadas. */ obj: null as THREE.Group | null,
}
type Trizo = { m: THREE.Mesh; v: THREE.Vector3; w: THREE.Vector3; piso: number; vivo: boolean; t: number }
const trizos: Trizo[] = []

/** Suelta los pedazos de papel de una capa: vuelan, giran y quedan sobre la mesa. */
export function rompe(capa: number) {
  const m = trizos.filter(t => !t.vivo).slice(0, 18)
  m.forEach((t, i) => {
    const l = t.m.userData.centro as THREE.Vector3, n = t.m.userData.n as THREE.Vector3
    t.m.position.copy(l).multiplyScalar(1.03); t.m.rotation.set(0, 0, 0); t.m.visible = true; t.vivo = true; t.t = 0
    ;(t.m.material as PixelMat).uniforms.uCalco.value = papeles[capa].t; (t.m.material as PixelMat).uniforms.uDisuelve.value = 0
    t.v.set(n.x * 9 + (Math.random() - .5) * 9, 7 + Math.random() * 9, n.z * 9 + (Math.random() - .5) * 9)
    t.w.set(Math.random() * 8 - 4, Math.random() * 6 - 3, Math.random() * 8 - 4); t.piso = 0.08 + i * 0.012
  })
  sprites.lanza('papel', new THREE.Vector3(0, 6, 0), 34, { colores: papeles[capa].colores, fuerza: 14, sube: 13, radio: 6, vida: 1.5, piso: 0.1 })
  sprites.lanza('confeti', new THREE.Vector3(0, 8, 0), 40, { colores: ['#ff4d74', '#ffd45c', '#8fe3f2', '#ffffff', '#a4e05a'], fuerza: 12, sube: 16, radio: 5, vida: 1.8, piso: 0.1 })
}

function geometrias() {
  const { x, y, z } = CAJA
  const N = papeles.length - 1, cap = papeles.map((_, i) => { const e = (N - i) * PASO_CAPA + 0.08; return une([{ g: caja(-x - e, 0.02, -z - e, x + e, y + e, z + e) }]) })
  // impreso en el cartón: este lado arriba
  const flecha = (c: number): Trozo => { const g = ext(poli([[-0.24, 0], [0.24, 0], [0.24, 1.2], [0.75, 1.2], [0, 2.3], [-0.75, 1.2], [-0.24, 1.2]]), 0, 0.03); g.rotateY(Math.PI / 2); g.translate(x, 3.2, c); return { g, sub: 3, pal: 2 } }
  // cartón: paredes, y dos tapas aparte para abrirlas
  const carton = une([
    { g: caja(-x, 0, -z, x, 0.2, z), sub: 0 }, { g: caja(-x, 0, -z, x, y, -z + 0.18), sub: 0 }, { g: caja(-x, 0, z - 0.18, x, y, z), sub: 0 }, { g: caja(-x, 0, -z, -x + 0.18, y, z), sub: 0 }, { g: caja(x - 0.18, 0, -z, x, y, z), sub: 0 },
    { g: caja(-1.1, y - 1.6, z, 1.1, y, z + 0.03), sub: 1, pal: 1 }, { g: caja(-1.1, y - 1.6, -z - 0.03, 1.1, y, -z), sub: 1, pal: 1 }, { g: caja(x, 3, -2.4, x + 0.03, 5.4, -0.2), sub: 2, pal: 1 }, flecha(1.5), flecha(3.3), { g: caja(x, 2.7, 0.6, x + 0.03, 2.9, 4.2), sub: 3, pal: 2 },
  ])
  const tapa = une([{ g: caja(0, -0.1, -z, x, 0.1, z), sub: 0 }, { g: caja(x - 1.1, -0.12, -z, x, 0.13, z), sub: 1, pal: 1 }])
  const e = N * PASO_CAPA + 0.16, w = 0.85
  const lazo = (s: number): Trozo[] => {
    const forma = poli([[0, 0], [1.2, 1.5], [2.7, 1.9], [3.7, 1.2], [3.7, 0.2], [2.6, -0.2], [1.2, -0.1]])
    const h = poli([[1.1, 0.55], [2.4, 1.25], [3, 0.95], [2.9, 0.5], [1.6, 0.3]]); forma.holes.push(new THREE.Path(h.getPoints()))
    const g = ext(forma, -0.7, 0.7); if (s < 0) g.rotateY(Math.PI); g.rotateY(-Math.PI / 4 + Math.PI / 2); g.translate(0, y + e, 0); return [{ g, pal: 0, sub: s > 0 ? 2 : 3 }]
  }
  const cola = (s: number): Trozo => { const g = ext(poli([[0, 0], [0.6, 0], [2.2, -0.02], [3.1, -0.02], [2.7, 0.35], [3.2, 0.7], [2, 0.6], [0.4, 0.6]]), -0.35, 0.3); g.rotateX(-Math.PI / 2); g.rotateY(s > 0 ? 0.3 : 2.7); g.translate(0, y + e + 0.36, 0); return { g, pal: 1, sub: 4 } }
  const nudo = cil(0, 0, 0.75, -0.55, 0.55, 0.75, 8); nudo.rotateY(Math.PI / 4); nudo.translate(0, y + e + 0.5, 0)
  const cinta = une([
    { g: caja(-w, 0.02, -z - e, w, y + e, z + e), sub: 0 }, { g: caja(-x - e, 0.02, -w, x + e, y + e, w), sub: 0 }, ...lazo(1), ...lazo(-1), cola(1), cola(-1), { g: nudo, pal: 1, sub: 5 },
  ])
  // pedazos: cada cara se corta en triángulos y cuñas de borde quebrado
  const tr: { g: THREE.BufferGeometry; c: THREE.Vector3; n: THREE.Vector3 }[] = []
  const cara = (o: THREE.Vector3, u: THREE.Vector3, v: THREE.Vector3, n: THREE.Vector3, k: number) => {
    for (let i = 0; i < k; i++) {
      const a = i / k, b = (i + 1) / k, d = 0.12
      const p: [number, number][] = [[a, 0], [b - d * .4, 0], [b + d * .3, .3], [b - d * .5, .55], [b + d * .2, .8], [b, 1], [a + d * .2, 1], [a + d * .4, .8], [a - d * .2, .55], [a + d * .5, .3]]
      const s = ext(poli(p), 0, 0.001), q = s.attributes.position as THREE.BufferAttribute, c = new THREE.Vector3(), w = new THREE.Vector3()
      for (let j = 0; j < q.count; j++) { w.copy(o).addScaledVector(u, q.getX(j)).addScaledVector(v, q.getY(j)).addScaledVector(n, q.getZ(j) * 60); q.setXYZ(j, w.x, w.y, w.z); c.add(w) }
      c.divideScalar(q.count); s.computeVertexNormals(); s.translate(-c.x, -c.y, -c.z); tr.push({ g: une([{ g: s, sub: 0 }]), c, n })
    }
  }
  const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c)
  cara(V(-x, y, z), V(2 * x, 0, 0), V(0, 0, -2 * z), V(0, 1, 0), 4); cara(V(-x, 0, z), V(2 * x, 0, 0), V(0, y, 0), V(0, 0, 1), 4); cara(V(x, 0, z), V(0, 0, -2 * z), V(0, y, 0), V(1, 0, 0), 4)
  cara(V(x, 0, -z), V(-2 * x, 0, 0), V(0, y, 0), V(0, 0, -1), 3); cara(V(-x, 0, -z), V(0, 0, 2 * z), V(0, y, 0), V(-1, 0, 0), 3)
  return { cap, carton, tapa, cinta, tr }
}

export function Regalo() {
  const raiz = useRef<THREE.Group>(null), cuerpo = useRef<THREE.Group>(null), t1 = useRef<THREE.Mesh>(null), t2 = useRef<THREE.Mesh>(null), moño = useRef<THREE.Mesh>(null)
  const capas = useRef<(THREE.Mesh | null)[]>([])
  const geo = useMemo(geometrias, [])
  const mat = useMemo(() => ({
    papel: papeles.map((p, i) => pixelMaterial({ tonos: [CARTON], parte: 200 + i, grupo: G.regalo, define: 'PAPEL', calco: { tex: p.t, rect: [0, 0, 1, 1], cara: 5, pal: 9 } })),
    carton: pixelMaterial({ tonos: [CARTON, ['#fff6d8', '#e0c69a', '#a98a66', '#a8744a'], ['#a8744a', '#8e5b3b', '#663f2c', '#8e5b3b']], parte: 198, grupo: G.regalo }),
    cinta: pixelMaterial({ tonos: [CINTA, ['#f0c04a', '#d08f35', '#8e4f24', '#c98a34']], parte: 210, grupo: G.regalo }),
    trizo: geo.tr.map((_, i) => pixelMaterial({ tonos: [CARTON], parte: 212 + i, grupo: G.regalo, define: 'PAPEL', lado: THREE.DoubleSide, calco: { tex: papeles[0].t, rect: [0, 0, 1, 1], cara: 5, pal: 9 } })),
  }), [geo])
  useEffect(() => {
    regalo.obj = cuerpo.current; raiz.current!.traverse(o => { if ((o as THREE.Mesh).isMesh) o.layers.enable(CAPA.sombra) })
    const f = (dt: number) => {
      const r = regalo; raiz.current!.visible = r.visible; if (!r.visible) return
      const c = cuerpo.current!; c.rotation.set(r.giro.x, r.giro.y, r.giro.z); c.position.y = r.alto; const a = r.aplasta; c.scale.set(1 + a * 0.5, 1 - a, 1 + a * 0.5)
      mat.papel.forEach((m, i) => { const k = capas.current[i]!; k.visible = i >= r.capa && i <= r.capa + 1; m.uniforms.uRasga.value = i === r.capa ? r.rasga : 0 })
      moño.current!.visible = r.cinta < 1; mat.cinta.uniforms.uDisuelve.value = r.cinta
      t1.current!.rotation.z = r.tapas * 2.5; t2.current!.rotation.z = -r.tapas * 2.5
      mat.carton.uniforms.uDisuelve.value = r.disuelve; c.visible = r.disuelve < 1
      for (const t of trizos) if (t.vivo) {
        t.t += dt; t.v.y -= 30 * dt; t.v.multiplyScalar(1 - 1.4 * dt); t.m.position.addScaledVector(t.v, dt)
        if (t.m.position.y > t.piso + 0.6) { t.m.rotation.x += t.w.x * dt; t.m.rotation.y += t.w.y * dt; t.m.rotation.z += t.w.z * dt }
        else { t.v.multiplyScalar(0.7); t.m.position.y = Math.max(t.piso + 0.4, t.m.position.y) }
        const f = Math.max(0, (t.t - 1.3) / 0.7); (t.m.material as PixelMat).uniforms.uDisuelve.value = f
        if (f >= 1) { t.vivo = false; t.m.visible = false }
      }
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [mat])
  return (
    <group ref={raiz}>
      <group ref={cuerpo}>
        {geo.cap.map((g, i) => <mesh key={i} ref={m => { capas.current[i] = m }} geometry={g} material={mat.papel[i]} frustumCulled={false} />)}
        <mesh geometry={geo.carton} material={mat.carton} />
        <mesh ref={t1} geometry={geo.tapa} material={mat.carton} position={[-CAJA.x, CAJA.y - 0.16, 0]} />
        <mesh ref={t2} geometry={geo.tapa} material={mat.carton} position={[CAJA.x, CAJA.y - 0.16, 0]} scale={[-1, 1, 1]} />
        <mesh ref={moño} geometry={geo.cinta} material={mat.cinta} />
        <Cortacarton alto={CAJA.y - 0.03} largo={CAJA.z} />
      </group>
      {geo.tr.map((t, i) => <mesh key={i} geometry={t.g} material={mat.trizo[i]} visible={false} userData={{ centro: t.c, n: t.n }} frustumCulled={false}
        ref={m => { if (m && !trizos.some(k => k.m === m)) trizos.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), piso: 0, vivo: false, t: 0 }) }} />)}
    </group>
  )
}
export function reiniciaRegalo() { gsap.killTweensOf(regalo); Object.assign(regalo, { visible: true, alto: 0, aplasta: 0, capa: 0, rasga: 0, cinta: 0, tapas: 0, disuelve: 0 }); regalo.giro.set(0, 0, 0); trizos.forEach(t => { t.vivo = false; t.m.visible = false }) }
