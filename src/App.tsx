import { Canvas } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { conecta } from './entrada'
import { cam } from './engine/camara'
import { avanzaPantalla, retinta } from './models/pantalla'
import { Director, motor } from './scene/Director'
import { Cable, Destornillador, Flecha, Garra, Siluetas, Tuerca } from './scene/Extras'
import { Mesa, Selva } from './scene/Mundo'
import { Piezas } from './scene/Piezas'
import { Regalo } from './scene/Regalo'
import { Stickers } from './scene/Stickers'
import { arranca, cuadro } from './stages/guion'
import { useStore, useT } from './store'
import { tonoPantalla } from './tonos'
import { Interfaz } from './ui/Interfaz'

/** Va al final: cuando corre, todas las piezas ya están montadas. */
function Inicio() { useEffect(() => { arranca() }, []); return null }

export function App() {
  const t = useT(), caja = useRef<HTMLDivElement>(null), diseno = useStore(s => s.diseno)
  useEffect(() => { retinta(tonoPantalla(diseno)) }, [diseno])
  useEffect(() => {
    const f = (dt: number) => { cuadro(dt); avanzaPantalla(dt, tonoPantalla(useStore.getState().diseno)) }
    motor.antes.unshift(f); const des = conecta(caja.current!)
    return () => { motor.antes = motor.antes.filter(k => k !== f); des() }
  }, [])
  return <>
    <div ref={caja} className="escena">
      <Canvas orthographic camera={cam as never} gl={{ antialias: false, powerPreference: 'high-performance' }} aria-label={t('escena')}>
        <Director /><Selva /><Mesa /><Piezas /><Cable /><Siluetas /><Destornillador /><Regalo /><Flecha /><Garra /><Stickers /><Tuerca /><Inicio />
      </Canvas>
    </div>
    <Interfaz />
  </>
}
