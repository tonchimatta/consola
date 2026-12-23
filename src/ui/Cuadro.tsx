import { useEffect, useRef, useState, type ReactNode } from 'react'
import { suena } from '../audio'
import { tuerca } from '../scene/Extras'
import { responde } from '../stages/dialogo'
import { reducido, useStore, useT } from '../store'
import { Icono } from './Icono'

/* Retrato de Tuerca: 24 x 24 pixeles. */
export const RETRATO = [
  '........................', '.........oooooo.........', '.......oowwggwwoo.......', '.oo...owwgwwwwgwwo...oo.',
  'occo.owwgwwwwwwgwwo.occo', 'ocpcoowwgwwwwwwgwwoocpco', 'ocppowwwgwwwwwwgwwwoppco', 'ocpooggggggggggggggoopco',
  '.obcoooooooooooooooocbo.', '..obccccccccccccccccbo..', '..obccxxxxccccxxxxccbo..', '..orrxccccxccxccccxrro..',
  '..obxxcwocxxxxcwocxxbo..', '..orrxcoocxmmxcoocxrro..', '..obcxcoocxmmxcoocxcbo..', '..orrcxxxxmppmxxxxcrro..',
  '..obcccmmmmoommmmcccbo..', '...obccmmmommommmccbo...', '....obbcmmmmmmmmcbbo....', '.....oobbmmmmmmbboo.....',
  '....olsloooooooolslo....', '...ollsllmmmmmmllsllo...', '..olllslllmmmmlllslllo..', '..olllslllmmmmlllslllo..']
const BOCA: Record<number, string> = { 17: '...obccmmmoooommmccbo...', 18: '....obbcmmoppommcbbo....' }
const CIERRA: Record<number, string> = { 12: '..obxxccccxxxxccccxxbo..', 13: '..orrxccccxmmxccccxrro..', 14: '..obcxooooxmmxooooxcbo..' }
export const COL: Record<string, string> = { o: '#12380f', w: '#ffffff', g: '#b9cfd6', c: '#fbe6b4', b: '#d99550', r: '#7a4a2c', m: '#fff8ea', p: '#f08f86', x: '#6b3a2b', l: '#c9f02e', s: '#dfe5e8' }
const COL_CARTA: Record<string, string> = { o: '#12380f', w: '#ffffff', p: '#dbe5c9', r: '#ff4d74', R: '#ffc2d0' }
/* Sobre con sello de corazón: aparece cuando el texto es la carta y no la voz de Tuerca. */
const SOBRE = [
  ...Array(5).fill('........................'), '.oooooooooooooooooooooo.', '.oppppppppppppppppppppo.', '.owoppppppppppppppppowo.', '.owwoppppppppppppppowwo.', '.owwwoppppppppppppowwwo.', '.owwwwoppprrpprrpowwwwo.', '.owwwwwoprrrrrrrrowwwwo.', '.owwwwwworrRrrrrrowwwwo.', '.owwwwwowrrrrrrrrwowwwo.', '.owwwwowwwrrrrrrwwwowwo.', '.owwwowwwwwrrrrwwwwwowo.', '.owwowwwwwwwrrwwwwwwwoo.', '.owowwwwwwwwwwwwwwwwwwo.', '.oowwwwwwwwwwwwwwwwwwwo.', '.oooooooooooooooooooooo.', ...Array(4).fill('........................')]
export function Retrato({ habla, carta }: { habla: boolean; carta?: boolean }) {
  const c = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let i = 0; const x = c.current!.getContext('2d')!
    const pinta = () => {
      x.fillStyle = '#539524'; x.fillRect(0, 0, 24, 24); x.fillStyle = '#30612e'; for (let k = 0; k < 24; k++) if (k % 3 === 0) x.fillRect(k, 18 + (k % 4), 2, 6)
      if (carta) { const y0 = Math.floor(i / 4) % 2; SOBRE.forEach((f: string, y) => [...f].forEach((p, k) => { if (COL_CARTA[p]) { x.fillStyle = COL_CARTA[p]; x.fillRect(k, y + y0, 1, 1) } })); i++; return }
      const boca = habla && i % 2 === 0, parp = i % 23 < 2
      RETRATO.forEach((f, y) => [...((boca && BOCA[y]) || (parp && CIERRA[y]) || f)].forEach((p, k) => { if (COL[p]) { x.fillStyle = COL[p]; x.fillRect(k, y, 1, 1) } })); i++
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

/** Cuadro de diálogo: borde blanco de un pixel, texto letra por letra y cursor triangular.
    Con `pista`, el retrato es un botón y el cuadro queda en pantalla aunque no haya texto. */
export function Cuadro({ children, pista }: { children?: ReactNode; pista?: () => void }) {
  const t = useT(), d = useStore(s => s.dialogo), [n, setN] = useState(0), [op, setOp] = useState(0)
  const texto = d?.texto ?? '', listo = n >= texto.length, reloj = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => {
    setN(reducido ? 999 : 0); setOp(0); if (!d || reducido) { tuerca.habla = false; return }
    let i = 0; const t = setInterval(() => { i++; setN(i); if (d.texto[i] && d.texto[i] !== ' ') suena.letra(i); if (i >= d.texto.length) { clearInterval(t); tuerca.habla = false } }, 26)
    reloj.current = t; return () => clearInterval(t)
  }, [d])
  useEffect(() => {
    completa = () => { if (listo) return false; clearInterval(reloj.current); setN(9999); tuerca.habla = false; return true }
    elige = () => { if (d?.espera) responde(op) }
    return () => { completa = null; elige = null }
  }, [listo, d, op])
  if (!d && !pista) return null
  const [cuerpo, firma] = texto.split('\n'), corte = cuerpo.length
  return (
    <section className={`cuadro ${d ? '' : 'corto'} ${d?.espera ? 'espera' : ''}`} onPointerDown={e => { if ((e.target as HTMLElement).closest('button')) return; if (d?.espera) avanzaDialogo(); else completa?.() }}>
      {pista && !d?.espera ? <button type="button" className="pideme" aria-label={t('pideAyuda')} title={t('pideAyuda')} onClick={pista}><Retrato habla={!!d && !listo} /><b>{t('pista')}</b></button> : <Retrato habla={!listo} carta={d?.carta} />}
      <div className="dentro">
        {d && <p className="texto"><span className="oculto" aria-live="polite">{texto}</span><span aria-hidden>{cuerpo.slice(0, n)}<span className="falta">{cuerpo.slice(n)}</span></span>
          {firma && <span aria-hidden className="firma">{firma.slice(0, Math.max(0, n - corte - 1))}<span className="falta">{firma.slice(Math.max(0, n - corte - 1))}</span></span>}</p>}
        {d?.opciones && listo && <div className="fila">{d.opciones.map((o, i) => <Boton key={o} activo={op === i} onMouseEnter={() => setOp(i)} onClick={() => { suena.elige(); responde(i) }}>{o}</Boton>)}</div>}
        {!d?.espera && children}
      </div>
      {d?.espera && !d.opciones && listo && <button type="button" className="sigue" aria-label={t('seguir')} onClick={() => avanzaDialogo()}><Icono n="abajo" /></button>}
    </section>
  )
}
