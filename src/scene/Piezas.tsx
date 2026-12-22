import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { CAPA, G, pixelMaterial, tonos, type PixelMat } from '../engine/pixelMaterial'
import { vivas } from '../engine/poses'
import { etiquetaCalco, nombreCalco, pintaEtiqueta, pistas } from '../models/calcos'
import { geometria, LINEAS } from '../models/consola'
import { pantallaCalco } from '../models/pantalla'
import { PIEZA, PIEZAS, type PiezaId } from '../parts'
import { useStore } from '../store'
import { tonoCartucho, tonosDe, translucida, type Diseno } from '../tonos'
import { une } from '../models/geo'
import type { Tono } from '../config'

export const materiales: Partial<Record<PiezaId, PixelMat>> = {}
const CARCASA: Partial<Record<PiezaId, 'frente' | 'atras' | 'tapa'>> = { carcasaFrontal: 'frente', carcasaTrasera: 'atras', tapa: 'tapa' }
const PISTAS = { placaFrontal: pistas(82, 138, 77, 44), placaPrincipal: pistas(80, 76, 1234, 26) }

export function materialPieza(id: PiezaId, d: Diseno, parte: number) {
  const f = PIEZA[id].final, l = LINEAS[id]
  const seg = l?.seg.map(([a, b, c, e]) => [a - f[0], b - f[1], c - f[0], e - f[1]])
  const calco =
    id === 'pantalla' ? { tex: pantallaCalco.t, rect: [0, 0.02, 5.12, 4.608] as [number, number, number, number], cara: 1, pal: 0, luz: true }
    : id === 'carcasaFrontal' ? { tex: nombreCalco.t, rect: [0.13, -0.4, 7.73, 1.127] as [number, number, number, number], cara: 1, pal: 0, suave: true }
    : id === 'cartucho' ? { tex: etiquetaCalco.t, rect: [0, -0.2, 4.3, 3.3] as [number, number, number, number], cara: -1, pal: 1 }
    : id === 'placaFrontal' ? { tex: PISTAS.placaFrontal, rect: [0, 0, 8.2, 13.8] as [number, number, number, number], cara: 0, pal: 0 }
    : id === 'placaPrincipal' ? { tex: PISTAS.placaPrincipal, rect: [0, 0.1, 8, 7.6] as [number, number, number, number], cara: 0, pal: 0 }
    : undefined
  return pixelMaterial({ tonos: tonosDe(id, d), parte, grupo: G.consola, segmentos: seg, segCara: l?.cara, segOscuro: l?.oscuro, calco })
}

function useGeometria(id: PiezaId) {
  return useMemo(() => geometria(id), [id])
}

function Pieza({ id, i }: { id: PiezaId; i: number }) {
  const g = useGeometria(id)
  return <Cuerpo id={id} i={i} g={g} />
}
/** Modelo hecho en Blender: mismas coordenadas de la consola, un solo color por pieza. */
function PiezaGLB({ id, i, url }: { id: PiezaId; i: number; url: string }) {
  const { scene } = useGLTF(url)
  const g = useMemo(() => {
    const t: { g: THREE.BufferGeometry }[] = []
    scene.updateMatrixWorld(true)
    scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) t.push({ g: m.geometry.clone().applyMatrix4(m.matrixWorld) }) })
    return une(t, PIEZA[id].final)
  }, [scene, id])
  return <Cuerpo id={id} i={i} g={g} />
}

function Cuerpo({ id, i, g }: { id: PiezaId; i: number; g: THREE.BufferGeometry }) {
  const grupo = useRef<THREE.Group>(null), fuera = useRef<THREE.Mesh>(null), dentro = useRef<THREE.Mesh>(null)
  const diseno = useStore(s => s.diseno)
  const [mat, matDentro] = useMemo(() => {
    const m = materialPieza(id, useStore.getState().diseno, i + 20)
    const n = pixelMaterial({ tonos: [], parte: i + 20, grupo: G.consola, define: 'INTERIOR' })
    return [m, n]
  }, [id, i])
  useEffect(() => { vivas[id].obj = grupo.current; materiales[id] = mat; return () => { vivas[id].obj = null } }, [id, mat])
  useEffect(() => {
    const t = tonosDe(id, diseno); tonos(mat, t)
    const c = CARCASA[id], tr = !!c && translucida(diseno, c)
    const o = fuera.current!, n = dentro.current!
    o.layers.set(tr ? CAPA.translucida : CAPA.opaca)
    if (!tr) o.layers.enable(CAPA.sombra)
    mat.uniforms.uOpaco.value = tr ? (diseno.frente === 'transparente' || diseno.atras === 'transparente' ? 0.4 : 0.5) : 1
    n.visible = tr
    if (tr) tonos(matDentro, t.map((k, j) => (j === 2 ? [t[0][2], t[0][2], t[0][2], t[0][2]] : [k[1], k[2], k[2], k[2]]) as Tono))
  }, [diseno, id, mat, matDentro])
  return (
    <group ref={grupo} matrixAutoUpdate={true} userData={{ pieza: id }}>
      <mesh ref={fuera} geometry={g} material={mat} frustumCulled={false} />
      <mesh ref={dentro} geometry={g} material={matDentro} frustumCulled={false} />
    </group>
  )
}

export function Piezas() {
  const diseno = useStore(s => s.diseno), etiqueta = useStore(s => s.etiqueta), limpio = useStore(s => s.limpio), etapa = useStore(s => s.etapa)
  const tono = tonoCartucho(diseno)
  useEffect(() => { pintaEtiqueta(etiqueta, tono, etapa === 'armar' && !limpio ? 1 : 0) }, [etiqueta, tono, limpio, etapa])
  return <>{PIEZAS.map((p, i) => p.glb ? <PiezaGLB key={p.id} id={p.id} i={i} url={p.glb} /> : <Pieza key={p.id} id={p.id} i={i} />)}</>
}
