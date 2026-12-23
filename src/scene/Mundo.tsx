import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MUNDO } from '../config'
import { CAPA, G, pixelMaterial } from '../engine/pixelMaterial'
import { caja, cil, circulo, con, ext, gira, poli, rr, une, type Trozo } from '../models/geo'
import { mallaFlora, mallaSiluetas, MESA_X, MESA_Z, SUELO_Y, TONOS_FLORA } from './flora'
import { motor } from './Director'

/** Lo que cambia en la escena según la etapa. Las etapas lo animan con GSAP. */
export const mundo = { mesa: 0, /** Adornos del inicio: se van al sacar las piezas. */ adornos: 0, /** Bandejas de tornillos. */ bandejas: 1 }

export function Selva() {
  const [suelo, flora, sil, ms, mf, mz] = useMemo(() => {
    const p = new THREE.PlaneGeometry(320, 320); p.rotateX(-Math.PI / 2); p.translate(0, SUELO_Y, 0)
    return [une([{ g: p }]), mallaFlora(), mallaSiluetas(),
      pixelMaterial({ tonos: [MUNDO.hoja], parte: 1, grupo: G.suelo, define: 'SUELO' }),
      pixelMaterial({ tonos: TONOS_FLORA, parte: 4, grupo: G.planta, define: 'FLORA', lado: THREE.DoubleSide }),
      pixelMaterial({ tonos: [MUNDO.silueta], parte: 3, grupo: G.silueta, define: 'FLORA', lado: THREE.DoubleSide })]
  }, [])
  return <><mesh geometry={suelo} material={ms} frustumCulled={false} /><mesh geometry={flora} material={mf} frustumCulled={false} /><mesh geometry={sil} material={mz} frustumCulled={false} /></>
}

/* Mesa y herramientas: se dibujan en el plano xy y se acuestan (z hacia arriba). */
export function Mesa() {
  const g = useRef<THREE.Group>(null), rc = useRef<THREE.Mesh>(null), rb = useRef<THREE.Mesh>(null)
  const { tabla, tapete, cosas, ban, m1, m2, m3, m4 } = useMemo(() => {
    const X = MESA_X, Y = MESA_Z
    const tabla = une([
      { g: ext(rr(-X, -Y, X, Y, 0.5), -1, 0), pal: 0, sub: 0 },
      { g: caja(-X + 1.2, -Y + 1, -1.7, X - 1.2, Y - 1, -0.95), pal: 1, sub: 1 },
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ g: caja(a * (X - 1.5) - 0.7, b * (Y - 1.4) - 0.7, SUELO_Y, a * (X - 1.5) + 0.7, b * (Y - 1.4) + 0.7, -1), pal: 1, sub: 2 })),
    ])
    const tapete = une([{ g: ext(rr(-11.6, -8.7, 11.4, 8.7, 0.8), 0, 0.05), pal: 0, sub: 0 }])
    const t: Trozo[] = []; let s = 0
    const add = (pal: number, ...gs: THREE.BufferGeometry[]) => { gs.forEach(k => t.push({ g: k, pal, sub: s })); s = (s + 1) % 250 }
    // pinzas
    add(3, ext(poli([[10.2, -13.2], [10.4, -13.5], [14.6, -12.75], [16.6, -12.95], [14.6, -12.5]]), 0.05, 0.25), ext(poli([[10.2, -13.2], [10.4, -12.9], [14.4, -12.3], [16.6, -12.9], [14.4, -12.6]]), 0.25, 0.4))
    // cajitas de botones
    const cajita = (x: number, y: number, n: number) => { add(1, ext(con(rr(x, y, x + 2.7, y + 2.1, 0.2), rr(x + 0.2, y + 0.2, x + 2.5, y + 1.9, 0.1)), 0, 1)); add(2, ext(rr(x + 0.1, y + 0.1, x + 2.6, y + 2, 0.1), 0, 0.1)); for (let i = 0; i < 6; i++) add(i % 2 === n % 2 ? 0 : 3, cil(x + 0.62 + (i % 3) * 0.72, y + 0.65 + Math.floor(i / 3) * 0.8, 0.3, 0.1, 0.45 + (i % 2) * 0.12, 0.26, 9)) }
    cajita(17.3, -14.4, 0); cajita(17.3, -11.9, 1); cajita(-2.8, 12.5, 1); cajita(0.3, 12.5, 0)
    // bolsa con piezas
    add(0, ext(poli([[17.6, 9], [19.9, 9.3], [19.7, 12.9], [17.4, 12.6]]), 0.05, 0.35, 0.1)); add(1, caja(17.45, 12.3, 0.05, 19.8, 12.9, 0.5)); add(3, cil(18.3, 10.3, 0.35, 0.3, 0.5), cil(19.1, 11.1, 0.3, 0.3, 0.55), cil(18.4, 11.5, 0.25, 0.3, 0.5))
    // taza con pinceles
    add(0, ext(con(circulo(-18.4, 12.6, 1.35), circulo(-18.4, 12.6, 1.1)), 0, 2.2, 0, 9)); add(2, cil(-18.4, 12.6, 1.12, 0.05, 1.9, 1.12, 16))
    add(3, gira(cil(0, 0, 0.12, 0, 3.6, 0.12, 6), 0.18, 0.1, 0).translate(-18.7, 12.8, 0.4)); add(1, gira(cil(0, 0, 0.15, 0, 3.2, 0.15, 6), -0.2, -0.12, 0).translate(-18.1, 12.5, 0.4))
    // bandejas de tornillos: aparecen con las piezas
    const ban: Trozo[] = []; for (const [x0, y0, x1, y1] of [[2.4, -12.5, 8.9, -10.7], [2.4, 10.5, 7.6, 14.2]]) ban.push({ g: ext(rr(x0, y0, x1, y1, 0.2), 0, 0.05), pal: 2, sub: 1 }, { g: ext(con(rr(x0 - 0.2, y0 - 0.2, x1 + 0.2, y1 + 0.2, 0.3), rr(x0, y0, x1, y1, 0.2)), 0, 0.45), pal: 1, sub: 2 })
    return {
      tabla, tapete, cosas: une(t), ban: une(ban),
      m1: pixelMaterial({ tonos: [MUNDO.madera, MUNDO.maderaOscura], parte: 10, grupo: G.mesa, segmentos: [[-X, 10.9, X, 10.9], [-X, 6.4, 3, 6.4], [3, 6.2, X, 6.2], [-X, 2, X, 2], [-X, -2.6, X, -2.6], [-X, -7, -6, -7], [-6, -7.2, X, -7.2], [-X, -11.4, X, -11.4], [-14, 10.9, -14, Y], [13, 6.2, 13, 10.9], [-16, -2.6, -16, 2], [16, -7.2, 16, -2.6], [-4, -Y, -4, -11.4]] }),
      m2: pixelMaterial({ tonos: [MUNDO.tapete], parte: 11, grupo: G.mesa, grilla: 2 }),
      m3: pixelMaterial({ tonos: [MUNDO.hoja, MUNDO.hojaMedia, MUNDO.hojaOscura, MUNDO.metal], parte: 12, grupo: G.mesa }), m4: pixelMaterial({ tonos: [MUNDO.hoja, MUNDO.hojaMedia, MUNDO.hojaOscura, MUNDO.metal], parte: 16, grupo: G.mesa }),
    }
  }, [])
  useEffect(() => {
    g.current!.traverse(o => { if ((o as THREE.Mesh).isMesh) o.layers.enable(CAPA.sombra) })
    const f = () => { for (const m of [m1, m2]) m.uniforms.uDisuelve.value = mundo.mesa; m3.uniforms.uDisuelve.value = Math.max(mundo.mesa, mundo.adornos); m4.uniforms.uDisuelve.value = Math.max(mundo.mesa, mundo.bandejas); g.current!.visible = mundo.mesa < 1; rc.current!.visible = mundo.adornos < 1; rb.current!.visible = mundo.bandejas < 1 }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [m1, m2, m3, m4])
  return <group ref={g} rotation={[-Math.PI / 2, 0, 0]}><mesh geometry={tabla} material={m1} /><mesh geometry={tapete} material={m2} /><mesh ref={rc} geometry={cosas} material={m3} /><mesh ref={rb} geometry={ban} material={m4} /></group>
}
