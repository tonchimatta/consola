import { useEffect, useRef, useState, type ReactNode } from 'react'
import { suena } from '../audio'
import { tuerca } from '../scene/Extras'
import { responde } from '../stages/dialogo'
import { reducido, useStore } from '../store'
import { Icono } from './Icono'

/* Retrato de Tuerca: 24 x 24 pixeles, cuatro tonos. */
const RETRATO = [
  '........................', '..oooo............oooo..', '.obbbbo..........obbbbo.', '.obrrbbo........obbrrbo.', '.obrrrbbooooooooobrrrbo.', '..obbbbbbbbbbbbbbbbbbo..', '...obbbbbbbbbbbbbbbbo...', '...oyyyyyyyyyyyyyyyyo...',
  '..obyyyyyyyyyyyyyyyybo..', '..obbooooobbbbbyyyyybo..', '.obboooooooobbyygggyybo.', '.obooowoooobbyygwgggybo.', '.obbooooooobbyyggggGybo.', '.obbbooooobbbbyygGGyybo.', '.obbbbbboccrrccbyyyybbo.', '..obbbbcccrrrrcccbbbbo..', '..obbbcccccrrccccccbbo..', '...obbcccccoocccccbbo...',
  '....obbccoo..ooccbbo....', '.....oobbcccccccboo.....', '....obbbooooooooobbo....', '...obbbccccccccccbbbo...', '...obbcccccccccccc bbo..', '...obbccccccccccccbbo...']
const BOCA: Record<number, string> = { 18: '....obbcccooooocccbbo...' , 19: '.....oobbccrrrccboo.....' }
const COL: Record<string, string> = { o: '#12380f', b: '#c0d548', r: '#e58aa6', y: '#e9b13e', g: '#a4dcea', G: '#5fa8c4', w: '#ffffff', c: '#eef3b4', p: '#dbe5c9' }
const COL_CARTA: Record<string, string> = { ...COL, r: '#ff4d74', R: '#ffc2d0' }
/* Sobre con sello de corazón: aparece cuando el texto es la carta y no la voz de Tuerca. */
const SOBRE = [
  ...Array(5).fill('........................'), '.oooooooooooooooooooooo.', '.oppppppppppppppppppppo.', '.owoppppppppppppppppowo.', '.owwoppppppppppppppowwo.', '.owwwoppppppppppppowwwo.', '.owwwwoppprrpprrpowwwwo.', '.owwwwwoprrrrrrrrowwwwo.', '.owwwwwworrRrrrrrowwwwo.', '.owwwwwowrrrrrrrrwowwwo.', '.owwwwowwwrrrrrrwwwowwo.', '.owwwowwwwwrrrrwwwwwowo.', '.owwowwwwwwwrrwwwwwwwoo.', '.owowwwwwwwwwwwwwwwwwwo.', '.oowwwwwwwwwwwwwwwwwwwo.', '.oooooooooooooooooooooo.', ...Array(4).fill('........................')]
function Retrato({ habla, carta }: { habla: boolean; carta?: boolean }) {
  const c = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let i = 0; const x = c.current!.getContext('2d')!
    const pinta = () => {
      x.fillStyle = '#539524'; x.fillRect(0, 0, 24, 24); x.fillStyle = '#30612e'; for (let k = 0; k < 24; k++) if (k % 3 === 0) x.fillRect(k, 18 + (k % 4), 2, 6)
      if (carta) { const y0 = Math.floor(i / 4) % 2; SOBRE.forEach((f: string, y) => [...f].forEach((p, k) => { if (COL_CARTA[p]) { x.fillStyle = COL_CARTA[p]; x.fillRect(k, y + y0, 1, 1) } })); i++; return }
      const boca = habla && i % 2 === 0, parp = i % 19 === 0
      RETRATO.forEach((f, y) => [...((boca && BOCA[y]) || f)].forEach((p, k) => { if (COL[p]) { x.fillStyle = parp && (p === 'w') ? COL.o : COL[p]; x.fillRect(k, y, 1, 1) } })); i++
    }
    pinta(); const t = setInterval(pinta, 130); return () => clearInterval(t)
  }, [habla, carta])
  return <canvas ref={c} width={24} height={24} className="retrato" aria-hidden />
}

let completa: (() => boolean) | null = null, elige: (() => void) | null = null
/** Toque o tecla: primero completa el texto; después sigue. */
export function avanzaDialogo() { if (completa?.()) return; suena.menu(); elige?.() }

export function Boton({ children, onClick, activo, tono, ...r }: { children: ReactNode; onClick?: () => void; activo?: boolean; tono?: 'suave' } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  return <button type="button" className={`boton ${activo ? 'activo' : ''} ${tono ?? ''}`} onClick={onClick} {...r}><i className="cursor"><Icono n="flecha" /></i><span>{children}</span></button>
}

/** Cuadro de diálogo: borde blanco de un pixel, texto letra por letra y cursor triangular. */
export function Cuadro({ children }: { children?: ReactNode }) {
  const d = useStore(s => s.dialogo), [n, setN] = useState(0), [op, setOp] = useState(0)
  const texto = d?.texto ?? '', listo = n >= texto.length
  useEffect(() => {
    setN(reducido ? 999 : 0); setOp(0); if (!d || reducido) { tuerca.habla = false; return }
    let i = 0; const t = setInterval(() => { i++; setN(i); if (d.texto[i] && d.texto[i] !== ' ') suena.letra(i); if (i >= d.texto.length) { clearInterval(t); tuerca.habla = false } }, 26)
    return () => clearInterval(t)
  }, [d])
  useEffect(() => {
    completa = () => { if (listo) return false; setN(9999); tuerca.habla = false; return true }
    elige = () => { if (d?.espera) responde(op) }
    return () => { completa = null; elige = null }
  }, [listo, d, op])
  if (!d) return null
  const [cuerpo, firma] = texto.split('\n'), corte = cuerpo.length
  return (
    <section className="cuadro" onPointerDown={e => { if ((e.target as HTMLElement).closest('button')) return; if (d.espera) avanzaDialogo(); else completa?.() }}>
      <Retrato habla={!listo} carta={d.carta} />
      <div className="dentro">
        <p className="texto"><span className="oculto" aria-live="polite">{texto}</span><span aria-hidden>{cuerpo.slice(0, n)}<span className="falta">{cuerpo.slice(n)}</span></span>
          {firma && <span aria-hidden className="firma">{firma.slice(0, Math.max(0, n - corte - 1))}<span className="falta">{firma.slice(Math.max(0, n - corte - 1))}</span></span>}</p>
        {d.opciones && listo && <div className="fila">{d.opciones.map((o, i) => <Boton key={o} activo={op === i} onMouseEnter={() => setOp(i)} onClick={() => { suena.elige(); responde(i) }}>{o}</Boton>)}</div>}
        {children}
      </div>
      {d.espera && !d.opciones && listo && <button type="button" className="sigue" aria-label="Seguir" onClick={() => avanzaDialogo()}><Icono n="abajo" /></button>}
    </section>
  )
}
