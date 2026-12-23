import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { G, pixelMaterial } from '../engine/pixelMaterial'
import { caja, ext, poli, rr, une } from '../models/geo'
import { motor } from './Director'

/* El cortacartón vive dentro de la caja: sus coordenadas son las de ella. La punta es el origen,
   el mango sale hacia +X y el filo mira hacia -Y. La hoja entra y sale con el botón. */
export const cuchillo = { visible: false, p: new THREE.Vector3(), q: new THREE.Quaternion(), /** 0 guardada, 1 afuera. */ hoja: 0, /** Tramos de cinta ya cortados. */ tramos: [] as boolean[], guia: false }
export const TRAMOS = 24

export function Cortacarton({ alto, largo }: { alto: number; largo: number }) {
  const raiz = useRef<THREE.Group>(null), hoja = useRef<THREE.Mesh>(null), tajos = useRef<(THREE.Mesh | null)[]>([]), puntos = useRef<(THREE.Mesh | null)[]>([])
  const [mango, filo, tajo, punto, mat, mt, mp] = useMemo(() => {
    const L = (2 * largo) / TRAMOS, trozo = (a: number, b: number) => ext(poli([[a, 0], [b, 0], [b + 0.42, 0.82], [a + 0.42, 0.82]]), -0.07, 0.07)
    return [
      une([ // cuerpo amarillo, punta y tope de metal, estrías para agarrarlo
        { g: ext(rr(2.3, -0.3, 8.3, 1.15, [0.2, 0.2, 0.5, 0.5]), -0.4, 0.4), pal: 0, sub: 0 }, { g: ext(poli([[1.7, -0.12], [2.6, -0.24], [2.6, 1.06], [1.95, 0.96]]), -0.24, 0.24), pal: 1, sub: 1 },
        ...[3.1, 3.55, 4].map(a => ({ g: caja(a, -0.36, -0.44, a + 0.2, 0.2, 0.44), pal: 2, sub: 2 })), { g: caja(4.7, 0.66, -0.43, 7.4, 0.96, 0.43), pal: 2, sub: 3 }, { g: ext(rr(7.7, -0.34, 8.6, 1.19, 0.3), -0.44, 0.44), pal: 2, sub: 4 },
      ]),
      une([{ g: trozo(0, 0.75), pal: 1, sub: 5 }, { g: trozo(0.75, 1.5), pal: 1, sub: 6 }, { g: trozo(1.5, 2.6), pal: 1, sub: 7 }, { g: caja(5, 0.6, -0.5, 5.7, 1.45, 0.5), pal: 3, sub: 8 }]),
      une([{ g: caja(-0.17, alto - 0.1, -L / 2 - 0.02, 0.17, alto + 0.03, L / 2 + 0.02) }]), une([{ g: caja(-0.15, alto - 0.05, -L * 0.36, 0.15, alto + 0.02, L * 0.36) }]),
      pixelMaterial({ tonos: [['#ffe04f', '#e0a42c', '#946024', '#b88328'], ['#f4fafa', '#a9bcc4', '#5c6f80', '#46566a'], ['#4b5358', '#32383f', '#1f232c', '#232833'], ['#ff6b5c', '#c93648', '#7f1f3c', '#8f1f4e']], parte: 143, grupo: G.consola }),
      pixelMaterial({ tonos: [['#5b3524', '#4a2a1d', '#3a2017', '#3a2017']], parte: 199, grupo: G.regalo }), pixelMaterial({ tonos: [['#e8425a', '#e8425a', '#c02a4a', '#e8425a']], parte: 197, grupo: G.regalo }),
    ]
  }, [alto, largo])
  useEffect(() => {
    const f = (_: number, t: number) => {
      const c = cuchillo, r = raiz.current!; r.visible = c.visible; r.position.copy(c.p); r.quaternion.copy(c.q); hoja.current!.position.x = (1 - c.hoja) * 1.75
      // la línea de puntos corre hacia la derecha, que es para donde sale más fácil
      for (let i = 0; i < TRAMOS; i++) { tajos.current[i]!.visible = !!c.tramos[i]; puntos.current[i]!.visible = c.guia && !c.tramos[i] && (i + Math.floor(t * 7)) % 4 < 2 }
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [])
  const z = (i: number) => -largo + ((i + 0.5) * 2 * largo) / TRAMOS
  return <>
    <group ref={raiz}><mesh geometry={mango} material={mat} frustumCulled={false} /><mesh ref={hoja} geometry={filo} material={mat} frustumCulled={false} /></group>
    {Array.from({ length: TRAMOS }, (_, i) => <mesh key={'t' + i} ref={m => { tajos.current[i] = m }} geometry={tajo} material={mt} position={[0, 0, z(i)]} visible={false} />)}
    {Array.from({ length: TRAMOS }, (_, i) => <mesh key={'p' + i} ref={m => { puntos.current[i] = m }} geometry={punto} material={mp} position={[0, 0, z(i)]} visible={false} />)}
  </>
}
