import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { CAPA, G, pixelMaterial, tonos, type PixelMat } from '../engine/pixelMaterial'
import { vivas } from '../engine/poses'
import { etiquetas, nombreCalco, pintaEtiqueta, pistas } from '../models/calcos'
import { geometria, LINEAS } from '../models/consola'
import { pantallaCalco } from '../models/pantalla'
import { laminaDe } from '../models/stickers'
import { PIEZA, PIEZAS, type PiezaId } from '../parts'
import { useStore } from '../store'
import { ranuraDe, tonoCartucho, tonosDe, translucida, type Diseno } from '../tonos'
import { une } from '../models/geo'
import type { Tono } from '../config'

export const materiales: Partial<Record<PiezaId, PixelMat>> = {}
const PISTAS = { placaFrontal: pistas(82, 138, 77, 44), placaPrincipal: pistas(80, 76, 1234, 26) }

export function materialPieza(id: PiezaId, d: Diseno, parte: number) {
  const f = PIEZA[id].final, l = LINEAS[id]
  const seg = l?.seg.map(([a, b, c, e]) => [a - f[0], b - f[1], c - f[0], e - f[1]])
  const calco =
    id === 'pantalla' ? { tex: pantallaCalco.t, rect: [0, 0.02, 5.12, 4.608] as [number, number, number, number], cara: 1, pal: 0, luz: true }
    : id === 'carcasaFrontal' ? { tex: nombreCalco.t, rect: [0.13, -0.4, 7.73, 1.127] as [number, number, number, number], cara: 1, pal: 0, suave: true }
    : id === 'cartucho' || id === 'cartucho2' ? { tex: etiquetas[id].t, rect: [0, -0.2, 4.3, 3.3] as [number, number, number, number], cara: -1, pal: 1 }
    : id === 'placaFrontal' ? { tex: PISTAS.placaFrontal, rect: [0, 0, 8.2, 13.8] as [number, number, number, number], cara: 0, pal: 0 }
    : id === 'placaPrincipal' ? { tex: PISTAS.placaPrincipal, rect: [0, 0.1, 8, 7.6] as [number, number, number, number], cara: 0, pal: 0 }
    : undefined
  const lam = laminaDe(id)
  return pixelMaterial({ tonos: tonosDe(id, d), pega: lam ? { tex: lam.t, cara: lam.cara, c: f } : undefined, parte, grupo: G.consola, segmentos: seg, segCara: l?.cara, segOscuro: l?.oscuro, calco })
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
    const tr = translucida(id, diseno), o = fuera.current!, n = dentro.current!, r = ranuraDe(id)
    o.layers.set(tr ? CAPA.translucida : CAPA.opaca); if (!tr) o.layers.enable(CAPA.sombra)
    // las piezas chicas tapan un poco más: con pocos pixeles, medio tramado se pierde
    mat.uniforms.uOpaco.value = !tr ? 1 : r && diseno[r] === 'cristal*' ? 0.36 : id.startsWith('carcasa') || id === 'tapa' ? 0.5 : 0.56
    n.visible = tr
    if (tr) tonos(matDentro, t.map((k, j) => (j === 2 && id === 'carcasaFrontal' ? [t[0][2], t[0][2], t[0][2], t[0][2]] : [k[1], k[2], k[2], k[2]]) as Tono))
  }, [diseno, id, mat, matDentro])
  return (
    <group ref={grupo} matrixAutoUpdate={true} userData={{ pieza: id }}>
      <mesh ref={fuera} geometry={g} material={mat} frustumCulled={false} />
      <mesh ref={dentro} geometry={g} material={matDentro} frustumCulled={false} />
    </group>
  )
}

export function Piezas() {
  const diseno = useStore(s => s.diseno), limpios = useStore(s => s.limpios), etapa = useStore(s => s.etapa)
  useEffect(() => { for (const c of ['cartucho', 'cartucho2'] as const) pintaEtiqueta(c, tonoCartucho(diseno, c), etapa === 'armar' && !limpios.includes(c) ? 1 : 0) }, [diseno, limpios, etapa])
  return <>{PIEZAS.map((p, i) => p.glb ? <PiezaGLB key={p.id} id={p.id} i={i} url={p.glb} /> : <Pieza key={p.id} id={p.id} i={i} />)}</>
}
