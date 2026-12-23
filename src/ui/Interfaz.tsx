import { useEffect, useRef, useState } from 'react'
import { despierta, silencia, suena } from '../audio'
import { NOMBRE_MAX } from '../config'
import { centra } from '../engine/camara'
import { mueveVista } from '../entrada'
import { NOMBRE_JUEGO } from '../models/pantalla'
import { ORDEN, PIEZA, RANURA, TOTAL, type Ranura } from '../parts'
import { avance, cartuchoPuesto } from '../reglas'
import { calla } from '../stages/dialogo'
import * as arma from '../stages/armar'
import * as elige from '../stages/elegir'
import { eligeIdioma, iniciaRegalo, repiteRegalo } from '../stages/regalo'
import * as rev from '../stages/revelar'
import { abreStickers, daVuelta, repiteSorpresa, terminaStickers } from '../stages/sorpresa'
import { CARTUCHO_DE, esperado, limpia, olvida, TACTIL, useStore, useT, type JuegoId } from '../store'
import { base as sinMarca, esTranslucido } from '../tonos'
import { Boton, Cuadro, Retrato } from './Cuadro'
import { Icono, type NombreIcono } from './Icono'
import { Tarjeta } from './Tarjeta'

const JUEGOS: JuegoId[] = ['gatobra', 'cablebra']
function Bloques({ v, n, nombre }: { v: number; n: number; nombre: string }) {
  return <div className="bloques" role="progressbar" aria-label={nombre} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}>{Array.from({ length: n }, (_, i) => <i key={i} className={i < Math.round(v * n) ? 'lleno' : ''} data-t={Math.floor((i / n) * 4)} />)}</div>
}

function Idioma() {
  return <section className="panel idioma" aria-label="Idioma / Language">
    <button type="button" lang="es" onClick={() => { despierta(); eligeIdioma('es') }}><i className="cursor"><Icono n="flecha" /></i>Español</button>
    <button type="button" lang="en" onClick={() => { despierta(); eligeIdioma('en') }}><i className="cursor"><Icono n="flecha" /></i>English</button>
  </section>
}

function Regalo() { const b = useStore(s => s.barra), t = useT(); return <Cuadro><Bloques v={b} n={20} nombre={t('barra')} /></Cuadro> }

/** Controles de la vista, como la cruceta de la consola. */
function Vista({ solo }: { solo?: boolean }) {
  const t = useT(), ensena = useStore(s => s.ensena), usa = (q: Parameters<typeof mueveVista>[0]) => { suena.menu(); arma.olvidaFoco(); if (q === 'todo') centra(); else mueveVista(q) }
  const B = ({ q, i, n, e }: { q: Parameters<typeof mueveVista>[0]; i: NombreIcono; n: string; e?: boolean }) => <button type="button" className={'v-' + q} aria-label={n} title={n} onClick={() => usa(q)}><Icono n={i} espejo={e} /></button>
  return <section className={`vista ${ensena ? 'ensena' : ''}`} aria-label={t('vista')}>
    {!solo && <div className="cruz"><B q="sube" i="arriba" n={t('subir')} /><B q="izq" i="flecha" e n={t('girarIzq')} /><B q="todo" i="todo" n={t('centrar')} /><B q="der" i="flecha" n={t('girarDer')} /><B q="baja" i="abajo" n={t('bajar')} /></div>}
    <div className="zoom"><B q="mas" i="mas" n={t('acercar')} /><B q="menos" i="menos" n={t('alejar')} /></div>
  </section>
}

/** Pregunta por una pieza a la vez: la que la grúa tiene colgada. */
function Elegir() {
  const t = useT(), { ranura, diseno, retoque, previo } = useStore(), def = RANURA[ranura], val = diseno[ranura], id = sinMarca(val), tr = esTranslucido(val), o = def.opciones.find(k => k.id === id)
  const i = ORDEN.indexOf(ranura), ultima = i === ORDEN.length - 1, [habla, setHabla] = useState(true), acaba = t(retoque ? 'guardar' : 'aArmar')
  useEffect(() => { setHabla(true); const k = setTimeout(() => setHabla(false), 700); return () => clearTimeout(k) }, [ranura])
  const color = (r: Ranura) => RANURA[r].opciones.find(k => k.id === sinMarca(diseno[r]))!
  // tras un clic el foco vuelve a la página, para que las flechas y Enter sigan pasando piezas
  const suelta = (e: React.MouseEvent) => { if (e.detail) (document.activeElement as HTMLElement | null)?.blur() }
  return <div className="colores" onClick={suelta}>
    <button type="button" className="icon pasa izq" disabled={i === 0} aria-label={t('anterior')} title={t('anterior')} onClick={() => elige.pasaRanura(-1)}><Icono n="flecha" espejo /></button>
    <button type="button" className="icon pasa der" disabled={ultima} aria-label={t('siguiente')} title={t('siguiente')} onClick={() => elige.pasaRanura(1)}><Icono n="flecha" /></button>
    <section className="panel elegir">
      <div className="tira" role="group" aria-label={t('todasPiezas')}>{ORDEN.map(r => { const c = color(r), n = `${RANURA[r].nombre[t.i]}: ${c.nombre[t.i].toLowerCase()}`; return <button type="button" key={r} className={`${r === ranura ? 'activo' : ''} ${esTranslucido(diseno[r]) ? 'tramado' : ''}`} aria-current={r === ranura ? 'step' : undefined} aria-label={n} title={n} style={{ '--a': c.tono[0], '--b': c.tono[1] } as React.CSSProperties} onClick={() => elige.eligeRanura(r)}><i /></button> })}</div>
      <Retrato habla={habla} />
      <div className="pide" aria-live="polite"><p className="ayuda">{t('cuantas', { a: i + 1, b: ORDEN.length })}</p><h1>{t('pregunta', { p: def.frase[t.i] })}</h1><p className="nota">{def.nota[t.i]}</p></div>
      <div className="paleta">
        <div className={`muestras ${tr ? 'tramado' : ''}`} role="group" aria-label={t('color')}>{def.opciones.map(k => <button type="button" key={k.id} className={k.id === id ? 'activo' : ''} aria-pressed={k.id === id} aria-label={k.nombre[t.i]} title={k.nombre[t.i]} style={{ '--a': k.tono[0], '--b': k.tono[1], '--c': k.tono[2] } as React.CSSProperties} onClick={() => elige.eligeColor(k.id)}><i /></button>)}</div>
        <div className="fila entre">
          <output>{o?.nombre[t.i]}</output>
          {def.plastico && <button type="button" role="switch" className="llave" aria-checked={tr} onClick={() => elige.eligeAcabado(!tr)}><i>{tr && <Icono n="lista" />}</i>{t('translucido')}</button>}
          {previo ? <Boton tono="suave" onClick={() => elige.deshace()}>{t('deshacer')}</Boton> : def.grupo && <Boton tono="suave" onClick={() => elige.usaEnGrupo()}>{def.grupo.nombre[t.i]}</Boton>}
        </div>
      </div>
      <div className="acciones">
        {!ultima && <Boton activo onClick={() => elige.pasaRanura(1)}>{t('otraPieza')}</Boton>}
        <Boton onClick={() => elige.sorprende()}>{t('sorprende')}</Boton>
        <Boton activo={ultima} onClick={() => elige.terminaElegir()}>{acaba}</Boton>
      </div>
    </section>
  </div>
}

function Armar() {
  const t = useT(), s = useStore(), n = Math.round(avance(s) * TOTAL)
  return <Cuadro pista={() => void arma.pideAyuda()}>
    <div className="fila entre estado"><span className="cuenta"><Bloques v={avance(s)} n={15} nombre={t('avance')} /><span>{t('piezas', { a: n, b: TOTAL })}</span></span>{s.cerrada && <Boton activo disabled={s.ocupado} onClick={() => void arma.enciendela()}>{t('encender')}</Boton>}</div>
  </Cuadro>
}

function Rotulo() {
  const r = useStore(s => s.rotulo), t = useT(); if (!r) return null
  const n = r.hace ? t(`hace_${r.hace}`) : r.id === 'destornillador' ? t('destornillador') : PIEZA[r.id].nombre[t.i], l = n.replace(/^(el|la|los|las|un|una|the|an?) /i, '')
  return <div className="rotulo" style={{ transform: `translate(${Math.round(Math.min(r.x + 16, innerWidth - 190))}px, ${Math.round(Math.max(8, r.y - 38))}px)` }}>{l.replace(/^./, c => c.toUpperCase())}</div>
}

function Nombre() {
  const t = useT(), [n, setN] = useState(''), ref = useRef<HTMLInputElement>(null), listo = n.trim().length > 0
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  const manda = () => { if (listo) { suena.elige(); void rev.confirmaNombre(n.trim()) } }
  return (
    <form className="panel nombre" onSubmit={e => { e.preventDefault(); manda() }}>
      <label htmlFor="nombre"><h1>{t('comoTeLlamas')}</h1><p>{t('nombreVa')}</p></label>
      <div className="casillas" onPointerDown={() => ref.current?.focus()}>
        <input id="nombre" ref={ref} value={n} maxLength={NOMBRE_MAX} autoComplete="off" spellCheck={false} onChange={e => { const v = limpia(e.target.value, NOMBRE_MAX); setN(v); rev.pruebaNombre(v); suena.boton(v.length) }} />
        {Array.from({ length: NOMBRE_MAX }, (_, i) => <b key={i} aria-hidden className={i === Math.min(n.length, NOMBRE_MAX - 1) ? 'aqui' : ''}>{n[i]?.toUpperCase() ?? ''}</b>)}
      </div>
      <Boton activo={listo} disabled={!listo} onClick={manda}>{t('grabar')}</Boton>
    </form>
  )
}

/** Pegando los stickers del regalo. */
function Stickers() {
  const t = useT(), ocupado = useStore(s => s.ocupado), bolsa = useStore(s => s.bolsa)
  return <Cuadro><div className="fila"><Boton disabled={ocupado} onClick={() => daVuelta()}>{t('darVuelta')}</Boton>{bolsa === 2 && <Boton activo disabled={ocupado} onClick={() => void terminaStickers()}>{t('pegaListo')}</Boton>}</div></Cuadro>
}

function Libre() {
  const t = useT(), s = useStore(), { explota, nombre, visita, records, ocupado, set } = s, N = 16, antes = useRef(0), mejor = JUEGOS.find(j => CARTUCHO_DE[j] === cartuchoPuesto(s) && records[j]) ?? JUEGOS.find(j => records[j])
  return (
    <section className="panel libre">
      <p className="ayuda" role="status">{visita && mejor && nombre ? t('reto', { x: nombre, p: records[mejor], j: NOMBRE_JUEGO[mejor][0] + NOMBRE_JUEGO[mejor].slice(1).toLowerCase() }) : t('libre')}</p>
      <div className="cartuchos">{JUEGOS.map(j => { const d = RANURA[CARTUCHO_DE[j] as 'cartucho' | 'cartucho2'], v = s.diseno[d.id], c = d.opciones.find(o => o.id === sinMarca(v))!.tono; return <button key={j} type="button" disabled={ocupado} className="cartucho" style={{ '--a': c[0], '--b': c[1], '--c': c[2] } as React.CSSProperties} onClick={() => void rev.juega(j)}><i className="ficha" data-j={j} aria-hidden /><span><b>{t('jugarA', { x: NOMBRE_JUEGO[j][0] + NOMBRE_JUEGO[j].slice(1).toLowerCase() })}</b><small>{records[j] ? `${t('record')}: ${records[j]}` : t('sinRecord')}</small></span></button> })}</div>
      <div className="fila entre">
        <label className="corredera"><span>{t('separar')}</span>
          <span className="pista"><Bloques v={explota} n={N} nombre={t('separar')} /><input type="range" min={0} max={N} step={1} value={Math.round(explota * N)} aria-label={t('separar')} onChange={e => { const v = +e.target.value / N; suena.menu(); if (antes.current < 0.3 && v >= 0.3) suena.noche(true); if (antes.current >= 0.3 && v < 0.3) suena.noche(false); if (antes.current === 0 && v > 0) rev.inclinaSiHaceFalta(); antes.current = v; set({ explota: v }) }} /></span></label>
        <div className="fila chicas"><Boton tono="suave" onClick={() => { suena.menu(); rev.vista('frente') }}>{t('frente')}</Boton><Boton tono="suave" onClick={() => { suena.menu(); rev.vista('atras') }}>{t('atras')}</Boton><Boton tono="suave" onClick={() => { suena.menu(); rev.vista('isometrica') }}>{t('acostada')}</Boton></div>
      </div>
      <div className="fila">
        <Boton activo onClick={() => { suena.elige(); set({ tarjeta: mejor ?? 'gatobra' }) }}>{t('compartir')}</Boton>
        {!visita && <Boton onClick={() => { set({ retoque: true }); elige.iniciaElegir() }}>{t('cambiarColores')}</Boton>}
        {!visita && <Boton onClick={() => rev.releeMensaje()}>{t('leerMensaje')}</Boton>}
        {!visita && esperado(nombre) && <Boton onClick={() => void abreStickers()}>{t(s.pegados.length ? 'moverStickers' : 'ponerStickers')}</Boton>}
      </div>
    </section>
  )
}

type Mando = [teclas: (string | [NombreIcono, boolean?])[], que: 'mover' | 'girar' | 'bajarRapido' | 'doblar' | 'pausar']
const MANDOS: Record<JuegoId, Mando[]> = TACTIL
  ? { gatobra: [[[['flecha', true], ['flecha']], 'mover'], [['A'], 'girar'], [[['abajo']], 'bajarRapido'], [['Start'], 'pausar']], cablebra: [[[['flecha', true], ['arriba'], ['abajo'], ['flecha']], 'doblar'], [['Start'], 'pausar']] }
  : { gatobra: [[['A', 'D'], 'mover'], [['W'], 'girar'], [['S'], 'bajarRapido'], [['Enter'], 'pausar']], cablebra: [[['W', 'A', 'S', 'D'], 'doblar'], [['Enter'], 'pausar']] }
/** Instrucciones y botones del juego: al lado de la consola si cabe, abajo si no. */
function Juego() {
  const t = useT(), p = useStore(s => s.partida), r = useStore(s => s.records), set = useStore(s => s.set), [, repasa] = useState(0)
  useEffect(() => { let k = 0; const f = () => { clearTimeout(k); k = window.setTimeout(() => repasa(n => n + 1), 120) }; addEventListener('resize', f); return () => { removeEventListener('resize', f); clearTimeout(k) } }, [])
  if (!p) return null
  const g = p.juego === 'gatobra', { completa, alLado } = rev.tomaJuego(p.cerca), nombre = NOMBRE_JUEGO[p.juego][0] + NOMBRE_JUEGO[p.juego].slice(1).toLowerCase()
  // tras un clic el foco vuelve a la página, para que Enter y espacio lleguen a la consola
  return <section className={`panel juego ${alLado ? 'lado' : ''}`} aria-label={nombre} onClick={e => { if (e.detail) (document.activeElement as HTMLElement | null)?.blur() }}>
    {p.fin ? <p role="status">{p.nuevo ? t('nuevoRecord', { p: p.puntos }) : t('hiciste', { p: p.puntos, r: r[p.juego] })}</p> : <>
      {(!p.empezo || alLado) && <p>{t(g ? 'metaGatobra' : 'metaCablebra')}</p>}
      <dl className="mandos">{MANDOS[p.juego].map(([k, que]) => <div key={que}><dt>{k.map((q, i) => <kbd key={i}>{typeof q === 'string' ? q : <Icono n={q[0]} espejo={q[1]} />}</kbd>)}</dt><dd>{t(que)}</dd></div>)}</dl>
      {alLado && !TACTIL && <p className="ayuda">{t('tambienFlechas')}</p>}{!p.empezo && <p className="ayuda">{t(TACTIL ? 'nivelDedos' : 'nivelTeclas')}</p>}</>}
    <div className="fila">{!p.empezo && <Boton activo onClick={() => rev.otraVez()}>{t('empezar')}</Boton>}
      {p.fin && <><Boton activo onClick={() => rev.otraVez()}>{t('otraVez')}</Boton><Boton onClick={() => rev.vuelveAPortada()}>{t('elegirNivel')}</Boton>{r[p.juego] > 0 && <Boton onClick={() => { suena.elige(); set({ tarjeta: p.juego }) }}>{t('compartirRecord')}</Boton>}</>}
      {!completa && !p.fin && <Boton tono="suave" onClick={() => rev.cambiaToma()}>{t(p.cerca ? 'consolaCompleta' : 'acercarPantalla')}</Boton>}<Boton tono="suave" onClick={() => rev.sale()}>{t('salir')}</Boton></div>
  </section>
}

function Esquina() {
  const t = useT(), { silencio, visita, etapa, idioma, set } = useStore(), [ask, setAsk] = useState(false)
  if (etapa === 'idioma') return null
  const otro = idioma === 'es' ? 'en' : 'es'
  return <>
    <div className="esquina">
      <button type="button" className="icon" lang={otro} aria-label={t('idioma')} title={t('idioma')} onClick={() => { suena.menu(); set({ idioma: otro }); if (etapa === 'regalo') repiteRegalo(); else if (etapa === 'armar' && !useStore.getState().dialogo?.espera) calla(); else if (etapa === 'revelar') repiteSorpresa() }}><b>{otro.toUpperCase()}</b></button>
      {!visita && etapa !== 'regalo' && <button type="button" className="icon" aria-label={t('reiniciar')} title={t('reiniciar')} onClick={() => { suena.menu(); setAsk(true) }}><Icono n="volver" /></button>}
      <button type="button" className="icon" aria-label={t(silencio ? 'sonar' : 'silenciar')} aria-pressed={silencio} title={t(silencio ? 'sonar' : 'silenciar')} onClick={() => { despierta(); set({ silencio: !silencio }); silencia(!silencio) }}><Icono n={silencio ? 'mudo' : 'sonido'} /></button>
    </div>
    {ask && <div className="velo"><section className="panel pregunta" role="alertdialog" aria-label={t('reiniciar')}><p>{t('preguntaReinicio')}</p>
      <div className="fila"><Boton activo autoFocus onClick={() => setAsk(false)}>{t('seguirAqui')}</Boton><Boton onClick={() => { setAsk(false); suena.calla(); olvida(); set({ nombre: '' }); iniciaRegalo() }}>{t('reiniciar')}</Boton></div></section></div>}
  </>
}

export function Interfaz() {
  const etapa = useStore(s => s.etapa), fin = useStore(s => s.fin), tarjeta = useStore(s => s.tarjeta)
  return (
    <main className={`ui e-${etapa} f-${fin}`}>
      <Esquina />
      {(etapa === 'armar' || etapa === 'elegir') && <Rotulo />}
      <div className="abajo">
        {etapa === 'idioma' && <Idioma />}
        {etapa === 'regalo' && <Regalo />}
        {etapa === 'elegir' && <Elegir />}
        {etapa === 'armar' && <><Armar /><Vista /></>}
        {etapa === 'revelar' && (fin === 'nombre' ? <Nombre /> : fin === 'libre' ? <><Vista solo /><Libre /></> : fin === 'juego' ? <Juego /> : fin === 'stickers' ? <Stickers /> : <Cuadro />)}
      </div>
      {tarjeta && <Tarjeta />}
    </main>
  )
}
