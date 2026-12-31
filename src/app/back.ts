import { useApp } from './store';

// El botón Atrás del navegador (y el gesto de volver del móvil). Las pantallas no tienen dirección
// propia: lo que Atrás tiene que deshacer se guarda como entradas de más en el historial, numeradas.
//
//   portada 0 · otra pantalla 1 · jugando 2 (Atrás pregunta y, otra vez, sale) · con una hoja abierta, una más
//
// Se añaden siempre con un toque o un clic del usuario, nunca al recibir un Atrás: Chrome se salta las
// que una página añade por su cuenta, y el siguiente Atrás saldría de la web.

const MARK = 'swmNivel';
const level = () => Number((history.state as Record<string, unknown> | null)?.[MARK] ?? 0);

/** Se llama una vez, al arrancar. */
export function followBackButton() {
  // Incrustada en otra página (un aula virtual) el historial es de las dos: no se toca.
  if (window.parent !== window) return;
  let last = level();
  /** Hay un retroceso nuestro en camino: su «popstate» no es del usuario. */
  let moving = false;

  const settle = () => {
    if (moving) return;
    const { screen, quitting, closeSheet } = useApp.getState();
    const wanted = (screen === 'home' ? 0 : screen === 'play' && !quitting ? 2 : 1) + (closeSheet ? 1 : 0);
    while (level() < wanted) history.pushState({ [MARK]: level() + 1 }, '');
    last = level();
    // En la portada no puede sobrar ninguna, o haría falta más de un Atrás para salir. En las demás no
    // importa: Atrás hace lo que toque desde el nivel en que esté.
    if (screen === 'home' && last > wanted) {
      moving = true;
      history.go(wanted - last);
    }
  };

  window.addEventListener('popstate', () => {
    const back = level() < last;
    last = level();
    const { screen, quitting, closeSheet, go, setQuitting } = useApp.getState();
    if (moving) moving = false;
    else if (back) {
      if (closeSheet) closeSheet();
      else if (screen === 'play' && !quitting) setQuitting(true);
      else if (screen !== 'home') go('home');
    }
    // También deshace un «Adelante» desde la portada: la pantalla a la que llevaría ya no existe.
    settle();
  });
  useApp.subscribe((now, before) => {
    if (now.screen !== before.screen || now.quitting !== before.quitting || now.closeSheet !== before.closeSheet) settle();
  });
  // Al recargar fuera de la portada se vuelve a ella, pero las entradas siguen en el historial.
  settle();
}
