import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { DIFICULTAD as D, type Tono } from '../config'
import { CAPA, G, pixelMaterial } from '../engine/pixelMaterial'
import { pose, vivas } from '../engine/poses'
import { geometria } from '../models/consola'
import { hazGato } from '../models/gato'
import { caja, cil, ext, poli, rr, une, type Trozo } from '../models/geo'
import type { PiezaId } from '../parts'
import { motor } from './Director'
import { SUELO_Y } from './flora'
import { mundo } from './Mundo'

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
  const mats = useMemo(() => Array.from({ length: 10 }, (_, i) => pixelMaterial({ tonos: Array.from({ length: 6 }, () => ['#fff0a0', '#fff0a0', '#ffd45c', '#37b3b8'] as Tono), parte: 120 + i, grupo: G.fantasma })), [])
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

/* ---- Destornillador: descansa en la mesa hasta que alguien lo toma ---- */
const ACOSTADO = { p: new THREE.Vector3(-13.2, 0.68, 8.2), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)) }
export const herramienta = {
  visible: true, modo: 'mesa' as 'mesa' | 'mano' | 'puesta', id: null as PiezaId | null, alza: 0, giro: 0,
  p: ACOSTADO.p.clone(), q: ACOSTADO.q.clone(), casa: ACOSTADO,
  /** Hacia dónde gira la guía: 1 aprieta, -1 suelta, 0 sin guía. */ guia: 0,
}
const LARGO = 6.75
/** Extremos del destornillador en el mundo: punta y mango. */
export function puntas(a: THREE.Vector3, b: THREE.Vector3) { a.copy(herramienta.p); b.set(0, 0, -LARGO).applyQuaternion(herramienta.q).add(herramienta.p) }
export function Destornillador() {
  const m = useRef<THREE.Mesh>(null), aro = useRef<THREE.Mesh>(null)
  const [g, mat, ga, ma] = useMemo(() => {
    const tiras = Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return { g: cil(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.13, -6.1, -3.4, 0.13, 5), pal: 3, sub: 4 } })
    const arco = (d: number): Trozo[] => { // media vuelta de flecha, acostada alrededor del tornillo
      const n = 7, t: Trozo[] = []
      for (let i = 0; i < n; i++) { const b = d + 0.35 + (i / n) * 2.1, e = b + (2.1 / n) * 1.02, R = 1.9, r = 1.5; t.push({ g: ext(poli([[Math.cos(b) * r, Math.sin(b) * r], [Math.cos(b) * R, Math.sin(b) * R], [Math.cos(e) * R, Math.sin(e) * R], [Math.cos(e) * r, Math.sin(e) * r]]), -0.06, 0.06), pal: 0, sub: 0 }) }
      const f = d + 0.35, k = f - 0.5; t.push({ g: ext(poli([[Math.cos(f) * 1.1, Math.sin(f) * 1.1], [Math.cos(k) * 1.75, Math.sin(k) * 1.75], [Math.cos(f) * 2.3, Math.sin(f) * 2.3]]), -0.06, 0.06), pal: 0, sub: 0 }); return t
    }
    return [une([{ g: cil(0, 0, 0.1, -2.7, -0.1, 0.13, 7), pal: 1, sub: 0 }, { g: cil(0, 0, 0.3, -3.2, -2.6, 0.22, 8), pal: 1, sub: 1 }, { g: cil(0, 0, 0.6, -6.4, -3.1, 0.5, 12), pal: 0, sub: 2 }, ...tiras, { g: cil(0, 0, 0.4, -6.75, -6.35, 0.6, 12), pal: 2, sub: 3 }]),
      pixelMaterial({ tonos: [['#ff9142', '#d95a2b', '#8f2f2c', '#8f2f2c'], ['#eef4f2', '#a3b7bd', '#5c6f80', '#46566a'], ['#ffd45c', '#dc9a2c', '#8a5a22', '#8a5a22'], ['#ffc06a', '#f07a36', '#a83c2c', '#a83c2c']], parte: 140, grupo: G.consola }),
      une([...arco(0), ...arco(Math.PI)]), pixelMaterial({ tonos: [['#ffffff', '#fff0a0', '#ffd45c', '#d99a2f']], parte: 141, grupo: G.consola, lado: THREE.DoubleSide })]
  }, [])
  useEffect(() => {
    m.current!.layers.enable(CAPA.sombra); const v = new THREE.Vector3(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1)
    const f = (_: number, t: number) => {
      const o = m.current!, h = herramienta, a = aro.current!; o.visible = h.visible; a.visible = h.visible && h.modo === 'puesta' && h.guia !== 0
      if (h.modo === 'puesta' && h.id) { pose(h.id, h.p, h.q); h.p.add(v.set(0, 0, -h.alza).applyQuaternion(h.q)); h.q.multiply(q.setFromAxisAngle(z, -h.giro)) }
      o.position.copy(h.p); o.quaternion.copy(h.q)
      if (a.visible) { pose(h.id!, a.position, a.quaternion); const m0 = vivas[h.id!].sale; a.quaternion.multiply(q.setFromAxisAngle(z, m0 * Math.PI * 2 * D.vueltasTornillo + Math.floor(t * 12) * 0.12 * h.guia)); a.position.add(v.set(0, 0, -1.1).applyQuaternion(a.quaternion)); a.scale.set(1, h.guia > 0 ? -1 : 1, 1) }
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [])
  return <><mesh ref={m} geometry={g} material={mat} frustumCulled={false} /><mesh ref={aro} geometry={ga} material={ma} frustumCulled={false} /></>
}

/* ---- Flecha que marca una pieza ---- */
export const flecha: { id: PiezaId | null; alto: number; /** Acostada sobre la mesa, para la vista desde arriba. */ plana: boolean } = { id: null, alto: 1.6, plana: false }
export function Flecha() {
  const r = useRef<THREE.Mesh>(null)
  const [g, m] = useMemo(() => { const c = new THREE.ConeGeometry(0.75, 1.1, 4); c.rotateX(Math.PI); c.rotateY(Math.PI / 4); const n = c.toNonIndexed(); n.computeVertexNormals(); return [une([{ g: n }]), pixelMaterial({ tonos: [['#ffffff', '#fff0a0', '#ffd45c', '#d99a2f']], parte: 118, grupo: G.consola })] }, [])
  useEffect(() => {
    const b = new THREE.Box3(), f = (_: number, t: number) => {
      const o = r.current!, v = flecha.id && vivas[flecha.id].obj; o.visible = !!v && v.visible; if (!o.visible || !flecha.id) return
      pose(flecha.id, A, QA); b.copy(geometria(flecha.id).boundingBox!); const e = vivas[flecha.id].escala, alto = Math.max(Math.abs(b.min.z), Math.abs(b.max.z)) * e
      const salta = (Math.floor(t * 4) % 2) * 0.35; if (flecha.plana) { o.rotation.set(-Math.PI / 2, 0, 0); o.position.set(A.x, A.y + 0.6, A.z - Math.max(Math.abs(b.min.y), Math.abs(b.max.y)) * e - 1 - salta) } else { o.rotation.set(0, 0, 0); o.position.set(A.x, A.y + alto + flecha.alto + salta, A.z) }
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [])
  return <mesh ref={r} geometry={g} material={m} frustumCulled={false} />
}

/* ---- La grúa que levanta las piezas para pintarlas ---- */
export const garra = { visible: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), /** 0 cerrada, 1 abierta. */ abre: 1 }
export function Garra() {
  const r = useRef<THREE.Group>(null), izq = useRef<THREE.Mesh>(null), der = useRef<THREE.Mesh>(null)
  const [cuerpo, dedo, mat] = useMemo(() => {
    // 0 amarillo de obra, 1 negro, 2 acero, 3 cable. El origen es la punta de la pinza.
    const t: Trozo[] = [{ g: caja(-0.09, 3, -0.09, 0.09, 60, 0.09), pal: 3, sub: 0 }, { g: caja(-1.15, 1.5, -0.5, 1.15, 2.5, 0.5), pal: 0, sub: 1 }, { g: cil(0, 2.85, 0.62, -0.3, 0.3, 0.62, 14), pal: 2, sub: 4 }, { g: cil(0, 2.85, 0.24, 0.3, 0.42, 0.24, 8), pal: 1, sub: 5 }]
    for (const x of [-0.75, 0, 0.75]) t.push({ g: ext(poli([[x - 0.34, 1.52], [x, 1.52], [x + 0.34, 2.48], [x, 2.48]]), 0.5, 0.56), pal: 1, sub: 2 })
    const d = une([{ g: ext(poli([[-0.24, 0.16], [0.3, 0.2], [0.72, -0.5], [0.56, -1.3], [-0.34, -1.95], [-0.5, -1.62], [0.16, -1.1], [0.24, -0.6], [-0.1, -0.16]]), -0.3, 0.3), pal: 2, sub: 3 }, { g: cil(0.04, 0.02, 0.2, 0.3, 0.42, 0.2, 8), pal: 1, sub: 5 }])
    return [une(t), d, pixelMaterial({ tonos: [['#ffd84a', '#e9a92c', '#a5661f', '#a5661f'], ['#2b3340', '#2b3340', '#1a202b', '#1a202b'], ['#eef4f2', '#a3b7bd', '#5c6f80', '#46566a'], ['#1f3a2a', '#1f3a2a', '#12380f', '#12380f']], parte: 143, grupo: G.consola, lado: THREE.DoubleSide })]
  }, [])
  useEffect(() => {
    r.current!.traverse(o => { if ((o as THREE.Mesh).isMesh) o.layers.enable(CAPA.sombra) })
    const f = () => { const o = r.current!; o.visible = garra.visible; o.position.copy(garra.p); o.quaternion.copy(garra.q); const a = 0.1 + garra.abre * 0.55; der.current!.rotation.z = a; izq.current!.rotation.z = -a }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [])
  return <group ref={r} visible={false}><mesh geometry={cuerpo} material={mat} frustumCulled={false} /><mesh ref={der} position={[0.8, 1.55, 0]} geometry={dedo} material={mat} frustumCulled={false} /><mesh ref={izq} position={[-0.8, 1.55, 0]} scale={[-1, 1, 1]} geometry={dedo} material={mat} frustumCulled={false} /></group>
}

/* ---- Tuerca, el gatito a cargo de la obra ---- */
export const EN_MESA = { x: -17.3, y: 3.5, z: 3.6, visible: true }
export const tuerca = { ...EN_MESA, salto: 0, habla: false, /** Punto que mira, en el mundo. */ mira: new THREE.Vector3(0, 0, 0), curioso: false }
const ROLLO: Tono = ['#a9d6a8', '#74ab84', '#3f7558', '#3f7558']
const TAM = 1.72
export function Tuerca() {
  const r = useRef<THREE.Group>(null), rollo = useRef<THREE.Mesh>(null), gato = useMemo(() => hazGato(), [])
  const [plano, matR] = useMemo(() => { // el plano verde donde está parado
    const t: Trozo[] = [], add = (pal: number, sub: number, g: THREE.BufferGeometry) => t.push({ g, pal, sub })
    const h = ext(rr(-3.1, -2.6, 3.1, 2.9, 0.1), 0, 0.12); h.rotateX(-Math.PI / 2); add(0, 60, h); const c = cil(0, 0, 0.72, -2.9, 2.9, 0.72, 14); c.rotateY(Math.PI / 2); c.translate(0, 0.72, 2.9); add(0, 61, c)
    for (const s of [-1, 1]) { const d = cil(0, 0, 0.48, -0.02, 0.02, 0.48, 10); d.rotateY(Math.PI / 2); d.translate(s * 2.91, 0.72, 2.9); add(1, 62, d) }
    for (const [a, b, c2, d] of [[-2.3, -1.9, -0.4, -1.75], [-2.3, -1.9, -2.15, 0.6], [0.6, -1.2, 2.2, -1.05], [0.6, -1.2, 0.75, 0.8]]) add(2, 63, caja(a, 0.11, b, c2, 0.15, d))
    return [une(t), pixelMaterial({ tonos: [ROLLO, ['#3f7558', '#3f7558', '#2d5a45', '#2d5a45'], ['#e6f7dc', '#c6e4c4', '#c6e4c4', '#c6e4c4']], parte: 13, grupo: G.mesa })]
  }, [])
  useEffect(() => {
    rollo.current!.layers.enable(CAPA.sombra)
    let yaw = 0, pit = 0, u = -1; const v = new THREE.Vector3()
    const f = (_: number, t: number) => {
      const o = r.current!, k = tuerca, paso = Math.floor(t * 12); o.visible = k.visible; o.position.set(k.x, SUELO_Y + k.y + k.salto, k.z)
      rollo.current!.visible = k.visible && mundo.mesa < 1; rollo.current!.position.set(k.x, 0, k.z); matR.uniforms.uDisuelve.value = mundo.mesa
      if (paso === u || !k.visible) return; u = paso // se mueve a 12 cuadros, como todo lo dibujado
      v.copy(k.mira).sub(o.position); const giro = Math.atan2(v.x, v.z) - Math.PI / 4, g = Math.atan2(Math.sin(giro), Math.cos(giro)), d = Math.hypot(v.x, v.z)
      const w = k.curioso ? 1 : 0.55, ty = Math.max(-0.95, Math.min(0.95, g)) * w, tp = -0.24 + Math.max(-0.22, Math.min(0.3, Math.atan2(4 - v.y, d) * 0.6)) * w; yaw += (ty - yaw) * 0.35; pit += (tp - pit) * 0.35
      const ladea = k.habla ? Math.sin(paso * 0.8) * 0.05 : (paso % 96) > 78 ? 0.16 : 0
      gato.anima(paso, Math.min(1, k.salto / 1.1), k.habla, yaw, pit + (k.habla ? Math.abs(Math.sin(paso * 0.9)) * 0.06 : 0), ladea)
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [gato, matR])
  return <>
    <group ref={r} name="tuerca" rotation={[0, Math.PI / 4, 0]} scale={TAM}><primitive object={gato.raiz} /></group>
    <mesh ref={rollo} geometry={plano} material={matR} position={[EN_MESA.x, 0, EN_MESA.z]} rotation={[0, Math.PI / 4, 0]} />
  </>
}
