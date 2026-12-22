import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Tono } from '../config'
import { CAPA, G, pixelMaterial } from '../engine/pixelMaterial'
import { pose, vivas } from '../engine/poses'
import { geometria } from '../models/consola'
import { cil, cilY, esfera, une, type Trozo } from '../models/geo'
import type { PiezaId } from '../parts'
import { motor } from './Director'
import { SUELO_Y } from './flora'

/* ---- Cinta del cable plano: se dobla entre la placa principal y su enchufe ---- */
const TR = 16
const A = new THREE.Vector3(), B = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion()
export const cable = { gris: 0 }
export function Cable() {
  const m = useRef<THREE.Mesh>(null)
  const [g, mat] = useMemo(() => {
    const g = new THREE.BufferGeometry(), n = TR * 3 * 6
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute('aPal', new THREE.BufferAttribute(new Float32Array(n), 1)); const s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = Math.floor(i / 6) % 3; g.setAttribute('aSub', new THREE.BufferAttribute(s, 1))
    const t: Tono = ['#ffd45c', '#e0a02f', '#97622a', '#b07526']
    return [g, pixelMaterial({ tonos: [t], parte: 60, grupo: G.consola, lado: THREE.DoubleSide })]
  }, [])
  useEffect(() => {
    m.current!.layers.enable(CAPA.sombra)
    const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), t0 = new THREE.Vector3(), t1 = new THREE.Vector3(), c0 = new THREE.Vector3(), c1 = new THREE.Vector3(), w0 = new THREE.Vector3(), w1 = new THREE.Vector3(), l = new THREE.Vector3(), c = new THREE.Vector3(), w = new THREE.Vector3()
    const pts = Array.from({ length: TR + 1 }, () => [0, 1, 2, 3].map(() => new THREE.Vector3()))
    const f = () => {
      const a = vivas.placaPrincipal, b = vivas.cable; const vis = a.visible && b.visible && a.escala > 0.4; m.current!.visible = vis; if (!vis) return
      const e = a.obj?.scale.x ?? 1
      pose('placaPrincipal', A, QA); pose('cable', B, QB); mat.uniforms.uGris.value = cable.gris
      p0.set(-3.3, -0.85, 0.2).multiplyScalar(e).applyQuaternion(QA).add(A); p1.set(0, 0, -0.1).multiplyScalar(e).applyQuaternion(QB).add(B)
      const d = p0.distanceTo(p1), k = Math.min(3.2, d * 0.45 + 0.25)
      t0.set(-0.45, 0, 1).normalize().applyQuaternion(QA); t1.set(-0.45, 0, -1).normalize().applyQuaternion(QB)
      c0.copy(p0).addScaledVector(t0, k); c1.copy(p1).addScaledVector(t1, k)
      w0.set(0, 0.68 * e, 0).applyQuaternion(QA); w1.set(0, 0.68 * e, 0).applyQuaternion(QB)
      for (let i = 0; i <= TR; i++) {
        const t = i / TR, u = 1 - t
        c.set(0, 0, 0).addScaledVector(p0, u * u * u).addScaledVector(c0, 3 * u * u * t).addScaledVector(c1, 3 * u * t * t).addScaledVector(p1, t * t * t); w.lerpVectors(w0, w1, t)
        for (let j = 0; j < 4; j++) pts[i][j].copy(c).addScaledVector(w, -1 + (j * 2) / 3)
      }
      const P = g.attributes.position as THREE.BufferAttribute; let n = 0
      const pon = (v: THREE.Vector3) => { P.setXYZ(n++, v.x, v.y, v.z) }
      for (let i = 0; i < TR; i++) for (let j = 0; j < 3; j++) { pon(pts[i][j]); pon(pts[i + 1][j]); pon(pts[i][j + 1]); pon(pts[i + 1][j]); pon(pts[i + 1][j + 1]); pon(pts[i][j + 1]) }
      P.needsUpdate = true; g.computeVertexNormals(); void l
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [g, mat])
  return <mesh ref={m} geometry={g} material={mat} frustumCulled={false} />
}

/* ---- Siluetas que marcan dónde va cada pieza ---- */
export const siluetas: { lista: PiezaId[]; pose: (id: PiezaId, p: THREE.Vector3, q: THREE.Quaternion) => void; fuerte: PiezaId | null } = { lista: [], pose: () => {}, fuerte: null }
export function Siluetas() {
  const r = useRef<(THREE.Mesh | null)[]>([])
  const mats = useMemo(() => Array.from({ length: 6 }, (_, i) => pixelMaterial({ tonos: Array.from({ length: 6 }, () => ['#fff0a0', '#fff0a0', '#ffd45c', '#37b3b8'] as Tono), parte: 120 + i, grupo: G.fantasma })), [])
  useEffect(() => {
    r.current.forEach(m => m?.layers.set(CAPA.translucida))
    const f = () => r.current.forEach((m, i) => {
      if (!m) return; const id = siluetas.lista[i]; m.visible = !!id; if (!id) return
      m.geometry = geometria(id); siluetas.pose(id, m.position, m.quaternion)
    })
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [])
  return <>{mats.map((m, i) => <mesh key={i} ref={k => { r.current[i] = k }} material={m} geometry={geometria('tp1')} frustumCulled={false} />)}</>
}

/* ---- Destornillador ---- */
export const herramienta: { id: PiezaId | null; alza: number } = { id: null, alza: 0 }
export function Destornillador() {
  const m = useRef<THREE.Mesh>(null)
  const [g, mat] = useMemo(() => [une([
    { g: cil(0, 0, 0.1, -2.7, -0.1, 0.13, 7), pal: 1, sub: 0 }, { g: cil(0, 0, 0.3, -3.2, -2.6, 0.22, 8), pal: 1, sub: 1 }, { g: cil(0, 0, 0.62, -6.4, -3.1, 0.5, 6), pal: 0, sub: 2 }, { g: cil(0, 0, 0.4, -6.75, -6.35, 0.62, 6), pal: 2, sub: 3 },
  ]), pixelMaterial({ tonos: [['#ff9142', '#d95a2b', '#8f2f2c', '#8f2f2c'], ['#eef4f2', '#a3b7bd', '#5c6f80', '#46566a'], ['#ffd45c', '#dc9a2c', '#8a5a22', '#8a5a22']], parte: 140, grupo: G.consola })], [])
  useEffect(() => {
    m.current!.layers.enable(CAPA.sombra); const v = new THREE.Vector3()
    const f = () => { const o = m.current!; o.visible = !!herramienta.id; if (!herramienta.id) return; pose(herramienta.id, o.position, o.quaternion); o.position.add(v.set(0, 0, -herramienta.alza).applyQuaternion(o.quaternion)) }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [])
  return <mesh ref={m} geometry={g} material={mat} frustumCulled={false} />
}

/* ---- Tuerca, un monito del monte con lupa de relojero ---- */
export const tuerca = { x: -21.9, y: 1.9, z: -3.6, salto: 0, visible: true, habla: false }
export function Tuerca() {
  const r = useRef<THREE.Group>(null), parp = useRef<THREE.Mesh>(null)
  const { g, ojos, mat } = useMemo(() => {
    // mira hacia +z; pal 0 pelaje, 1 claro, 2 oscuro, 3 rosado, 4 metal
    const t: Trozo[] = []; const add = (pal: number, sub: number, ...k: THREE.BufferGeometry[]) => k.forEach(q => t.push({ g: q, pal, sub }))
    add(0, 0, esfera(0, 1.5, 0, 1.35, 1.12, 14, 10)); add(1, 1, esfera(0, 1.35, 0.42, 1.05, 1.1, 12, 8))
    add(0, 2, esfera(0, 3.55, 0.15, 1.3, 0.9, 16, 10)); add(1, 3, esfera(0, 3.2, 0.95, 0.62, 0.78, 10, 7))
    for (const s of [-1, 1]) { add(0, 4, esfera(s * 1.08, 4.5, -0.1, 0.52, 1, 10, 7)); add(3, 5, esfera(s * 1.1, 4.5, 0.18, 0.32, 1, 9, 6)); add(2, 6, esfera(s * 0.55, 3.72, 0.98, 0.44, 1.05, 10, 7)); add(0, 7, esfera(s * 1.2, 1.9, 0.75, 0.42, 0.8, 8, 6)); add(1, 8, esfera(s * 0.7, 0.25, 0.8, 0.5, 0.6, 8, 5)) }
    add(3, 9, esfera(0, 3.42, 1.55, 0.2, 0.8, 7, 5))
    for (let i = 0; i < 7; i++) add(i % 2 ? 0 : 2, 10 + i, esfera(1.2 + Math.sin(i * 0.55) * 1.1, 0.5 + i * 0.42, -0.9 - Math.cos(i * 0.5) * 0.4, 0.5 - i * 0.035, 1, 8, 6))
    const banda = cilY(0, 0.12, 1.24, 4.02, 4.3, 1.14, 16); add(4, 20, banda)
    const lupa = cil(0.55, 3.72, 0.5, 1.2, 1.75, 0.62, 12); add(4, 21, lupa); add(5, 22, cil(0.55, 3.72, 0.44, 1.72, 1.78, 0.44, 12))
    const tonos: Tono[] = [['#c9dc55', '#9fbd33', '#5f8a26', '#12380f'], ['#fbfbd8', '#dbe69a', '#a5bd58', '#7f9e3a'], ['#30612e', '#23502a', '#173d1e', '#12380f'], ['#ffb0c4', '#d9728f', '#9a4a63', '#7a3a50'], ['#ffd45c', '#d99a2f', '#8a5a22', '#6f4519'], ['#dff7ff', '#a4dcea', '#5fa8c4', '#3f7f9c']]
    const ojos = une([{ g: esfera(-0.5, 3.86, 1.36, 0.14, 1, 6, 5), pal: 1, sub: 30 }])
    return { g: une(t), ojos, mat: pixelMaterial({ tonos, parte: 14, grupo: G.planta }) }
  }, [])
  useEffect(() => {
    r.current!.traverse(o => { if ((o as THREE.Mesh).isMesh) o.layers.enable(CAPA.sombra) })
    const f = (_: number, t: number) => {
      const o = r.current!; o.visible = tuerca.visible; const paso = Math.floor(t * 12)
      const b = tuerca.habla ? Math.abs(Math.sin(paso * 0.9)) * 0.18 : Math.floor(t * 1.2) % 2 * 0.08
      o.position.set(tuerca.x, SUELO_Y + tuerca.y + b + tuerca.salto, tuerca.z); parp.current!.visible = Math.floor(t * 6) % 23 !== 0
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [])
  return <group ref={r} rotation={[0, Math.PI / 4, 0]}><mesh geometry={g} material={mat} /><mesh ref={parp} geometry={ojos} material={mat} /></group>
}
