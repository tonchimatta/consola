import '@fontsource/press-start-2p/latin-400.css'
import '@fontsource/pixelify-sans/latin-400.css'
import './estilo.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// los calcos se dibujan en canvas: la fuente tiene que estar lista antes
Promise.all([document.fonts.load('8px "Press Start 2P"', 'Añ¿'), document.fonts.load('22px "Pixelify Sans"', 'Añ¿')])
  .finally(() => createRoot(document.getElementById('root')!).render(<App />))

if (import.meta.env.DEV) void Promise.all([import('./stages/guion'), import('./store'), import('./engine/poses'), import('./engine/camara'), import('./engine/pipeline'), import('./stages/dialogo')]).then(m => Object.assign(window, { T: Object.assign({}, ...m) }))
