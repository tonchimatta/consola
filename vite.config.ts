import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Nombres fijos: tonchimatta.com/consola carga siempre los mismos archivos desde GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: { output: { entryFileNames: 'consola.js', chunkFileNames: '[name].js', assetFileNames: a => (a.names?.[0]?.endsWith('.css') ? 'consola.css' : '[name][extname]') } },
  },
})
