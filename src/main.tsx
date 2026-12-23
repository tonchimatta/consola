import '@fontsource/press-start-2p/latin-400.css'
import '@fontsource/pixelify-sans/latin-400.css'
import './estilo.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// los calcos se dibujan en canvas: la fuente tiene que estar lista antes
Promise.all([document.fonts.load('8px "Press Start 2P"', 'Añ¿'), document.fonts.load('22px "Pixelify Sans"', 'Añ¿')])
  .finally(() => createRoot(document.getElementById('root')!).render(<App />))

if (import.meta.env.DEV) void Promise.all([import('./stages/guion'), import('./stages/armar'), import('./stages/elegir'), import('./stages/regalo'), import('./stages/corte'), import('./scene/Cortacarton'), import('./scene/Regalo'), import('./stages/revelar'), import('./stages/comun'), import('./reglas'), import('./parts'), import('./models/pantalla'), import('./scene/Extras'), import('./tarjeta'), import('./store'), import('./engine/poses'), import('./engine/camara'), import('./engine/pipeline'), import('./stages/dialogo'), import('./stages/sorpresa'), import('./scene/Stickers')]).then(m => Object.assign(window, { T: Object.assign({}, ...m) }))

// Pegar un link compartido con la página ya abierta también lo muestra.
addEventListener('hashchange', () => { if (/[#&]v=1/.test(location.hash)) location.reload() })
