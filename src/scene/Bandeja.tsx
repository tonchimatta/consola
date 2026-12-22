import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MUNDO, type Tono } from '../config'
import { CAPA, G, pixelMaterial } from '../engine/pixelMaterial'
import { ABAJO, ARRIBA } from '../engine/poses'
import { geometria } from '../models/consola'
import { caja, une, type Trozo } from '../models/geo'
import { RANURA } from '../parts'
import { bandeja, opcionActual } from '../stages/guion'
import { useStore } from '../store'
import { motor } from './Director'
import { materialPieza } from './Piezas'
import { rayo } from '../engine/camara'

const CW = 3.4, CH = 5
const forma = (n: number) => ({ c: n > 6 ? 5 : 3, f: Math.ceil(n / (n > 6 ? 5 : 3)) })
const lugar = (i: number, n: number) => { const { c, f } = forma(n); return new THREE.Vector3((i % c - (c - 1) / 2) * CW, 0, (Math.floor(i / c) - (f - 1) / 2) * CH) }

function geoBandeja(n: number) { // coordenadas acostadas: x, -z, y
  const { c, f } = forma(n), w = (c * CW) / 2, h = (f * CH) / 2, t: Trozo[] = [{ g: caja(-w - 0.3, -h - 0.3, 0, w + 0.3, h + 0.3, 0.16), pal: 2, sub: 0 }]
  const pared = (a: number, b: number, d: number, e: number, z = 0.85) => t.push({ g: caja(a, b, 0, d, e, z), pal: 0, sub: 1 })
  pared(-w - 0.35, -h - 0.35, w + 0.35, -h, 1); pared(-w - 0.35, h, w + 0.35, h + 0.35, 1); pared(-w - 0.35, -h, -w, h, 1); pared(w, -h, w + 0.35, h, 1)
  for (let i = 1; i < c; i++) t.push({ g: caja(-w + i * CW - 0.09, -h, 0, -w + i * CW + 0.09, h, 0.6), pal: 1, sub: 2 })
  for (let i = 1; i < f; i++) t.push({ g: caja(-w, -h + i * CH - 0.09, 0, w, -h + i * CH + 0.09, 0.6), pal: 1, sub: 2 })
  return une(t)
}
/** Índice de la opción bajo el puntero, o -1. */
export function celda(x: number, y: number): number {
  if (!bandeja.visible) return -1
  const n = RANURA[useStore.getState().ranura].opciones.length, r = new THREE.Raycaster(), p = new THREE.Vector3(); rayo(x, y, r)
  if (!r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(bandeja.pos.y + 0.7)), p)) return -1
  p.sub(bandeja.pos)
  for (let i = 0; i < n; i++) { const l = lugar(i, n); if (Math.abs(p.x - l.x) < CW / 2 && Math.abs(p.z - l.z) < CH / 2) return i }
  return -1
}

export function Bandeja() {
  const ranura = useStore(s => s.ranura), etapa = useStore(s => s.etapa)
  if (etapa !== 'elegir') return null
  return <Contenido key={ranura} />
}
function Contenido() {
  const g = useRef<THREE.Group>(null), sel = useRef<THREE.Mesh>(null), piezas = useRef<(THREE.Mesh | null)[]>([])
  const def = RANURA[useStore.getState().ranura]
  const { caja: geoC, matC, mats, flecha, matF, geo } = useMemo(() => {
    const d = useStore.getState().diseno
    const mats = def.opciones.map((o, i) => {
      const k = { ...d, [def.id]: o.id }; if (def.id === 'frente') k.frenteT = !!o.translucido; if (def.id === 'atras') k.atrasT = !!o.translucido
      const m = materialPieza(def.muestra, k, 100 + i); if (def.muestra === 'carcasaFrontal') m.uniforms.uCalcoOn.value = 0
      if (def.id === 'pantalla') { m.uniforms.uCalcoOn.value = 0 }
      const tr = !!o.translucido && (def.id === 'frente' || def.id === 'atras'); if (tr) m.uniforms.uOpaco.value = o.id === 'transparente' ? 0.5 : 0.7
      return { m, tr }
    })
    const co = new THREE.ConeGeometry(0.75, 1.1, 4); co.rotateX(Math.PI); co.rotateY(Math.PI / 4); co.computeVertexNormals(); const nf = co.toNonIndexed(); nf.computeVertexNormals()
    return { caja: geoBandeja(def.opciones.length), mats, geo: geometria(def.muestra), flecha: une([{ g: nf }]),
      matC: pixelMaterial({ tonos: [MUNDO.madera, MUNDO.maderaOscura, MUNDO.hojaOscura], parte: 90, grupo: G.mesa }),
      matF: pixelMaterial({ tonos: [['#ffffff', '#fff0a0', '#ffd45c', '#d99a2f'] as Tono], parte: 118, grupo: G.consola }) }
  }, [def])
  useEffect(() => {
    g.current!.traverse(o => { if ((o as THREE.Mesh).isMesh) o.layers.enable(CAPA.sombra) })
    piezas.current.forEach((m, i) => { if (m) { m.layers.set(mats[i].tr ? CAPA.translucida : CAPA.opaca); m.layers.enable(CAPA.sombra) } })
    const n = def.opciones.length, b = geo.boundingBox!, up = def.vista !== 'atras', piso = (up ? -b.min.z : b.max.z) * def.escala + 0.2, tope = (up ? b.max.z : -b.min.z) * def.escala + piso
    const f = (_: number, t: number) => {
      g.current!.visible = bandeja.visible; g.current!.position.copy(bandeja.pos); const s = opcionActual()
      piezas.current.forEach((m, i) => { if (!m) return; const l = lugar(i, n); m.position.set(l.x, piso + bandeja.salto[i].v + (bandeja.sobre === i ? 0.5 : 0), l.z) })
      const c = sel.current!; c.visible = s >= 0; if (s >= 0) { const l = lugar(s, n); c.position.set(l.x, tope + 1.5 + (Math.floor(t * 4) % 2) * 0.35 + bandeja.salto[s].v, l.z) }
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [def, geo, mats])
  return (
    <group ref={g}>
      <mesh geometry={geoC} material={matC} rotation={[-Math.PI / 2, 0, 0]} />
      {mats.map((m, i) => <mesh key={i} ref={k => { piezas.current[i] = k }} geometry={geo} material={m.m} quaternion={def.vista === 'atras' ? ABAJO : ARRIBA} scale={def.escala} frustumCulled={false} />)}
      <mesh ref={sel} geometry={flecha} material={matF} frustumCulled={false} />
    </group>
  )
}
