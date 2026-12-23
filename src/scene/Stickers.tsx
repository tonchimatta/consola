import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { cam, giroCamara } from '../engine/camara'
import { medida } from '../engine/medida'
import { G, pixelMaterial } from '../engine/pixelMaterial'
import { CELDA, pintaPegados, STICKERS } from '../models/stickers'
import { une } from '../models/geo'
import { useStore } from '../store'
import { motor } from './Director'

/** Los stickers que andan sueltos. Los pegados no están aquí: son parte de la consola. */
export type Suelto = {
  visible: boolean; /** Centro, en el mundo. */ p: THREE.Vector3; escala: number
  /** Ladeado, vuelta sobre su eje vertical y cuánto se le levanta la punta. */ rz: number; ry: number; curva: number
}
export const sueltos: Suelto[] = STICKERS.map(() => ({ visible: false, p: new THREE.Vector3(), escala: 1, rz: 0, ry: 0, curva: 0 }))
export const guardaStickers = () => { sueltos.forEach(s => Object.assign(s, { visible: false, escala: 1, rz: 0, ry: 0, curva: 0 })) }

const v = new THREE.Vector3()
/** Corre un punto a la grilla de pixeles de la escena, para que cada pixel de un sticker ocupe uno entero.
    `w` y `h`: lo que mide en pixeles; si es impar, su centro cae en medio de uno. */
export function aGrilla(p: THREE.Vector3, w = 0, h = 0) {
  const a = (w % 2) / 2, b = (h % 2) / 2
  v.copy(p).project(cam); v.x = ((Math.round(((v.x + 1) / 2) * medida.w - a) + a) / medida.w) * 2 - 1; v.y = ((Math.round(((v.y + 1) / 2) * medida.h - b) + b) / medida.h) * 2 - 1
  return p.copy(v.unproject(cam))
}

const N = 8
function Hoja({ i }: { i: number }) {
  const r = useRef<THREE.Mesh>(null), d = STICKERS[i]
  const [g, m, plano] = useMemo(() => {
    const a = d.w * CELDA, b = d.h * CELDA, g = une([{ g: new THREE.PlaneGeometry(a, b, N, N) }])
    return [g, pixelMaterial({ tonos: [['#ffffff', '#ffffff', '#ffffff', '#c9d3d6']], parte: 160 + i, grupo: G.consola, define: 'STICKER', lado: THREE.DoubleSide, calco: { tex: d.t, rect: [0, 0, a, b], cara: 0, pal: 9 } }), Float32Array.from(g.attributes.position.array)]
  }, [d, i])
  useEffect(() => {
    let curva = -1; const e = new THREE.Euler(), q = new THREE.Quaternion(), mira = giroCamara(), W = d.w * CELDA, H = d.h * CELDA
    const f = () => {
      const o = r.current!, s = sueltos[i]; o.visible = s.visible && s.escala > 0.03; if (!o.visible) return
      o.position.copy(s.p); if (!s.rz && !s.ry && s.escala === 1) aGrilla(o.position, d.w, d.h)
      o.quaternion.copy(mira).multiply(q.setFromEuler(e.set(0, s.ry, s.rz, 'YXZ'))); o.scale.setScalar(s.escala)
      if (curva === s.curva) return; curva = s.curva // la esquina de abajo a la derecha se enrolla hacia quien mira
      const P = g.attributes.position as THREE.BufferAttribute
      for (let k = 0; k < P.count; k++) { const x = plano[k * 3], y = plano[k * 3 + 1], c = Math.max(0, x / W - y / H - 0.1) / 0.9, z = c * c * curva * W * 0.55; P.setXYZ(k, x - z * 0.45, y + z * 0.45, z) }
      P.needsUpdate = true; g.computeVertexNormals()
    }
    motor.antes.push(f); return () => { motor.antes = motor.antes.filter(k => k !== f) }
  }, [d, g, i, plano])
  return <mesh ref={r} geometry={g} material={m} visible={false} frustumCulled={false} />
}

export function Stickers() {
  const pegados = useStore(s => s.pegados)
  useEffect(() => { pintaPegados(pegados) }, [pegados])
  return <>{STICKERS.map((s, i) => <Hoja key={s.id} i={i} />)}</>
}
