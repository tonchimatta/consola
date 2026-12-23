import { useEffect, useMemo, useRef, useState } from 'react'
import { suena } from '../audio'
import { NOMBRE_JUEGO } from '../models/pantalla'
import { linkCompartido } from '../stages/revelar'
import { TACTIL, useStore, useT, type JuegoId } from '../store'
import { creaTarjeta, type Formato } from '../tarjeta'
import { Boton } from './Cuadro'
import { Icono } from './Icono'

const titulo = (j: JuegoId) => NOMBRE_JUEGO[j][0] + NOMBRE_JUEGO[j].slice(1).toLowerCase()
export function Tarjeta() {
  const t = useT(), j = useStore(s => s.tarjeta)!, set = useStore(s => s.set), rec = useStore(s => s.records), nombre = useStore(s => s.nombre), [f, setF] = useState<Formato>(TACTIL ? 'historia' : 'post'), [aviso, setAviso] = useState(''), caja = useRef<HTMLElement>(null)
  const c = useMemo(() => creaTarjeta(j, f), [j, f, t.i, rec]), src = useMemo(() => c.toDataURL('image/png'), [c])
  const archivo = `consola-${nombre.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') || 'mia'}-${f === 'historia' ? 'historia' : 'post'}.png`, blob = () => new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/png'))
  const texto = rec[j] ? t('textoPost', { j: titulo(j), p: rec[j] }) : t('textoPostSin'), cierra = () => { suena.menu(); set({ tarjeta: null }) }
  useEffect(() => { caja.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') cierra() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const puede = useMemo(() => { try { return TACTIL && !!navigator.canShare?.({ files: [new File([new Blob()], 'a.png', { type: 'image/png' })] }) } catch { return false } }, [])
  const baja = () => { const a = document.createElement('a'); a.download = archivo; a.href = src; a.click() }
  const comparte = async () => { suena.foto(); try { await navigator.share({ files: [new File([await blob()], archivo, { type: 'image/png' })], text: `${texto} ${linkCompartido()}` }) } catch (e) { if ((e as Error).name !== 'AbortError') { baja(); setAviso(t('descargada')) } } }
  const enX = async () => {
    suena.elige(); const u = 'https://x.com/intent/post?' + new URLSearchParams({ text: texto, url: linkCompartido() }).toString()
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); setAviso(t('pegala')) } catch { baja(); setAviso(t('adjuntala')) } window.open(u, '_blank', 'noopener')
  }
  const copia = async () => { suena.elige(); const u = linkCompartido(); try { await navigator.clipboard.writeText(u); setAviso(t('linkCopiado')) } catch { setAviso(t('linkNo') + u) } }
  return (
    <div className="velo" onPointerDown={e => { if (e.target === e.currentTarget) cierra() }}>
      <section ref={caja} tabIndex={-1} className={`panel tarjeta ${f}`} role="dialog" aria-modal="true" aria-label={t('tarjeta')}>
        <img src={src} alt={`${t('consolaDe', { x: nombre || '...' })}. ${titulo(j)}: ${rec[j]}`} />
        <div className="opciones">
          <div className="fila chicas" role="group" aria-label={t('formato')}>{(['historia', 'post'] as const).map(k => <Boton key={k} tono="suave" activo={f === k} aria-pressed={f === k} onClick={() => { suena.menu(); setF(k) }}>{t(k)}</Boton>)}</div>
          <div className="fila chicas" role="group" aria-label={t('juegoTarjeta')}>{(['gatobra', 'cablebra'] as const).map(k => <Boton key={k} tono="suave" activo={j === k} aria-pressed={j === k} onClick={() => { suena.menu(); set({ tarjeta: k }) }}>{titulo(k)}</Boton>)}</div>
          <div className="lista">{puede && <Boton activo onClick={() => void comparte()}>{t('compartir')}</Boton>}<Boton activo={!puede} onClick={() => { suena.foto(); baja(); setAviso(t('descargada')) }}>{t('descargar')}</Boton><Boton onClick={() => void enX()}>{t('publicarX')}</Boton><Boton onClick={() => void copia()}>{t('copiarLink')}</Boton></div>
          <p className="ayuda" role="status">{aviso}</p>
        </div>
        <button type="button" className="cierra" aria-label={t('cerrar')} title={t('cerrar')} onClick={cierra}><Icono n="cruz" /></button>
      </section>
    </div>
  )
}
