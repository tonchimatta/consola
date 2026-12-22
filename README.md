# Consola

Un regalo que se abre en el navegador: un paquete envuelto, un taller en medio de una selva de componentes y una consola portátil retro que se arma pieza por pieza.

**[Abrir el paquete](https://tonchimatta.github.io/consola/)**

![El paquete cerrado sobre la mesa del taller](public/paquete.png)

## Cómo funciona

1. **Regalo.** Cada clic rompe un poco del papel. La barra sube con el ritmo y baja si paras.
2. **Elegir.** Carcasa, pantalla, botones y detalles, con la consola de muestra al lado.
3. **Armar.** Once pasos: lente, botones, membranas, placas, cable, tornillos, baterías y cartucho. Las piezas encajan con imán y los tornillos se giran en círculos o manteniendo presionado.
4. **Revelar.** Se graba el nombre, la consola se enciende y queda lista para girarla, separarla en capas o jugar con sus botones.

El progreso se guarda en el navegador. El botón Compartir crea un link que muestra la consola terminada, sin el mensaje.

## Cambiar el mensaje

Todo lo que se personaliza está en [`src/config.ts`](src/config.ts): mensaje, firma, nombre, texto del cartucho, dificultad y paletas.

## Controles de la consola terminada

| Tecla | Acción |
| --- | --- |
| Flechas izquierda y derecha | Caminar |
| Flecha arriba o X (botón A) | Saltar |
| Z (botón B) | Plantar una flor |
| Flecha abajo o Mayús (Select) | Mandar un corazón |
| Enter (Start) | Día o noche |

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

Vite, React, TypeScript, three.js, React Three Fiber, GSAP y Zustand. La escena se dibuja en baja resolución y se amplía por un factor entero; los contornos, el tramado y las sombras son shaders propios. Los modelos, sprites, sonidos y melodías se generan por código.

Cada pieza puede reemplazarse por un modelo propio: basta con poner la ruta de un `.glb` en su campo `glb` de [`src/parts.ts`](src/parts.ts).

Tipografías: Press Start 2P y Pixelify Sans, ambas con licencia SIL Open Font License.
