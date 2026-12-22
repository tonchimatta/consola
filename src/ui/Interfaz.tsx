import { useEffect, useRef, useState } from 'react'
import { despierta, silencia, suena } from '../audio'
import { CARCASAS, ETIQUETA_MAX, NOMBRE_MAX } from '../config'
import { motor } from '../scene/Director'
import { letras } from '../models/calcos'
import { CATEGORIAS, ORDEN_IDS, PASOS, RANURA, ULTIMO_PASO } from '../parts'
import * as g from '../stages/guion'
import { limpia, olvida, useStore } from '../store'
import { Boton, Cuadro } from './Cuadro'
import { Icono } from './Icono'

function Bloques({ v, n, nombre }: { v: number; n: number; nombre: string }) {
  return <div className="bloques" role="progressbar" aria-label={nombre} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}>{Array.from({ length: n }, (_, i) => <i key={i} className={i < Math.round(v * n) ? 'lleno' : ''} data-t={Math.floor((i / n) * 4)} />)}</div>
}

function Regalo() { const b = useStore(s => s.barra); return <Cuadro><Bloques v={b} n={20} nombre="Cuánto falta para abrir el paquete" /></Cuadro> }

function Elegir() {
  const { ranura, diseno, etiqueta, retoque, set, pinta } = useStore(), def = RANURA[ranura], cat = CATEGORIAS.find(c => c.ranuras.some(r => r.id === ranura))!
  const val = diseno[def.id], i = def.opciones.findIndex(o => o.id === val), o = def.opciones[i]
  const paso = (d: number) => g.eligeOpcion((Math.max(0, i) + d + def.opciones.length) % def.opciones.length)
  const k = CATEGORIAS.indexOf(cat), ultima = k === CATEGORIAS.length - 1
  const conAcabado = def.id === 'frente' || (def.id === 'atras' && diseno.atras !== 'igual'), tr = def.id === 'frente' ? diseno.frenteT : diseno.atrasT
  return (
    <section className="panel elegir">
      <nav className="pestanas" aria-label="Categorías">{CATEGORIAS.map(c => <Boton key={c.id} activo={c === cat} aria-pressed={c === cat} onClick={() => g.eligeRanura(c.ranuras[0].id)}>{c.nombre}</Boton>)}</nav>
      <div className="medio">
        <div className="fila chicas">{cat.ranuras.map(r => <Boton key={r.id} tono="suave" activo={r.id === ranura} aria-pressed={r.id === ranura} onClick={() => g.eligeRanura(r.id)}>{r.nombre}</Boton>)}</div>
        <div className="fila">
          <div className="selector"><button type="button" aria-label="Anterior" onClick={() => paso(-1)}><Icono n="flecha" espejo /></button>
            <i className="muestra">{(o?.tono ?? CARCASAS.find(c => c.id === diseno.frente)!.tono).slice(0, 3).map(c => <b key={c} style={{ background: c }} />)}</i>
            <output>{o?.nombre ?? 'Igual que la frontal'}</output><button type="button" aria-label="Siguiente" onClick={() => paso(1)}><Icono n="flecha" /></button></div>
          {conAcabado && val !== 'transparente' && <Boton tono="suave" activo={tr} aria-pressed={tr} onClick={() => { suena.menu(); pinta(def.id === 'frente' ? { frenteT: !tr } : { atrasT: !tr }) }}>Translúcida</Boton>}
          {def.igual && <Boton tono="suave" activo={val === 'igual'} aria-pressed={val === 'igual'} onClick={() => { suena.menu(); pinta({ [def.id]: 'igual' }) }}>{def.id === 'tapa' ? 'Igual que la carcasa' : 'Igual que la frontal'}</Boton>}
          {def.id === 'cartucho' && <label className="campo">Etiqueta<input value={etiqueta} maxLength={ETIQUETA_MAX} size={ETIQUETA_MAX} spellCheck={false} autoComplete="off" onChange={e => set({ etiqueta: limpia(e.target.value, ETIQUETA_MAX) })} /></label>}
        </div>
      </div>
      <div className="acciones"><Boton onClick={() => g.sorprende()}>Sorpréndeme</Boton>
        {ultima || retoque ? <Boton activo onClick={() => g.terminaElegir()}>{retoque ? 'Guardar colores' : 'Empezar a armar'}</Boton> : <Boton activo onClick={() => g.eligeRanura(CATEGORIAS[k + 1].ranuras[0].id)}>Siguiente</Boton>}</div>
    </section>
  )
}

function Armar() {
  const { paso, puestas, ocupado, tornillo, dialogo } = useStore()
  return <>
    <header className="paso"><h1>{PASOS[paso].titulo}</h1><Bloques v={(paso - 1) / ULTIMO_PASO} n={ULTIMO_PASO} nombre={`Paso ${paso} de ${ULTIMO_PASO}`} /></header>
    <Cuadro>
      {!dialogo?.espera && <div className="fila entre">
        {tornillo ? <span className="giro"><Bloques v={tornillo.p} n={12} nombre="Avance del tornillo" /><Boton onPointerDown={() => { despierta(); g.empiezaGiro(0, 0, false) }} onPointerUp={() => g.terminaGiro()} onPointerLeave={() => g.terminaGiro()} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') g.empiezaGiro(0, 0, false) }} onKeyUp={() => g.terminaGiro()}>Mantén presionado</Boton></span> : <span className="cuenta">{puestas.length} de {ORDEN_IDS.length} piezas</span>}
        <Boton tono="suave" disabled={ocupado} onClick={() => void g.armaPorMi()}>Armar por mí</Boton></div>}
    </Cuadro>
  </>
}

function Nombre() {
  const [n, setN] = useState(''), ref = useRef<HTMLInputElement>(null), listo = n.trim().length > 0
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  const manda = () => { if (listo) { suena.elige(); void g.confirmaNombre(n.trim()) } }
  return (
    <form className="panel nombre" onSubmit={e => { e.preventDefault(); manda() }}>
      <label htmlFor="nombre"><h1>¿Cómo te llamas?</h1><p>Tu nombre va grabado bajo la pantalla.</p></label>
      <div className="casillas" onPointerDown={() => ref.current?.focus()}>
        <input id="nombre" ref={ref} value={n} maxLength={NOMBRE_MAX} autoComplete="off" spellCheck={false} onChange={e => { const v = limpia(e.target.value, NOMBRE_MAX); setN(v); g.pruebaNombre(v); suena.boton(v.length) }} />
        {Array.from({ length: NOMBRE_MAX }, (_, i) => <b key={i} aria-hidden className={i === Math.min(n.length, NOMBRE_MAX - 1) ? 'aqui' : ''}>{n[i]?.toUpperCase() ?? ''}</b>)}
      </div>
      <Boton activo={listo} disabled={!listo} onClick={manda}>Grabar mi nombre</Boton>
    </form>
  )
}

function descarga(nombre: string) {
  suena.foto(); const f = motor.tubo!.foto(motor.gl!, 5), M = 60, P = 130, c = document.createElement('canvas'); c.width = f.width + M * 2; c.height = f.height + M + P
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = false; x.fillStyle = '#12380f'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.fillRect(M - 10, M - 10, f.width + 20, f.height + 20); x.drawImage(f, M, M)
  const t = document.createElement('canvas'); t.width = 320; t.height = 16; letras(t.getContext('2d')!, nombre ? `Consola de ${nombre}` : 'Mi consola', 0, 4, '#ffffff'); x.drawImage(t, M, f.height + M + 30, 320 * 5, 16 * 5)
  const a = document.createElement('a'); a.download = `consola${nombre ? '-' + nombre.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-') : ''}.png`; a.href = c.toDataURL('image/png'); a.click()
}
async function comparte(avisa: (t: string) => void) {
  suena.elige(); const url = g.linkCompartido(); const tactil = matchMedia('(pointer: coarse)').matches
  try { if (tactil && navigator.share) { await navigator.share({ title: 'Mi consola', url }); return } } catch (e) { if ((e as Error).name === 'AbortError') return }
  try { await navigator.clipboard.writeText(url); avisa('Link copiado. Quien lo abra verá tu consola, sin el mensaje.') } catch { avisa('No se pudo copiar. Este es el link: ' + url) }
}

function Libre() {
  const { explota, nombre, visita, set } = useStore(), [aviso, setAviso] = useState(''), N = 16
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(''), 6000); return () => clearTimeout(t) }, [aviso])
  const antes = useRef(0)
  return (
    <section className="panel libre">
      <p className="ayuda" role="status">{aviso || 'Gírala, acércala y prueba la cruceta y los botones.'}</p>
      <div className="fila entre">
        <label className="corredera"><span>Separar piezas</span>
          <span className="pista"><Bloques v={explota} n={N} nombre="Separación" /><input type="range" min={0} max={N} step={1} value={Math.round(explota * N)} aria-label="Separar piezas" onChange={e => { const v = +e.target.value / N; suena.menu(); if (antes.current < 0.3 && v >= 0.3) suena.noche(true); if (antes.current >= 0.3 && v < 0.3) suena.noche(false); if (antes.current === 0 && v > 0) g.inclinaSiHaceFalta(); antes.current = v; set({ explota: v }) }} /></span></label>
        <div className="fila chicas"><Boton tono="suave" onClick={() => { suena.menu(); g.vista('frente') }}>Frente</Boton><Boton tono="suave" onClick={() => { suena.menu(); g.vista('atras') }}>Atrás</Boton><Boton tono="suave" onClick={() => { suena.menu(); g.vista('isometrica') }}>Acostada</Boton></div>
      </div>
      <div className="fila">
        <Boton onClick={() => { descarga(nombre); setAviso('Imagen descargada.') }}>Descargar imagen</Boton>
        {!visita && <Boton onClick={() => { set({ retoque: true }); g.iniciaElegir() }}>Cambiar colores</Boton>}
        <Boton onClick={() => void comparte(setAviso)}>Compartir</Boton>
        {!visita && <Boton onClick={() => g.releeMensaje()}>Leer el mensaje</Boton>}
      </div>
    </section>
  )
}

function Esquina() {
  const { silencio, visita, set } = useStore(), [ask, setAsk] = useState(false)
  return <>
    <div className="esquina">
      {!visita && <button type="button" className="icon" aria-label="Empezar de nuevo" title="Empezar de nuevo" onClick={() => { suena.menu(); setAsk(true) }}><Icono n="volver" /></button>}
      <button type="button" className="icon" aria-label={silencio ? 'Activar sonido' : 'Silenciar'} aria-pressed={silencio} title={silencio ? 'Activar sonido' : 'Silenciar'} onClick={() => { despierta(); set({ silencio: !silencio }); silencia(!silencio) }}><Icono n={silencio ? 'mudo' : 'sonido'} /></button>
    </div>
    {ask && <div className="velo"><section className="panel pregunta" role="alertdialog" aria-label="Empezar de nuevo"><p>¿Empezar de nuevo? Vuelves al paquete cerrado y se borra tu nombre.</p>
      <div className="fila"><Boton activo autoFocus onClick={() => setAsk(false)}>Seguir aquí</Boton><Boton onClick={() => { setAsk(false); olvida(); set({ nombre: '' }); g.iniciaRegalo() }}>Empezar de nuevo</Boton></div></section></div>}
  </>
}

export function Interfaz() {
  const etapa = useStore(s => s.etapa), fin = useStore(s => s.fin)
  return (
    <main className={`ui e-${etapa}`}>
      <Esquina />
      <div className="abajo">
        {etapa === 'regalo' && <Regalo />}
        {etapa === 'elegir' && <Elegir />}
        {etapa === 'armar' && <Armar />}
        {etapa === 'revelar' && (fin === 'nombre' ? <Nombre /> : fin === 'libre' ? <Libre /> : <Cuadro />)}
      </div>
    </main>
  )
}
