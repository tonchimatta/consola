import type { Idioma, Texto } from './config'
import type { Falla, Razon } from './reglas'
import type { PiezaId } from './parts'

/* Todo lo que se lee en pantalla, en los dos idiomas. {x} se reemplaza al usarlo. */
const n = (es: string, en: string): Texto => ({ es, en })

export const TX = {
  // inicio y paquete
  titulo: n('Tienes un paquete', 'You have a package'),
  llega: n('Llegó un paquete para ti. Rómpelo a clics: mientras más rápido, mejor.', 'A package came for you. Tear it open with clicks: the faster, the better.'),
  llegaTactil: n('Llegó un paquete para ti. Rómpelo a toques: mientras más rápido, mejor.', 'A package came for you. Tear it open with taps: the faster, the better.'),
  capa1: n('Se soltó la cinta. Hay otro papel debajo.', 'The ribbon is off. There is more paper underneath.'),
  capa2: n('Queda uno. No pares.', 'One left. Do not stop.'),
  corta: n('Ahora la caja. Toma el cortacartón y pásalo por la cinta, de punta a punta.', 'Now the box. Take the box cutter and run it along the tape, end to end.'),
  cortaMas: n('Todavía queda cinta sin cortar. Pásalo también por ahí.', 'There is still some tape left. Run it over that part too.'),
  abre1: n('Dos carcasas, treinta y una piezas y ningún manual.', 'Two shells, thirty-one parts and no manual.'),
  abre2: n('Yo soy Tuerca, a cargo de esta obra. Las manos las pones tú.', 'I am Tuerca and I run this site. The hands are up to you.'),
  abre3: n('Primero, los colores. La grúa te pasa las piezas de a una. Elige el color y sigue con las flechas.', 'Colors first. The crane hands you the parts one by one. Pick a color and move on with the arrows.'),
  barra: n('Cuánto falta para abrir el paquete', 'How much is left to open the package'),
  // colores
  pregunta: n('¿De qué color quieres {p}?', 'What color should {p} be?'), cuantas: n('Pieza {a} de {b}', 'Part {a} of {b}'), todasPiezas: n('Todas las piezas', 'All parts'),
  anterior: n('Pieza anterior', 'Previous part'), siguiente: n('Pieza siguiente', 'Next part'),
  translucido: n('Translúcido', 'Clear'),
  color: n('Color', 'Color'),
  otraPieza: n('Siguiente pieza', 'Next part'), sorprende: n('Todo al azar', 'Randomize all'), deshacer: n('Deshacer', 'Undo'), aArmar: n('Empezar a armar', 'Start building'), guardar: n('Guardar colores', 'Save colors'),
  // armado
  intro1: n('Acá está todo. Toma las piezas y descubre dónde calzan. El orden lo decides tú, pero ojo: unas tapan a otras.', 'Everything is here. Grab the parts and find where they fit. The order is up to you, but careful: some cover others.'),
  intro2: n('Arrastra para mirar desde otro lado y usa la rueda para acercarte. Las piezas sueltas se toman; la consola se da vuelta con un clic.', 'Drag to look from another side and scroll to zoom. Loose parts can be picked up; the console flips over with a click.'),
  intro2Tactil: n('Arrastra para mirar desde otro lado y pellizca para acercarte. Las piezas sueltas se toman; la consola se da vuelta con un toque.', 'Drag to look from another side and pinch to zoom. Loose parts can be picked up; the console flips over with a tap.'),
  intro3: n('¿Dudas? Apriétame cuando quieras y te doy una pista.', 'Stuck? Press me anytime and I will give you a hint.'),
  pideme: n('¿Una pista? Apriétame.', 'Need a hint? Press me.'),
  pista: n('Pista', 'Hint'), pideAyuda: n('Pedirle una pista a Tuerca', 'Ask Tuerca for a hint'),
  piezas: n('{a} de {b} piezas', '{a} of {b} parts'), avance: n('Avance del armado', 'Build progress'),
  encender: n('Encender', 'Turn on'),
  lista: n('Yo la veo lista. ¿La encendemos?', 'Looks ready to me. Shall we turn it on?'),
  cerrada: n('Cerró perfecto. Ahora le toca a la parte de atrás.', 'It closed perfectly. Now for the back.'),
  faltaDebajo: n('Mmm. ¿No iba algo debajo de eso?', 'Hmm. Was something supposed to go under that?'),
  faltaAdentro: n('Oh, oh. Creo que quedó algo sin poner ahí abajo.', 'Uh-oh. I think something was left out under there.'),
  suenaHueco: n('Oh, oh. Sonó hueco. Creo que falta algo adentro.', 'Uh-oh. It sounded hollow. I think something is missing inside.'),
  sinPilas: n('¿Y las pilas? Esa tapa cerró muy fácil.', 'What about the batteries? That cover closed too easily.'),
  usaDestornillador: n('Para apretar los tornillos, toma el destornillador y pásalo por encima de ellos.', 'To tighten the screws, take the screwdriver and run it over them.'),
  nadaQueGirar: n('Todavía no hay ningún tornillo puesto donde usarlo.', 'There is no screw in place to use it on yet.'),
  hace_voltea: n('Clic para darla vuelta', 'Click to flip it over'), hace_abre: n('Clic para abrirla', 'Click to open it'), hace_cierra: n('Llévala sobre la otra mitad', 'Bring it over the other half'),
  arrastraCierra: n('Esa mitad se toma y se lleva sobre la otra para cerrarla.', 'Grab that half and bring it over the other one to close it.'),
  soplo: n('Volvió a brillar. Listo para usar.', 'It shines again. Ready to use.'),
  loHago: n('¿Quieres que lo haga yo?', 'Do you want me to do it?'), siHazlo: n('Sí, hazlo', 'Yes, do it'), yoPuedo: n('Yo puedo', 'I can do it'),
  destornillador: n('El destornillador', 'The screwdriver'),
  // vista
  vista: n('Mover la vista', 'Move the view'), acercar: n('Acercar', 'Zoom in'), alejar: n('Alejar', 'Zoom out'), centrar: n('Ver todo', 'See everything'),
  girarIzq: n('Girar la vista a la izquierda', 'Turn the view left'), girarDer: n('Girar la vista a la derecha', 'Turn the view right'), subir: n('Mirar desde más arriba', 'Look from higher up'), bajar: n('Mirar desde más abajo', 'Look from lower down'),
  // nombre
  comoTeLlamas: n('¿Cómo te llamas?', 'What is your name?'), nombreVa: n('Va grabado bajo la pantalla y firma tus récords.', 'It gets engraved under the screen and signs your high scores.'), grabar: n('Grabar mi nombre', 'Engrave my name'),
  // consola terminada
  libre: n('Gírala, acércala y prueba los botones. Elige un cartucho para jugar.', 'Turn it, zoom in and try the buttons. Pick a cartridge to play.'),
  jugarA: n('Jugar {x}', 'Play {x}'), record: n('Récord', 'High score'), aMano: n('armada a mano', 'built by hand'), sinRecord: n('Sin récord', 'No score yet'),
  separar: n('Separar piezas', 'Take apart'), frente: n('Frente', 'Front'), atras: n('Atrás', 'Back'), acostada: n('Acostada', 'Lying down'),
  compartir: n('Compartir', 'Share'), cambiarColores: n('Cambiar colores', 'Change colors'), leerMensaje: n('Leer el mensaje', 'Read the message'),
  reto: n('{x} te reta: {p} en {j}.', '{x} dares you: {p} in {j}.'),
  // sorpresa: los stickers
  regaloDe: n('Llegó un regalo de tu polola.', 'A gift arrived from your girlfriend.'),
  pegaCorazon: n('Es un corazón. Arrástralo y pégalo en tu consola, donde quieras.', 'It is a heart. Drag it and stick it on your console, anywhere you like.'),
  pegaMas: n('Y venían más. Pega los que quieras; el resto me lo llevo yo.', 'And there were more. Stick on the ones you like; I will take the rest.'),
  pegaOtra: n('Arrastra los stickers para moverlos. Los que dejes fuera me los llevo.', 'Drag the stickers to move them. I will take the ones you leave out.'),
  pegaTodos: n('Los pusiste todos. Quedó más linda.', 'You used them all. It looks even better.'),
  darVuelta: n('Dar vuelta la consola', 'Flip the console'), pegaListo: n('Listo', 'Done'), ponerStickers: n('Poner stickers', 'Add stickers'), moverStickers: n('Mover stickers', 'Move stickers'),
  // juego
  metaGatobra: n('Completa filas para borrarlas. Si los bloques llegan arriba, pierdes.', 'Fill rows to clear them. If the blocks reach the top, you lose.'),
  metaCablebra: n('Come manzanas para crecer. No choques con el borde ni contigo.', 'Eat apples to grow. Do not hit the wall or yourself.'),
  mover: n('Mover', 'Move'), girar: n('Girar', 'Turn'), bajarRapido: n('Bajar rápido', 'Drop faster'), doblar: n('Doblar', 'Steer'), pausar: n('Pausa', 'Pause'),
  tambienFlechas: n('Las flechas también sirven.', 'The arrow keys work too.'), nivelTeclas: n('Antes de empezar, A y D cambian el nivel.', 'Before you start, A and D change the level.'), nivelDedos: n('Antes de empezar, la cruceta cambia el nivel.', 'Before you start, the D-pad changes the level.'),
  empezar: n('Empezar a jugar', 'Start playing'), elegirNivel: n('Elegir nivel', 'Choose level'),
  salir: n('Salir', 'Exit'), otraVez: n('Jugar otra vez', 'Play again'), consolaCompleta: n('Ver la consola completa', 'See the whole console'), acercarPantalla: n('Acercar la pantalla', 'Zoom to the screen'),
  nuevoRecord: n('Nuevo récord: {p} puntos.', 'New high score: {p} points.'), hiciste: n('Hiciste {p} puntos. Tu récord es {r}.', 'You scored {p}. Your high score is {r}.'),
  compartirRecord: n('Compartir mi récord', 'Share my high score'),
  // tarjeta
  historia: n('Historia', 'Story'), post: n('Post', 'Post'), formato: n('Formato', 'Format'), juegoTarjeta: n('Juego', 'Game'),
  descargar: n('Descargar', 'Download'), publicarX: n('Publicar en X', 'Post on X'), copiarLink: n('Copiar link', 'Copy link'), cerrar: n('Cerrar', 'Close'),
  linkCopiado: n('Link copiado. Quien lo abra verá tu consola, sin el mensaje.', 'Link copied. Whoever opens it will see your console, without the message.'),
  linkNo: n('No se pudo copiar. Este es el link: ', 'Could not copy it. This is the link: '),
  descargada: n('Imagen descargada.', 'Image downloaded.'), pegala: n('La imagen quedó copiada: pégala en el post.', 'The image is copied: paste it into the post.'), adjuntala: n('Descargué la imagen para que la adjuntes al post.', 'The image is downloaded so you can attach it to the post.'),
  consolaDe: n('Consola de {x}', "{x}'s console"), textoPost: n('Armé esta consola pieza por pieza y mi récord en {j} es {p}. ¿Lo superas?', 'I built this console piece by piece and my {j} high score is {p}. Can you beat it?'),
  textoPostSin: n('Armé esta consola pieza por pieza.', 'I built this console piece by piece.'), tarjeta: n('Tarjeta para compartir', 'Card to share'),
  puntos: n('puntos', 'points'), armadaPor: n('armada por', 'built by'),
  // esquina
  reiniciar: n('Empezar de nuevo', 'Start over'), silenciar: n('Silenciar', 'Mute'), sonar: n('Activar sonido', 'Turn sound on'),
  preguntaReinicio: n('¿Empezar de nuevo? Vuelves al paquete cerrado y se borra tu nombre. Tus récords se quedan.', 'Start over? You go back to the closed package and your name is erased. Your high scores stay.'), seguirAqui: n('Seguir aquí', 'Stay here'),
  idioma: n('Switch to English', 'Cambiar a español'), seguir: n('Seguir', 'Continue'), escena: n('Taller de consolas en 3D', '3D console workshop'),
} satisfies Record<string, Texto>
export type Clave = keyof typeof TX

/** Por qué una pieza no entra, no sale o no se mueve. {p} es la pieza que estorba. */
export const RAZON: Record<Razon, Texto> = {
  boca: n('Eso va por dentro. Toca la carcasa, sin arrastrar, para darla vuelta.', 'That goes inside. Press the shell, without dragging, to flip it over.'),
  porFuera: n('Eso va por fuera, y ese lado está contra la mesa.', 'That goes on the outside, and that side is against the table.'),
  cerrada: n('La consola ya está cerrada. Habría que abrirla.', 'The console is already closed. You would have to open it.'),
  abierta: n('Eso va por detrás, cuando las dos mitades estén juntas.', 'That goes on the back, once both halves are together.'),
  cara: n('Ese lado está contra la mesa. Da vuelta la consola.', 'That side is against the table. Flip the console over.'),
  tapado: n('No se puede: {p} tapa ese lugar.', 'No way: {p} is covering that spot.'),
  sinBase: n('Ese tornillo todavía no tiene qué sujetar.', 'That screw has nothing to hold yet.'),
  faltaPlaca: n('El cable une dos placas, y falta {p}.', 'The cable joins two boards, and {p} is missing.'),
  ocupado: n('Cabe uno solo, y ahí está {p}.', 'Only one fits, and {p} is already there.'),
  apretado: n('Está apretado. Tócalo una vez, sin arrastrar, y el destornillador lo suelta.', 'It is tight. Press it once, without dragging, and the screwdriver loosens it.'),
  sujeta: n('No sale: {p} lo sujeta.', 'It will not come out: {p} is holding it.'),
  seCae: n('Si la das vuelta ahora, se cae todo. Primero sujeta la placa.', 'If you flip it now, everything falls out. Fix the board first.'),
  cableado: n('El cable une las dos mitades. Así no se puede dar vuelta.', 'The cable joins both halves. It cannot flip like this.'),
  sinTornillos: n('Sin tornillos se abre en el aire. Aprieta al menos uno.', 'Without screws it opens in midair. Tighten at least one.'),
  seCaenPilas: n('Sin la tapa se caen las pilas.', 'Without the cover, the batteries fall out.'),
  cierraBoca: n('Esta mitad cierra sobre el lado abierto de la otra. Da vuelta la frontal.', 'This half closes over the open side of the other. Flip the front one.'),
  asoma: n('No cierra: hay un tornillo que asoma.', 'It will not close: there is a screw sticking out.'),
  atornillada: n('No se abre: tiene tornillos puestos por detrás.', 'It will not open: there are screws in the back.'),
  cartuchoPuesto: n('No se abre con un cartucho puesto. Sácalo primero.', 'It will not open with a cartridge in. Take it out first.'),
}
/** Lo que dice el gato cuando la consola no enciende como debería. */
export const FALLA: Record<Falla, Texto> = {
  sinPilas: n('Oh, oh. No enciende. ¿Le pusiste todas las pilas?', 'Uh-oh. It will not turn on. Did you put in all the batteries?'),
  pilas: n('Oh, oh. No enciende. Creo que hay un problema con las pilas.', 'Uh-oh. It will not turn on. I think there is a problem with the batteries.'),
  placa: n('Oh, oh. Tiene energía, pero nada que la use. Falta una placa.', 'Uh-oh. It has power, but nothing to use it. A board is missing.'),
  cable: n('Oh, oh. Las dos mitades no se hablan. ¿Algo quedó sin conectar?', 'Uh-oh. The two halves are not talking. Was something left unplugged?'),
  pantalla: n('Oh, oh. Suena encendida, pero no se ve nada. ¿Y la pantalla?', 'Uh-oh. It sounds on, but there is nothing to see. Where is the screen?'),
  sinCartucho: n('Enciende, pero no tiene a qué jugar. Le falta un cartucho.', 'It turns on, but there is nothing to play. It needs a cartridge.'),
  polvo: n('Oh, oh. Puros garabatos. Creo que ese cartucho tiene polvo.', 'Uh-oh. Just gibberish. I think that cartridge is dusty.'),
  boton: n('Oh, oh. Hay un hoyo donde debería ir un botón.', 'Uh-oh. There is a hole where a button should be.'),
  membrana: n('Oh, oh. Los botones quedan hundidos. Les falta algo que los empuje.', 'Uh-oh. The buttons stay down. They need something to push them back.'),
  parlante: n('Oh, oh. Enciende en silencio. ¿Dónde quedó el parlante?', 'Uh-oh. It turns on silently. Where did the speaker go?'),
  lente: n('Casi. La pantalla quedó sin nada que la proteja.', 'Almost. The screen has nothing to protect it.'),
  tornillosDentro: n('Oh, oh. Algo suena suelto adentro. Creo que es la placa.', 'Uh-oh. Something rattles inside. I think it is the board.'),
  tornillos: n('Funciona, pero cruje. Le faltan tornillos por detrás, o quedaron sueltos.', 'It works, but it creaks. The back is missing screws, or they are loose.'),
  tapa: n('Funciona, pero las pilas quedaron al aire.', 'It works, but the batteries are exposed.'),
}
const familia = (id: PiezaId) => /^t[pt]\d/.test(id) ? id.slice(0, 2) : id.startsWith('bat') ? 'bat' : id === 'botonB' ? 'botonA' : id === 'start' ? 'select' : id === 'cartucho2' ? 'cartucho' : id
/** Primera pista: orienta sin dar la respuesta. */
export const ADIVINA: Record<string, Texto> = {
  lente: n('Hay una pieza que protege la pantalla. Es la única que va por fuera.', 'One part protects the screen. It is the only one that goes on the outside.'),
  cruceta: n('Busca un hueco con forma de cruz y algo que lo llene.', 'Look for a cross-shaped hole and something to fill it.'),
  botonA: n('Dos huecos redondos, dos piezas redondas.', 'Two round holes, two round parts.'),
  select: n('Quedan ranuras inclinadas en el centro. Algo alargado calza ahí.', 'There are slanted slots in the middle. Something long fits there.'),
  membCruceta: n('La cruceta necesita algo de goma que la empuje de vuelta.', 'The D-pad needs something rubbery to push it back.'),
  membAB: n('A y B necesitan un resorte de goma. Una sola pieza sirve para los dos.', 'A and B need a rubber spring. One part works for both.'),
  membSS: n('Start y Select comparten una tira de goma.', 'Start and Select share a rubber strip.'),
  pantalla: n('La ventana grande está vacía. ¿Qué debería verse por ahí?', 'The big window is empty. What should show through it?'),
  parlante: n('Mira las rayitas de la esquina. Por ahí sale el sonido.', 'Look at the little slots in the corner. That is where sound comes out.'),
  placaFrontal: n('Todo lo que pusiste necesita una placa grande encima que lo sujete.', 'Everything you placed needs a big board on top to hold it.'),
  tp: n('Una placa suelta suena. Mira los agujeros de sus esquinas.', 'A loose board rattles. Look at the holes near its corners.'),
  placaPrincipal: n('La otra mitad también tiene su placa.', 'The other half has its own board too.'),
  cable: n('Una de las placas tiene una punta colgando. Quiere conectarse a algo.', 'One of the boards has a loose end hanging. It wants to connect to something.'),
  tt: n('Las dos mitades están juntas, pero nada las sujeta.', 'The two halves are together, but nothing holds them.'),
  bat: n('Tiene todo menos energía.', 'It has everything but power.'),
  tapa: n('Las pilas están al aire. Algo las tapaba.', 'The batteries are exposed. Something used to cover them.'),
  cartucho: n('Sin juego no hay diversión. La ranura está arriba, por detrás.', 'No game, no fun. The slot is at the top, on the back.'),
  voltea: n('A veces hay que mirar el otro lado de las cosas.', 'Sometimes you have to look at the other side of things.'),
  cierra: n('Dos mitades, una consola. Ya puedes juntarlas.', 'Two halves, one console. You can put them together now.'),
  abre: n('Lo que falta está adentro. Hay que abrirla.', 'What is missing is inside. You have to open it.'),
  aprieta: n('Hay un tornillo que todavía asoma.', 'There is a screw still sticking out.'),
  afloja: n('Para llegar ahí hay que soltar un tornillo.', 'To get there you have to loosen a screw.'),
  gira: n('Mira los resortes: el lado plano de la pila va contra ellos.', 'Look at the springs: the flat end of the battery goes against them.'),
  limpia: n('Los cartuchos guardados juntan polvo. ¿Te acuerdas del truco?', 'Stored cartridges gather dust. Remember the trick?'),
  quita: n('Algo estorba. Hay que sacarlo primero.', 'Something is in the way. Take it out first.'),
  enciende: n('No le falta nada. Solo queda encenderla.', 'Nothing is missing. All that is left is turning it on.'),
}
export const adivina = (t: string, id?: PiezaId): Texto => ADIVINA[t === 'pon' && id ? familia(id) : t]
/** Segunda pista: dice qué hacer. */
export const CLARO: Record<string, Texto> = {
  pon: n('Toma {p} y pon esa pieza en la silueta que parpadea.', 'Take {p} and put it on the blinking outline.'),
  quita: n('Saca {p}: tómala y arrástrala fuera.', 'Take out {p}: grab it and drag it away.'),
  aprieta: n('Toma el destornillador y pásalo por encima del tornillo marcado.', 'Take the screwdriver and run it over the marked screw.'),
  afloja: n('Toca el tornillo marcado y el destornillador lo suelta.', 'Press the marked screw and the screwdriver loosens it.'),
  gira: n('Haz clic en la pila marcada para darla vuelta.', 'Click the marked battery to turn it around.'),
  limpia: n('Haz clic en {p} para soplarle el polvo.', 'Click {p} to blow the dust off.'),
  voltea: n('Toca la carcasa, sin arrastrar, para darla vuelta.', 'Press the shell, without dragging, to flip it over.'),
  cierra: n('Toma la mitad de la derecha y llévala sobre la otra.', 'Grab the half on the right and bring it over the other one.'),
  abre: n('Toca la consola, sin arrastrar, y se abre.', 'Press the console, without dragging, and it opens.'),
  enciende: n('Aprieta Encender.', 'Press Turn on.'),
}
export const lee = (t: Texto, i: Idioma, v: Record<string, string | number> = {}) => t[i].replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')).replace(/^./, c => c.toUpperCase())
