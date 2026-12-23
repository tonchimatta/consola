# Consola

Un regalo que se abre en el navegador: un paquete envuelto, un taller en medio de una selva de componentes y una consola portátil retro que se arma pieza por pieza, se enciende y se juega. En español e inglés.

**[Abrir el paquete](https://tonchimatta.com/consola/)**

![Tuerca, el gato del taller, mira el paquete cerrado sobre la mesa](public/paquete.png)

## Cómo funciona

1. **Regalo.** Cada clic rompe un poco del papel. La barra sube con el ritmo y baja si paras.
2. **Colores.** Una grúa levanta las piezas de a una y pregunta de qué color va cada una. Con las flechas se pasa de pieza en pieza; arriba y abajo recorren los colores. Todo el plástico puede ser sólido o translúcido.
3. **Armado.** Un puzzle sin orden obligatorio: las 30 piezas están a mano desde el principio. Lo que físicamente no cabe, no entra; lo que se olvida, se nota al encender. Los tornillos se aprietan con el destornillador, girando el mouse en círculos, y las pilas tienen polos.
4. **Consola.** Se graba el nombre y queda lista para jugar dos cartuchos: Gatobra (bloques que caen) y Cablebra (un cable que crece).

Tuerca, el gato, da pistas si le haces clic: primero una adivinanza, después la respuesta y, si quieres, lo hace por ti.

El progreso y los récords se guardan en el navegador. Compartir crea una tarjeta para historia o para post con la consola, el nombre y el récord, y un link que reta a quien lo abra.

## Controles

| Tecla | En el taller | En los juegos |
| --- | --- | --- |
| Flechas | Girar la vista | Cruceta |
| `+` y `-` | Acercar y alejar | |
| H | Pedir una pista | |
| X | | Botón A |
| Z o espacio | | Botón B |
| Enter | Seguir | Start |
| Mayús | | Select |
| Esc | | Salir del juego |

Con el mouse: arrastrar el fondo gira la vista, la rueda acerca y el botón derecho la desplaza. En pantallas táctiles, dos dedos.

## Personalizar

El mensaje, la firma, la dificultad y las paletas están en [`src/config.ts`](src/config.ts). Todos los textos, en los dos idiomas, en [`src/textos.ts`](src/textos.ts). Las reglas del armado, en [`src/reglas.ts`](src/reglas.ts).

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

Vite, React, TypeScript, three.js, React Three Fiber, GSAP y Zustand. La escena se dibuja en baja resolución y se amplía por un factor entero; los contornos, el tramado y las sombras son shaders propios. Los modelos, sprites, sonidos, melodías y juegos se generan por código.

Tipografías: Press Start 2P y Pixelify Sans, ambas con licencia SIL Open Font License.
