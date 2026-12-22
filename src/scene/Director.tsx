import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { actualizaCamara, cam } from '../engine/camara'
import { comun } from '../engine/pixelMaterial'
import { Pipeline, post } from '../engine/pipeline'
import { aplica } from '../engine/poses'
import { sprites } from '../engine/sprites'

export const motor: { tubo: Pipeline | null; gl: THREE.WebGLRenderer | null; antes: ((dt: number, t: number) => void)[] } = { tubo: null, gl: null, antes: [] }

/** Un solo ciclo: posiciones, cámara, efectos y render pixelado. */
export function Director() {
  const { gl, scene, size } = useThree()
  const tubo = useMemo(() => new Pipeline(), [])
  useEffect(() => { motor.tubo = tubo; motor.gl = gl; gl.outputColorSpace = THREE.LinearSRGBColorSpace; if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__motor = motor }, [tubo, gl])
  useFrame((s, d) => {
    const dt = Math.min(d, 0.05), t = s.clock.elapsedTime
    tubo.ajusta(gl, size.width, size.height)
    comun.uPaso.value = Math.floor(t * 12); post.uTiempo.value = t; post.uParpadeo.value = Math.floor(t * 3.2) % 2
    for (const f of motor.antes) f(dt, t)
    aplica(); actualizaCamara(); sprites.avanza(dt)
    tubo.dibuja(gl, scene, cam)
  }, 1)
  return null
}
