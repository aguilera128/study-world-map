# Auditoría de fallos, rendimiento y diseño — 31 de diciembre de 2026

Sobre el commit `d4dbd44` (`main`, árbol limpio). La auditoría no cambió código, base de datos ni Vercel; lo arreglado después está en «Estado».

## Cómo se hizo

- Cinco auditores (juego, motor del mapa, interfaz, rendimiento y diseño) usaron la web en Chrome, con móvil, tableta y escritorio emulados, sobre la compilación local. En producción solo se hicieron lecturas. Otro revisó los 96 hallazgos de noviembre.
- Tres verificadores intentaron refutar cada hallazgo, casi siempre reproduciéndolo en el navegador. No cayó ninguno de los 60, pero bajaron la gravedad de 12 y corrigieron 18 arreglos; aquí va ya la versión corregida. Cinco estaban repetidos: quedan **55**.
- Los números de línea son los del commit indicado.

## Resumen

| | Alta | Media | Baja |
|---|---|---|---|
| Fallos (36) | 1 | 18 | 17 |
| Rendimiento (9) | 0 | 4 | 5 |
| Diseño (10) | 0 | 5 | 5 |

- **Lo más serio es B2:** con la web abierta en dos pestañas se pierde progreso sin aviso.
- 323 pruebas pasan, `VERCEL=1 pnpm build` termina bien y no salieron errores de consola en los recorridos.
- **Arranque en un móvil modesto** (producción, 4G lento, CPU 4 veces más lenta, sin caché): primer contenido a los 2,5 s, sin saltos de diseño, y unos 3,5 s de bloqueo del hilo principal entre los 6 y los 11 s. Es una sola medida. El bloqueo se reparte entre crear el contexto WebGL, montar React con el atlas, construir el motor y el primer dibujo: ningún arreglo de esta lista lo elimina, solo lo recortan B43 y B45.
- **Dependencias:** `pnpm audit` da 3 avisos (1 crítico y 2 altos), todos de `cross-spawn` a través de `@vercel/blob`, que es de desarrollo y solo se usa para subir teselas. No llega a la web. Hay versiones nuevas de Vite, three, Motion, TypeScript y `@vercel/blob`.

## Estado

**Arreglados el 31-dic-2026: B2, B3, B4, B5, B6, B7, B8 y B11.** Pasan `pnpm typecheck`, las 342 pruebas (19 nuevas) y `VERCEL=1 pnpm build`, y están probados en Chrome. Dos rondas de revisión independiente encontraron fallos en la primera versión y otros que ya estaban; se corrigieron también:

- **B2:** `followOtherTabs` (`src/app/store.ts`) relee el progreso y las listas que guarda otra pestaña, también al volver con «Atrás». La sincronización sigue además el código de las otras pestañas: sin eso, dejar el código y borrar el progreso en una vaciaba lo guardado en el servidor desde la otra.
- **Sincronización (de antes, y A22 en parte):** borrar el progreso mientras se sube o se baja ya no se deshace; un código que ya no existe no quita el que se acaba de poner, y poner un código nuevo tras un borrado no sustituye lo guardado con él. Sigue pendiente de A22 la marca de borrado para los otros dispositivos.
- **B4:** `mergeDaily` (`src/game/daily.ts`). Además, terminar tarde el reto de ayer no borra el de hoy.
- **B5:** cada petición de mapa se distingue de las demás. Mientras carga, el selector enseña el mapa pedido y «Empezar» espera; ir a otra pantalla la anula, y ya no se pierde la lista que se esté editando.
- **B8:** el reto repetido no va al ranking ni se comparte, y resultados lo dice. **Límite:** si se abandona a medias, sigue contando como no jugado y se puede repetir y publicar. Evitarlo exige guardar que se ha empezado.

**Arreglados después, el mismo día: B14, B15, B16, B17 y B18**, con las mismas comprobaciones y una revisión independiente:

- **B14 y B15:** con «Dibujo a tinta» la interfaz va siempre en claro, también antes de pintar (`index.html`; su huella está en `vercel.json`). El botón del tema se desactiva y dice por qué. Con el tema claro ya no se piden la Vía Láctea ni las estrellas (parte de B22); el relieve se sigue bajando sin verse.
- **B16:** medido, 1 dibujo por fotograma tras tres vuelos seguidos; la versión anterior llegaba a 3.
- **B17 y B18:** el interior sale limpio con las capas del tiempo puestas, y el interior y la atmósfera se ven enteros desde el mapa 2D o desde un país. Además, al volver al mapa 2D desde la atmósfera se ve entero si lo estaba, y empezar una partida con la atmósfera puesta ya encuadra la primera pregunta.

**Móvil y accesibilidad, también el 31-dic-2026: B26, B27, B30, B31, B32, B34 y B50.** Medido en Chrome en doce tamaños, de 360x640 a 1280x720, con táctil y con ratón:

- **B26:** en pantallas estrechas y bajas los controles del mapa van en fila, a la izquierda. Jugando siguen en columna, porque a la izquierda pisarían la pregunta. **Sin resolver:** jugando en una pantalla muy baja (667x330) todo se pisa: la tarjeta, las respuestas y los controles. Es el A35 de noviembre.
- **B27:** el menú de descarga usa la misma hoja inferior que el de capas (`Sheet` en `primitives.tsx`). Las dos reciben el foco al abrirse, lo devuelven al cerrarse, y sus teclas no llegan a la partida que hay detrás.
- **B30:** ningún titular se sale, en los 32 mapas de país, los diez idiomas y tres anchos (960 medidas).
- **B31, B34 y B50:** nada enfocado queda detrás del pie, la letra base sigue a la del navegador, y «Repasar fallos» y «Otra partida» se quedan a la vista, también con la hoja plegada.
- **B32:** la leyenda del planeta va en una fila que se desliza, sobre la hoja y sin pisar los controles.

**Rendimiento, también el 31-dic-2026: B42, B43 y la mitad de B44.** Medido contra la versión anterior:

- **B43:** la memoria de las texturas baja de 146 a 62 MB al arrancar y de 280 a 96 MB de cerca. El mapa sale idéntico píxel a píxel en tres vistas (Alpes, Atlántico y noche en América) y se recupera al perder el contexto WebGL.
- **B42:** el punto «Tú» y el Sol laten cuatro veces y se paran; detrás del globo no se animan. En Explorar, en un móvil emulado, los recálculos de estilo pasan de 60 por segundo a 0 y el hilo principal, del 8,5 al 1,8 %. Con «reducir movimiento» también quedan en 0.
- **B44:** la Vía Láctea y las estrellas débiles se piden cuando han acabado las demás imágenes (`bitmapsSettled` en `src/engine/bitmaps.ts`); las brillantes, desde el principio. En un móvil emulado a 1,6 Mbps, el fondo marino llega a los 9,5 s en vez de a los 12,3 y el relieve, a los 8,9 en vez de a los 10,4; el cielo acaba casi a la vez que antes (19,3 y 19,1 s). A 4 Mbps se gana cerca de 1 s en el fondo marino y 0,6 en el relieve. La imagen **no se reduce**: a 2048×1024 pesaba 322 kB en vez de 1.458, pero pierde calidad a la vista (decisión del autor).

**Legibilidad, también el 31-dic-2026: B24, B49 y B56.**

- **B24:** un velo del color del papel detrás de la barra (`.top-veil`), por debajo de los paneles y de la tarjeta de la pregunta. En tema oscuro, el contraste más bajo pasa de 1,71 a 5,31:1 (mapa político, foto de satélite y zonas polares, en escritorio y móvil). «Apoya el proyecto» lleva fondo propio.
- **B49:** la leyenda de climas o de densidad se queda sobre el mapa en la portada, en Explorar y al editar una lista; en el móvil, en una fila que se desliza. No sale con la capa de temperatura, que cambia esos colores. Las leyendas de temperatura, lluvia y satélites siguen solo en el menú. En el menú de capas va ahora junto a sus interruptores.
- **B56:** 5,61:1 en oscuro y 5,17:1 en claro. Lo vigila `src/contrast.test.ts`.

**Respuestas escritas en geografía física, también el 31-dic-2026: B1.** Cada accidente admite su nombre con la palabra que dice qué es y sin ella, en los diez idiomas («Río Tíber», «Mediterráneo», «Etna», «Cordillera de los Andes»). Las palabras están en `scripts/data/fisico-nombres.mjs` y se aplican al generar el atlas. No vale lo que serviría para dos accidentes («Alaska»), lo de otra clase («Lago Tíber») ni, salvo en las islas, el nombre de un país a secas («México» por el golfo). Todos los nombres que valían antes siguen valiendo. Al comparar cuentan también los países de fondo: «Antártida» no pasa por errata de la península Antártica. En Explorar, el buscador pone primero la coincidencia exacta. **Queda:** en inglés los datos rotulan el lago Victoria como «Nyanza»; se admite «Lake Victoria», pero el rótulo sigue igual.

**Botón Atrás, también el 31-dic-2026: B9.** Atrás vuelve a la portada desde cualquier pantalla; jugando pregunta «¿Salir de la partida?» y, otra vez, sale; con una hoja o «El planeta» abiertos, solo los cierra; desde la portada sale de la web. Lo lleva `src/app/back.ts` con entradas numeradas en el historial, que se añaden siempre con un clic del usuario: Chrome se salta las que una página añade por su cuenta. Incrustada en otra página no toca el historial. **Sin comprobar:** el gesto de volver en un móvil real y Safari.

**Euskera y gallego, también el 31-dic-2026: B29.** Las monedas, los idiomas y las fechas salen siempre de `src/i18n/intl/`, y los números llevan el formato de cada uno aunque el navegador no traiga el idioma. **Queda:** según los filtros de Chromium, Chrome para Android trae recortados los nombres de monedas e idiomas también en los demás idiomas; no se ha visto en un móvil real. Los datos son de Unicode CLDR, con su crédito en el aviso legal. **Queda, y ya pasaba:** los datos solo dan el bávaro como idioma de Austria, que ningún navegador sabe nombrar, y su ficha sale sin idiomas.

**Leves de minutos, también el 31-dic-2026:** B10, B12, B13, B19, B20, B23, B25, B33, B35 a B41, B45, B47, B48, B58, B59 y los dos que encontró la primera revisión:

- **B61.** Escribiendo, el repaso de la última pregunta empezaba sin el foco en el campo.
- **B62.** Jugando en el mapa con teclado, tras «Siguiente» el foco se perdía.

Con B47 se arreglan también **B46** y **A59**: en la primera visita, el service worker guarda lo que se descargó antes de que estuviera en marcha. Comprobado con las cabeceras de producción: sin conexión arranca en español, inglés y euskera tras una sola visita, y no se descarga nada dos veces.

**Leves de horas, también el 31-dic-2026:** B21, B51, B57, B60 y lo que faltaba de B22. Con eso están arreglados todos los hallazgos de esta auditoría.

- **B21.** Con la tinta, las corrientes se dibujan en azul y las nubes en gris azulado.
- **B22.** Con la tinta no se descarga el relieve; se pide al quitarla.
- **B51.** En el móvil las zonas asoman en pantallas altas (390×844). En las bajas siguen bajo el pie: por eso «Empezar» lleva debajo la zona elegida.
- **B57.** Las páginas estáticas usan las letras de la marca y el tema que se haya elegido a mano en la aplicación; si no se ha elegido ninguno, el del sistema.
- **B60.** Mientras se prepara el mapa se ve «Desplegando el atlas…» en su hueco, y los marcadores esperan a que haya mapa.

## Por dónde empezar

1. **Progreso y partida:** B2, B3, B4, B5, B6, B7, B8 y B11. Hecho.
2. **«Dibujo a tinta» y globo:** B14 (resuelve B15 y parte de B22), B16, B17 y B18. Hecho.
3. **Móvil y accesibilidad:** B27 y después B26, B30, B31, B32, B34 y B50. Hecho.
4. **Rendimiento:** B42, B43 y B44, sin reducir la imagen del cielo. Hecho. B43 (de 139 a 59 MB de memoria gráfica al arrancar) y B42 (unas 5 veces menos trabajo en Explorar con el mapa quieto; menos en la portada, donde el globo gira).
5. **Legibilidad:** B24, B49 y B56. Hecho.
6. **De horas:** B1 (respuestas escritas en geografía física; hecho), B9 (botón Atrás; hecho) y B29 (euskera y gallego; hecho).

En cada hallazgo, «minutos» u «horas» es una estimación del trabajo.

## Fallos (36)

### Gravedad alta (1)

**B2. Con la web abierta en dos pestañas, la segunda borra el progreso ganado en la primera** — minutos
- Dónde: src/app/store.ts:253-317 (useProgress con persist) y src/app/store.ts:110-219 (useSettings)
- Qué pasa: Cada pestaña carga el progreso al abrirse y, con cada respuesta, escribe su copia entera en localStorage. No escucha los cambios de la otra. Si se juega en A y luego se responde una sola pregunta en B, abierta antes, se guarda lo de B y desaparece todo lo de A: cajas, marcas y racha del reto del día. Los ajustes usan el mismo mecanismo, así que una lista de estudio creada en A también se pierde al cambiar cualquier ajuste en B (esto último, visto solo en el código). Sin código de sincronización no se recupera.
- Arreglo: Al arrancar, escuchar «storage». Con la clave 'mapamundi:progreso', useProgress.persist.rehydrate(). Con 'mapamundi:ajustes', no rehidratar entero (cambiaría mapa, reto y tema de una pestaña en uso): leer solo `lists` del valor nuevo y hacer useSettings.setState({ lists }) únicamente si su JSON es distinto del actual. Sin esa comparación, las dos pestañas se responderían sin fin, porque setState vuelve a guardar.

### Gravedad media (18)

**B1. Geografía física, «Escribiendo»: se dan por falladas respuestas correctas («Río Tíber», «Mediterráneo», «Etna», «Monte Everest»)** — horas
- Dónde: scripts/build-fisico.mjs:59-67 (alias), src/game/text.ts:7-17 y 60, src/game/session.ts:299-315
- Qué pasa: La respuesta solo vale si coincide con el rótulo casi letra a letra. Los ríos y lagos se rotulan «Tíber (río)» y su único alias es «Tíber», así que «Río Tíber» o «Lago Titicaca», que es lo natural, cuentan como fallo. Al revés pasa igual: «Mediterráneo», «Báltico», «Atlántico», «Etna», «Urales», «Gobi», «Cárpatos», «Borneo» y «Gibraltar» no valen porque el dato dice «Mar Mediterráneo», «Monte Etna»… Tampoco valen «Monte Everest», «Desierto del Sahara» ni «Cordillera de los Andes». El alumno que sabe la respuesta pierde los intentos, ve «Casi… prueba otra vez», y el país baja de caja en su progreso. Afecta a todo el que use esa forma de responder.
- Arreglo: En nombre() de build-fisico.mjs, añadir más alias: 1) para ríos y lagos, `${tipo} ${propio}` (y «X River», «X Lake» en inglés); 2) para las demás clases, el nombre sin la palabra genérica (mar, océano, monte, montes, isla, desierto de, estrecho de…), solo si ningún otro elemento se queda con el mismo nombre (Alaska es golfo, cordillera y península), y el nombre con la genérica cuando no la lleva. Añadir una prueba con estos ejemplos. El filtro de nombres repetidos es imprescindible: al quitar la palabra genérica coinciden 17 grupos.

**B3. Un doble clic en «Siguiente» falla la pregunta que viene, y en «No lo sé» se salta la solución** — minutos
- Dónde: src/ui/PlayHud.tsx:411-437
- Qué pasa: «Siguiente» y «No lo sé» ocupan el mismo sitio (centros en 719×838 y 720×840). Eligiendo o escribiendo, la segunda pulsación de un doble clic en «Siguiente» cae en «No lo sé» de la pregunta nueva: se da por fallada sin haberla leído, baja la nota y el país vuelve a la caja 1. Al revés, el doble clic en «No lo sé» pasa de pregunta sin enseñar la solución. Es un gesto habitual en niños y en pantallas táctiles.
- Arreglo: En la acción `answer` del almacén, ignorar 'giveUp' si han pasado menos de unos 400 ms desde session.questionAt. En `next`, cuando se llama desde el botón, ignorarlo si la pregunta se resolvió hace menos de 400 ms (basta guardar la hora de resolución).

**B4. Usar un código de sincronización puede borrar la racha del reto del día, también en el otro dispositivo** — minutos
- Dónde: src/app/store.ts:283-287 (absorb), src/game/daily.ts:46-52
- Qué pasa: Al juntar dos progresos se queda el reto del día con la fecha más reciente, entero. Si en el móvil hay 10 días de racha hasta ayer y hoy se juega antes en un ordenador sin código, al meter el código gana «hoy, racha 1». Eso se sube al servidor y, cuando el móvil sincroniza, también pasa a 1. Jugar hoy en el móvil ya no lo arregla, porque recordDaily no cambia un día ya anotado. La cabecera de sync.ts promete que «nada se pierde».
- Arreglo: Al mezclar, tratar cada registro como un tramo de días [fecha − racha + 1, fecha]. Si los dos tramos se tocan o se solapan, quedarse con la fecha y la nota del más reciente y con la racha desde el inicio más antiguo; si no, como ahora. Ponerlo en una función pura en daily.ts, con prueba.

**B5. Cambiar de mapa mientras carga otro: gana el que tarda más y puede echar de una partida empezada** — minutos
- Dónde: src/app/store.ts:543-559 (setMap); también src/ui/RankingPanel.tsx:88-91
- Qué pasa: setMap espera la descarga y luego aplica el resultado sin mirar si sigue siendo lo pedido. Con conexión lenta: 1) si se pide Francia y luego Alemania, se abre Alemania y después salta sola a Francia; 2) si se pide un mapa y mientras tanto se pulsa «Empezar», al terminar la descarga la partida desaparece y se vuelve a la portada. Tampoco hay señal de que esté cargando: el selector sigue en el mapa anterior, lo que invita a pulsar otra cosa.
- Arreglo: Llevar un contador de petición: `const id = ++mapRequest` al entrar en setMap (antes de la salida anticipada, para que volver al mapa actual también cancele) y, tras el await, salir si `id !== mapRequest`. Incrementarlo también en start y startDaily. Hacer lo mismo en el catch. En RankingPanel, ir a 'ranking' solo si el mapa cargado es el pedido. De paso, un estado «cargando» en el selector.

**B6. Con la pregunta fallada, Intro y Espacio pasan a la siguiente aunque el foco esté en otro botón** — minutos
- Dónde: src/ui/PlayHud.tsx:267-286
- Qué pasa: Tras fallar, la pantalla espera a «Siguiente». En ese estado, cualquier Intro o Espacio pasa de pregunta aunque el foco esté en otro botón («Sí, salir», el tema, la vista). Para salir con el teclado hace falta un segundo Intro. Además, con la confirmación de salida abierta las teclas 1 a 9 siguen respondiendo y gastan un intento, y Ctrl+1 cuenta como elegir la opción 1.
- Arreglo: Al principio de onKey, salir si e.ctrlKey, e.metaKey o e.altKey. Tras el caso de Escape, `if (quitting) return` (y añadir quitting a las dependencias). En la rama de Intro y Espacio, salir también si `e.target instanceof Element && e.target.closest('button, a, select')`: «Siguiente» ya tiene el foco y su clic nativo funciona igual.
- Incluye B28, el mismo fallo visto desde otra área.

**B7. Volver a abrir el enlace de una lista compartida deshace los cambios que el alumno le había hecho** — minutos
- Dónde: src/App.tsx:63-66, src/app/share.ts:33, src/app/store.ts:163-166 (saveList)
- Qué pasa: El identificador de la lista sale del contenido del enlace y se conserva al editarla. Al abrir otra vez el mismo enlace (desde el chat de clase o un marcador), saveList sustituye la lista guardada por la original, sin avisar. Se pierden los países añadidos o quitados y el nombre cambiado.
- Arreglo: En App.tsx, guardar solo si no existe ya: `if (!settings.lists.some((l) => l.id === shared.id)) settings.saveList(shared)`, y dejarla elegida igual. Si se quiere poder recuperar la original, que al editar una lista recibida se le dé un id nuevo.

**B8. El reto del día se puede repetir ya sabiendo las respuestas y publicar esa nota en el ranking** — minutos
- Dónde: src/app/store.ts:595-606 (startDaily), src/ui/ResultsPanel.tsx:66, src/app/ranking.ts:13-15
- Qué pasa: La nota guardada es la del primer intento, a propósito («repetirlo no la cambia»), pero el ranking no lo tiene en cuenta. Al pulsar otra vez «Reto del día» salen las mismas diez preguntas en el mismo orden, y el resultado se ofrece para publicar. Sin mala intención, cualquiera que repita queda por delante de quien acertó a la primera. Además, la pantalla dice un 9 y la portada sigue marcando el 0 del primer intento.
- Arreglo: En startDaily, si `useProgress.getState().daily?.date === key`, empezar con reviewOnly: true. rankingOf ya devuelve null para los repasos, y la etiqueta «Reto del día» no cambia porque mira antes `daily`. No evita trampas borrando datos, pero sí el caso normal. Convendría decir en resultados que solo cuenta el primer intento.

**B14. «Dibujo a tinta» con el tema oscuro (el de serie): al acercar el mapa, la barra superior y los rótulos quedan crema sobre casi blanco** — minutos
- Dónde: src/ui/hooks.ts:32; src/ui/MapCanvas.tsx:309-311; src/index.css:870-893 (.feature-label usa --ink y --paper); src/ui/TopBar.tsx:162
- Qué pasa: La capa pinta el mapa con una paleta clara (mar #e8edf3), pero la interfaz sigue en el tema oscuro. En cuanto el mapa llena la pantalla desaparecen «Explorar», «Progreso», «El planeta», el idioma, el botón del tema y, jugando, la marca. En los mapas de país pasa ya en la portada, sin tocar nada. En el móvil no se ven los iconos de Progreso, Tiempo real y menú. Los nombres de montañas, ríos y mares salen crema con halo oscuro sobre blanco y se leen mal. Contraste calculado del crema de la interfaz con el mar de tinta: cerca de 1:1. Afecta a cualquiera que encienda la capa sin haber pasado al tema claro.
- Arreglo: Forzar el tema claro con la tinta, como ya se fuerza el oscuro con el planeta de dibujos. En useTheme: leer `ink = useSettings(s => s.layers.ink)` y devolver `toon ? 'night' : ink ? 'paper' : …`. Desactivar mientras tanto el botón del tema, también en el menú móvil (TopBar.tsx:262). Resuelve además B15 y la descarga del cielo de B22. Probado el tema claro sobre la tinta: todo se lee.

**B15. Con «Dibujo a tinta» en tema oscuro, la leyenda de densidad de población va al revés que el mapa (y también en la imagen descargada)** — minutos
- Dónde: src/ui/MapControls.tsx:193 y 206; src/ui/ExportMenu.tsx:47; src/ui/ProgressPanel.tsx:150; src/engine/palette.ts:369 (INK hereda de PAPER)
- Qué pasa: El mapa a tinta usa los colores de la paleta clara, donde más oscuro es más denso, pero las leyendas toman los del tema, el oscuro, donde más claro es más denso. El mapa pinta >300 hab./km² en marrón oscuro (#93401f) y <10 en crema (#f4ecd2); la leyenda dice >300 = naranja claro (#f5b75a) y <10 = gris azulado oscuro (#3d4654). Quien estudia lee el dato al contrario: Libia y Mauritania, crema, parecen lo más poblado. En clima y en «Mi progreso» los tonos tampoco coinciden («Sin practicar» es azul en la leyenda y crema en el mapa). Se lo lleva también el PNG exportado.
- Arreglo: Lo resuelve B14, porque la paleta de tinta conserva los colores de clima, densidad y dominio de la clara.

**B17. Con temperatura, nubes, lluvia o viento encendidos, el interior del planeta queda tapado por la lámina del tiempo** — minutos
- Dónde: src/engine/shaders.ts:1188-1215 (WEATHER_FRAG no comprueba el corte); el resto de capas sí (líneas 322, 488 y 606)
- Qué pasa: Al abrir el gajo, el mar, los países y las líneas se recortan, pero la lámina del tiempo se sigue dibujando entera por encima del hueco. Las capas de la Tierra se ven teñidas de verde y amarillo y con manchas de lluvia: los colores no coinciden con la leyenda (Corteza, Manto…) y no se distingue el núcleo.
- Arreglo: En WEATHER_FRAG declarar uCut y uCutLon (el material ya los recibe, van en los uniformes compartidos) y descartar al principio de main como hace LINE_FRAG: si uCut > 0.5, vGeo.y > 0 y atan(vGeo.x, vGeo.z) cae entre uCutLon.x y uCutLon.y, discard.

**B18. «Verlo en el globo 3D» no enseña el gajo si se parte del mapa 2D o de una vista acercada** — minutos
- Dónde: src/ui/PlanetDialog.tsx:235-240 (show); src/engine/MapEngine.ts:1016-1080 (setPlanetView) y 1732-1742 (setMode)
- Qué pasa: show llama a setPlanetView cuando el motor aún está en plano: el vuelo hacia el gajo empieza y, un instante después, el efecto de React llama a setMode('globe'), que lanza otro vuelo desde donde estaba la cámara y anula el primero. Con el mapa 2D sobre México aparece la leyenda «Corteza, Manto…» y ningún corte: se ve Centroamérica de noche. Con la atmósfera pasa igual: no se aleja y las capas de fuera quedan cortadas. Además, desde un globo acercado el vuelo no cambia la altura, aunque el comentario dice «con el globo entero a la vista»: solo se ve un primer plano del núcleo.
- Arreglo: En show, getEngine()?.setMode('globe', false) justo antes de setPlanetView(view). En setPlanetView, para 'interior': flyTo({ lon, lat, h: Math.max(this.rig.h, this.rig.globeMaxHeight()) }). Para 'atmosphere': flyTo({ h: Math.max(this.rig.h, this.rig.globeMaxHeight()) * 1.7 }). heightBefore ya devuelve la altura anterior al cerrar la atmósfera.
- Incluye B53, el mismo fallo visto desde otra área.

**B26. En pantallas bajas la columna de controles del mapa se monta sobre la cabecera y el reloj, y un botón deja de poder pulsarse** — minutos
- Dónde: src/ui/MapControls.tsx:315-319 (bottom = pad.bottom + 12, sin límite por arriba); src/ui/primitives.tsx:89 (hoja de 60dvh)
- Qué pasa: Por debajo de 960 px de ancho, la hoja ocupa el 60 % del alto y la columna se apoya encima sin mirar si cabe. Los iconos se dibujan unos sobre otros. La cabecera (z-40) queda por encima de los controles (z-31), así que «Más opciones» sí funciona: el que se pierde es «Vista general». En la tarjeta de la hora, los controles tapan la flecha y parte de los minutos, pero sigue abriéndose si se toca en el centro. Afecta a móviles en horizontal, a móviles pequeños en vertical con la barra del navegador y a portátiles con zoom (1440x900 al 200 % son 720x450 px CSS).
- Arreglo: En pantalla estrecha y baja, poner la columna en fila y a la izquierda: `@media (max-width:59.99rem) and (max-height:50.5rem) { flex-direction:row; left:.75rem; right:auto }`, y lo mismo en el <span> del zoom. Probado en ocho tamaños: ningún control tapado. **Hacer antes B27**, porque el menú de descarga se abre hacia la izquierda y se saldría.
- Incluye B55, el mismo fallo visto desde otra área.

**B27. El menú «Descargar imagen» se sale por arriba en el móvil: hay opciones que no se pueden tocar** — horas
- Dónde: src/ui/ExportMenu.tsx:89 (absolute bottom-0 right-12, sin max-height)
- Qué pasa: El menú mide 274 px y crece hacia arriba desde el botón. Con la hoja abierta no cabe: las primeras opciones quedan fuera de la pantalla o debajo de los botones de la cabecera, y no hay desplazamiento para llegar a ellas. El menú de capas ya resolvió esto con una hoja inferior; este no.
- Arreglo: En pantalla estrecha, enseñarlo en la misma hoja inferior que usa LayersMenu (MapControls.tsx:262-281), como ya dice DESIGN.md. Tiene que ir con createPortal (`.float` lleva backdrop-filter y encerraría un «fixed») y con una referencia a la hoja en el cierre al pulsar fuera; si no, se cierra al tocar un interruptor.

**B29. En euskera y gallego, monedas, idiomas y fechas salen en el idioma del navegador** — horas
- Dónde: src/ui/ExplorePanel.tsx:19-20 y 50-51; src/ui/RealTime.tsx:214-215; src/ui/RankingPanel.tsx:54; src/ui/MapControls.tsx:47; src/ui/ExportMenu.tsx:73
- Qué pasa: Chrome no trae datos de «eu» ni de «gl» en Intl, y entonces usa el idioma del navegador sin avisar. La web en euskera enseña monedas, idiomas y fechas en castellano; con el navegador en otro idioma saldrían en ese. El «fallback: 'none'» del código no lo evita, porque solo cubre códigos desconocidos. Las pruebas no lo ven porque Node sí trae todos los idiomas.
- Arreglo: Generar en el build, con Node (que da «marko bihurgarri bosniarra» y «croata»), los nombres de las monedas e idiomas del atlas para eu y gl, y usarlos cuando supportedLocalesOf(LOCALE) venga vacío. Para las fechas de esos dos idiomas, días y meses propios o formato numérico. Si no se quiere hacer aún: en ese caso, enseñar solo el código de la moneda y ocultar los idiomas.

**B30. El titular de varios mapas de país se corta en alemán y euskera, también en escritorio** — minutos
- Dónde: src/ui/HomePanel.tsx:144-145 (whitespace-nowrap en las dos líneas)
- Qué pasa: Las dos líneas del titular no pueden partirse. Con palabras largas se salen del panel: en escritorio se corta la palabra («Woiwodschaft für Woiwodsc») y en el móvil, además, la hoja se desplaza en horizontal. Es lo primero que se lee en esos mapas.
- Arreglo: Quitar whitespace-nowrap de las dos líneas: «display» ya reparte el texto con text-wrap: balance. Probado en /de/?mapa=pl a 360 px: el titular pasa a tres líneas y desaparece el desplazamiento horizontal.

**B31. Los controles enfocados con Tab quedan escondidos detrás de la fila de «Empezar»** — minutos
- Dónde: src/index.css:267 (.panel, sin scroll-padding); src/ui/HomePanel.tsx:228-230 (pie sticky bottom-0)
- Qué pasa: En la hoja del móvil y la tableta, el navegador desplaza lo justo para que el control enfocado llegue al borde de abajo, y ahí está el pie fijo, que lo tapa del todo. Quien navega con teclado, o con zoom en un portátil, no ve dónde está el foco (WCAG 2.4.11).
- Arreglo: @media (max-width: 59.99rem) { .panel { scroll-padding: 3rem 0 8rem } }

**B32. La leyenda de «Verlo en el globo 3D» tapa «Empezar» en móvil y tableta, y también el tirador si la hoja está plegada** — horas
- Dónde: src/ui/PlanetDialog.tsx:367 (fixed inset-x-3 bottom-3 z-40)
- Qué pasa: Al ver el interior o la atmósfera sobre el globo, la leyenda se coloca abajo del todo, encima de la hoja. Tapa «Empezar», el número de preguntas y parte de los retos. Si se pliega la hoja para ver mejor el planeta, tapa la fila entera que la vuelve a abrir y el botón de descarga. No hay más salida que «Cerrar vista».
- Arreglo: En pantalla estrecha, bottom: pad.bottom + 12 y right-16, y además compacta siempre, no solo en 360x640: los colores en una sola fila que se desliza, sin la frase de ayuda y con «Cerrar vista» como botón de cerrar al final de esa fila (unos 50 px de alto).
- Incluye B54, el mismo fallo visto desde otra área.

**B34. Quien agranda la letra del navegador no agranda los textos principales: las respuestas se quedan en 16 px** — minutos
- Dónde: src/index.css:107 (body { font-size: 16px })
- Qué pasa: Casi todo está en rem, pero el body fija 16 px, y lo que no lleva clase de tamaño lo hereda. Con la letra del navegador agrandada, crece lo secundario y se queda pequeño lo importante: las respuestas de la partida, los nombres de los países en «Explorar», el buscador y los párrafos sin clase. Afecta a quien ve poco (WCAG 1.4.4).
- Arreglo: Cambiarlo a font-size: 1rem. Con la letra de serie no cambia nada.

### Gravedad baja (17)

**B10. En cinco países, el ranking y la mejor nota de Capitales de la portada son de una forma de responder que allí no existe** — minutos
- Dónde: src/ui/HomePanel.tsx:115-118 y 129, src/app/share.ts:67
- Qué pasa: En Bulgaria, Bielorrusia, Chipre, Lituania y Eslovaquia, Capitales solo se juega en el mapa. La portada calcula bien la forma efectiva (`answer`), pero pide el ranking y la mejor nota con `config.answer`. Los enlaces de las páginas de juego (/?mapa=bg&reto=capitales) llegan con «choice», así que «Ranking de este reto» consulta uno que siempre estará vacío, aunque haya resultados en el bueno. Se corrige solo tras jugar una partida.
- Arreglo: Usar la forma efectiva en las dos llamadas: `const played = { ...config, answer }`, y pasar ese objeto a rankingOf y a bestFor.

**B11. «Mejor racha» cuenta los repasos: sale 1 con cero aciertos a la primera** — minutos
- Dónde: src/game/session.ts:340-355
- Qué pasa: La racha se titula «Aciertos seguidos a la primera», pero también sube al acertar un repaso, es decir, un país fallado antes cuya solución se acaba de ver. En resultados se contradice con el recuadro «A la primera».
- Arreglo: No tocar la racha en los repasos: `const streak = review ? session.streak : outcome === 'first' ? session.streak + 1 : 0`.

**B12. Progreso: practicar una zona sin preguntas no hace nada y cambia la partida elegida** — minutos
- Dónde: src/ui/ProgressPanel.tsx:187-190, src/app/store.ts:577-593
- Qué pasa: En Progreso, con «Habitantes» elegido, pulsar una lista propia corta (menos de cuatro países comparables) no abre nada ni explica por qué: start() sale en silencio. Pero ya ha guardado ese reto, esa lista y 20 preguntas como elección de la portada, donde «Empezar» aparece apagado.
- Arreglo: En ProgressPanel, por fila: `const playable = answersOf(atlas, modeDef(mode, atlas.map), scope.countries).length > 0`, y poner disabled={!playable} en el botón (sin el «Practicar →» del hover).

**B13. «Jugar este reto» desde el ranking de «50 países principales» lleva a Europa si se ha borrado esa lista** — minutos
- Dónde: src/ui/RankingPanel.tsx:103, src/game/config.ts:207
- Qué pasa: La lista de ejemplo se puede eliminar, pero sus rankings siguen en la pantalla Ranking. Al pulsar «Jugar este reto», la zona no existe y la configuración cae sin aviso en Europa: se juega otro reto y el resultado va a otro ranking. No hay forma de recuperar la lista.
- Arreglo: En onPlay, si la zona es SAMPLE_LIST.id y no está en `lists`, llamar antes a saveList(SAMPLE_LIST).

**B19. Al cambiar de mapa con el interior o la atmósfera a la vista, la leyenda del planeta se queda puesta sobre un mapa normal** — minutos
- Dónde: src/ui/PlanetDialog.tsx:233-246 (onGlobe); src/ui/MapCanvas.tsx:276-284 (el motor se vuelve a crear)
- Qué pasa: Al pasar a otro mapa se crea un motor nuevo, sin corte ni atmósfera, pero el botón conserva onGlobe. Sobre las regiones de Francia sigue la tarjeta «Corteza, Manto superior, Núcleo externo… Gira el globo para verlo desde otro lado», y tapa la parte de abajo del mapa hasta que se pulsa «Cerrar vista».
- Arreglo: En PlanetButton, leer el mapa (const map = useApp(s => s.atlas?.map)) y añadir useEffect(() => setOnGlobe(null), [map]).

**B20. El tramado de «Dibujo a tinta» se convierte en lunares grandes en los países pequeños y al acercarse** — minutos
- Dónde: src/engine/shaders.ts:458-465 (stipple, tope de 2400 filas)
- Qué pasa: El número de filas de puntos tiene un tope de 2400 (una cada 8 km). A partir de ahí los puntos dejan de afinarse y crecen con el zoom. Con el acercamiento máximo del mundo son manchas separadas unos 26 px; en Chipre, ya en la vista de entrada, son discos de unos 15 px que parecen marcadores de ciudades, y al máximo, de unos 35 px. Afecta a los mapas de países pequeños, donde la cámara se acerca más.
- Arreglo: Subir el tope del clamp de 2400 a unas 65536 filas (con minHeight 0,03 a 900 px de alto hacen falta unas 29 000; con pantalla 2x, el doble) y reducir la celda antes del hash, como ya hace twinkle: vec2 cell = mod(vec2(mod(col, cols), row), 289.0), para no perder precisión con números grandes.

**B21. Con «Dibujo a tinta» no se ven las capas de corrientes ni de nubes: pintan blanco sobre blanco** — horas
- Dónde: src/engine/shaders.ts:334 (vetas de corrientes, se suman) y 1194-1198 (nubes); src/engine/palette.ts:336
- Qué pasa: Las vetas de las corrientes se suman al color del mar, que en tinta ya es casi blanco: se saturan y solo se adivinan donde es de noche. Las nubes van de blanco a gris muy claro sobre un mapa gris muy claro: no se distingue lo cubierto de lo despejado, solo contornos. El interruptor está encendido y el mapa no enseña el dato.
- Arreglo: Corrientes: con uInk > 0.5, restar en vez de sumar (water -= la misma expresión por un factor de 0,6 aproximadamente). Nubes: pasar a la lámina un uniforme que diga si hay tinta (el nombre uInk ya está ocupado ahí por el color del viento) y mezclar entonces hacia un gris azulado medio, por ejemplo vec3(0.55, 0.62, 0.72).

**B23. Con el globo girando en la portada, el país señalado y su ficha se quedan en el que había al principio** — minutos
- Dónde: src/engine/MapEngine.ts:2249-2252 (giro automático en stepCamera)
- Qué pasa: El giro mueve el globo bajo un ratón quieto, pero nadie vuelve a mirar qué hay debajo. La ficha sigue diciendo el nombre, la hora y la población de un país que ya no está bajo el cursor. En un atlas para aprender, la ficha señala el país equivocado.
- Arreglo: En esa rama de stepCamera, tras mover rig.lon, llamar a hoverAt con lastPointer unas cuatro veces por segundo, no en cada fotograma. Hacerlo después de B16, porque hoverAt pide fotograma desde dentro de tick.

**B33. El aviso de cookies tapa los controles de la partida en tableta, móvil horizontal y portátil pequeño** — minutos
- Dónde: public/consent.js:90 y 96 (@media (max-width:40rem))
- Qué pasa: El propio código dice que en el móvil el aviso va arriba para no tapar «Empezar», pero el corte está en 640 px y la hoja inferior dura hasta 960. Entre medias, en la primera visita, el aviso cae encima del pie de la hoja. A 1024x768 tapa zonas y números de pregunta del panel izquierdo. Además se añade al final del documento sin recibir el foco: con teclado cuesta 52 tabulaciones llegar a «Rechazar».
- Arreglo: Corte a 59.99rem y, en ancho, @media (min-width:60rem){ .swm-consent{ left:auto; right:6rem; max-width:25rem } }: probado a 960, 1024 y 1280, no tapa ningún botón. Más document.body.prepend(banner).

**B35. El sello «A repasar» o «Con ayuda» tapa parte de la pregunta y del nombre en el móvil** — minutos
- Dónde: src/ui/PlayHud.tsx:388-396 (absolute right-4 top-[3.1rem] bg-surface)
- Qué pasa: El sello se coloca a una altura fija que coincide con la línea de la pregunta y el borde de arriba del nombre. En el móvil tapa letras justo cuando se lee la solución, y como lleva una máscara con agujeros, el texto de debajo se mezcla con el suyo.
- Arreglo: El mismo cambio pero más abajo: «max-wide:top-auto max-wide:-bottom-9». Probado a 390x844: no pisa ningún texto de la tarjeta.

**B36. Los nombres largos se salen del botón de respuesta en móviles de 360 px** — minutos
- Dónde: src/ui/PlayHud.tsx:164 y 182
- Qué pasa: Con dos columnas quedan unos 106 px para el texto. Una palabra más larga no se parte y pasa por encima del borde del botón, hasta el de al lado.
- Arreglo: Envolver option.label en <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">. Con el lang de la página, Chrome y Safari parten con guion donde tienen diccionario.

**B37. En alemán, «Schließen» de la ventana «El planeta» queda cortado en el móvil** — minutos
- Dónde: src/ui/PlanetDialog.tsx:298-306 (span ml-auto flex sin flex-wrap)
- Qué pasa: Los dos botones van en una fila que no se parte. En alemán no caben, el botón de cerrar se sale por la derecha y la ventana gana desplazamiento horizontal. Con el dedo no hay Escape: hay que atinar en el trozo visible o tocar fuera, en un margen de unos 12 px.
- Arreglo: Añadir flex-wrap y justify-end a ese <span>.

**B38. En alemán, «Weiterspielen» se sale de la tarjeta al preguntar si se sale de la partida (360 px)** — minutos
- Dónde: src/ui/PlayHud.tsx:307-318
- Qué pasa: La fila «¿Salir de la partida?» no se parte. En alemán el botón de seguir jugando sobresale y la tarjeta lo recorta. Se puede pulsar, pero parece roto.
- Arreglo: Acortar la traducción a «Weiter», o añadir flex-wrap al contenedor de la línea 308.

**B39. Una lista de estudio con nombre largo se sale del panel, también en escritorio** — minutos
- Dónde: src/ui/ScopeChips.tsx:28 y 47-53 (shrink-0 sin recorte); src/ui/ProgressPanel.tsx:223-226; src/ui/PlayHud.tsx:322 (icono sin shrink-0)
- Qué pasa: El nombre admite 60 caracteres. En la portada y en «Explorar» el botón de la lista no se encoge ni recorta: se corta en seco en el borde del panel, sin puntos suspensivos, y no se puede leer el final. En «Progreso», un nombre sin espacios hace la hoja del móvil de 919 px de ancho. En la partida, el icono del reto se encoge hasta casi desaparecer.
- Arreglo: ScopeChips: max-w-full en el botón y <span className="truncate"> en el nombre, con el nombre también en el title. ProgressPanel: min-w-0 y truncate en el rótulo. PlayHud: className="shrink-0" en el icono.

**B40. Con zoom en el móvil, «Más opciones» se sale de la pantalla y se pierden idioma, tema, ranking y planeta** — minutos
- Dónde: src/ui/TopBar.tsx:158 (cabecera flex sin permitir que se parta)
- Qué pasa: La cabecera necesita 310 px. Por debajo de ese ancho, el último botón queda fuera, y la página no se puede desplazar en horizontal porque el body lleva overflow hidden. Un móvil de 390 px con zoom del 150 % se queda en 260. En esa pantalla no hay otro sitio donde cambiar de idioma o de tema.
- Arreglo: Mejor la segunda opción: por debajo de 20rem, ocultar en la cabecera «Tiempo real» y Globo/Mapa y ponerlos dentro del menú «Más opciones». Quitar solo «Tiempo real» no basta: a 260 px faltarían unos 6.

**B41. Tres páginas alemanas se desplazan en horizontal en el móvil por el título** — minutos
- Dónde: scripts/build-pages.mjs:87 (h1 sin partición de palabras)
- Qué pasa: El h1 mide 2 rem como mínimo y las palabras alemanas largas no caben. La página queda más ancha que la pantalla.
- Arreglo: Añadir a h1 y h2: hyphens:auto; overflow-wrap:break-word. Las páginas ya llevan su lang. Probado en las tres páginas.

**B59. Los tamaños y alineaciones que se ponen a los botones no se aplican** — minutos
- Dónde: src/index.css:347-420 (.btn fuera de capa); se nota en src/ui/TopBar.tsx:256 y :262, src/ui/PlanetDialog.tsx:258, src/ui/HomePanel.tsx:233, src/ui/PlayHud.tsx:335, src/ui/RankingPanel.tsx:110
- Qué pasa: `.btn` está fuera de `@layer`, y en Tailwind 4 eso gana a las utilidades. Todo `min-h-*`, `px-*`, `gap-*` y `justify-*` sin `!` sobre un `.btn` se ignora. A la vista: las opciones del menú del móvil salen centradas y con los iconos desalineados; «Empezar» mide 44 px y no los 48 o 52 escritos; y «Volver» queda metido hacia dentro respecto a los textos del panel.
- Arreglo: justify-start! en los tres botones del menú (incluido el de PlanetButton) y, en «Empezar», min-h-12! wide:min-h-13!

## Rendimiento (9)

### Gravedad media (4)

**B16. Tras un vuelo que acaba con el ratón sobre otro país, el motor dibuja dos veces cada fotograma y no para** — minutos
- Dónde: src/engine/MapEngine.ts:2189-2191 (tick), 2150-2154 (invalidate), 2234 (hoverAt al acabar el vuelo)
- Qué pasa: tick pone raf a 0 y, al terminar un vuelo, llama a hoverAt. Si cambia el país señalado, retarget llama a invalidate, que pide un fotograma. Al final del mismo tick, como el mapa sigue en marcha, se pide otro y se pisa el número del primero: quedan dos bucles vivos. En la portada el globo gira siempre, así que no se paran nunca. Duplica el trabajo de la gráfica y la batería en la pantalla más visitada. No es A27, que trata de dibujar sin que nada se mueva.
- Arreglo: En tick, línea 2190: if (!this.raf) this.raf = requestAnimationFrame(this.tick); y dejar this.lastFrame = now detrás. Comprobado por lectura, sin ejecutar.

**B42. Dos animaciones CSS de box-shadow (el punto «Tú» y el Sol) mantienen ocupada la página con el mapa quieto** — minutos
- Dónde: src/index.css:727, src/index.css:731, src/index.css:828, src/index.css:845; src/ui/RealTime.tsx:180 y 199
- Qué pasa: `.you-dot` (you-pulse) y `.sun-marker` (sun-glow) animan `box-shadow` sin fin. El navegador recalcula estilos 60 veces por segundo, aunque el motor baje a unos 9 fotogramas por segundo para gastar menos. El Sol se sigue animando también cuando está oculto detrás del globo (`data-hidden`). Con «reducir movimiento» el mapa se para del todo (0 fps), pero you-pulse sigue: la regla general le pone 0,01 ms de duración y no le quita el `infinite`. Afecta a la batería de quien deja abierta la portada, Explorar, Progreso o Listas con el tiempo real puesto, que es como viene de serie. En la partida no ocurre.
- Arreglo: Que el pulso termine: `animation: you-pulse 2.2s ease-out 4`. Quitar sun-glow o, como mínimo, `[data-hidden] .sun-marker { animation: none }`. Añadir `animation-iteration-count: 1 !important` a la regla de movimiento reducido. Pasar el pulso a transform y opacity no basta: lo he probado y alivia el hilo (2,1 %), pero el proceso gráfico sigue en el 17,5 %. Ahorro esperado en reposo: unas 5 veces menos CPU en la página y en el proceso gráfico.

**B43. Las cinco texturas en escala de grises se suben como RGBA: cuatro veces más memoria gráfica de la necesaria** — minutos
- Dónde: src/engine/MapEngine.ts:487, 510, 1547, 1602, 2175 (se crean en image(), línea 634); se leen con .r en src/engine/shaders.ts:299, 308, 491 y 529
- Qué pasa: depth, seabed, relief, relief-hd y nightlights son grises y el sombreador solo usa su canal rojo, pero se guardan con cuatro canales y con mipmaps. De entrada, las texturas del mapa ocupan 139 MB. Al acercarse entra relief-hd (8192×4096), que ella sola son 171 MB, y se llega a 267 MB. Pesa sobre todo en móviles, donde el sistema retira el contexto WebGL cuando falta memoria. Cada subida bloquea además el hilo principal, y se repiten al cambiar de mapa.
- Arreglo: Importar `RedFormat` de three y poner `textura.format = RedFormat` junto a cada `colorSpace = NoColorSpace` de esas cinco texturas. No hay que tocar los sombreadores ni los ficheros. La Vía Láctea, las corrientes y la foto de satélite tienen color y se quedan como están.

**B44. El cielo es la mitad de la descarga de la primera visita y retrasa el relieve y el mar** — horas
- Dónde: src/app/store.ts:533-536; src/engine/MapEngine.ts:1568-1590; public/data/milkyway.webp
- Qué pasa: La Vía Láctea (1,46 MB) y las estrellas (370 kB) se piden a la vez que la profundidad, el fondo marino y el relieve, y compiten con ellos por la conexión. En una red lenta el globo se queda más rato sin relieve ni fondo marino para traer un fondo tenue. Un móvil recibe además la misma imagen de 4096×2048 que un monitor. A60 solo trata el mapa plano; esto pasa en la vista de serie, con globo y tema oscuro.
- Arreglo: Regenerar milkyway.webp a 2048×1024 con build-milkyway.py para todas las pantallas (unos 540 kB a calidad 90, en vez de 1.458). Comparado con el reloj congelado, en la portada no se distingue; falta mirar el cielo a pantalla completa. Después, si se quiere, pedir milkyway.webp y stars.bin cuando acaben las demás imágenes, en `load` y en `loadSky`.

### Gravedad baja (5)

**B22. Con «Dibujo a tinta» se descargan unos 2,2 MB de cielo y relieve que no se ven, y las estrellas se siguen procesando en cada fotograma** — horas
- Dónde: src/app/store.ts:534-535; src/ui/MapCanvas.tsx:243; src/engine/MapEngine.ts:1540-1545, 2173-2176 y 1568-1588
- Qué pasa: INK pone estrellas y relieve a 0, pero el motor nace con la paleta del tema y en su constructor ya pide el cielo; además load adelanta la Vía Láctea y el relieve mirando solo los interruptores. Se bajan milkyway.webp (1,46 MB), stars.bin (447 kB), stars-bright.bin (50 kB) y relief.webp (201 kB), y al acercarse también relief-hd.webp. Las dos nubes de estrellas (82 922 puntos) siguen visibles en la escena con brillo 0. Los interruptores «Relieve», «Estrellas», «Reflejo del agua» y «Profundidad del mar» siguen encendidos y no hacen nada.
- Arreglo: Hacer B14: con el tema claro forzado ya no se piden la Vía Láctea ni las estrellas. Después, en store.ts:534, `if (layers.relief && !layers.ink)`; en setRelief y en tick (relief-hd), exigir this.palette.relief > 0 y volver a llamar a setRelief desde setPalette al cambiar de paleta. Si se ocultan mallas: puntos de estrellas con visible = uStars > 0 && morph > 0.7, y cuadrado del cielo con visible = (uStars > 0 || skyToon > 0) && morph > 0.7.

**B45. three calcula la esfera envolvente de cada malla en el primer fotograma, y no sirve para nada** — minutos
- Dónde: src/engine/MapEngine.ts:696 (add); también 1005, 1254, 1283 y 1347
- Qué pasa: Todos los objetos llevan `frustumCulled = false`, pero al ordenarlos three llama igualmente a `computeBoundingSphere()` si la geometría no tiene esfera. Recorre todos los vértices de países, paredes y mar, y después las estrellas. Ocurre en el hilo principal dentro del primer dibujo, y otra vez cada vez que se cambia de mapa. Medido con la CPU 4 veces más lenta: entre 42 y 84 ms.
- Arreglo: En `add()`: `object.geometry.boundingSphere ??= new Sphere();` (importar `Sphere` de three). El orden de dibujo lo sigue marcando renderOrder. Lo mismo en los otros cuatro sitios que ponen frustumCulled a mano. Ahorro: en torno a 0,1 s de bloqueo en un móvil modesto.

**B46. En la segunda visita, las texturas de /data vuelven a preguntar al servidor** — horas
- Dónde: vercel.json:15 y 19; src/atlas/atlas.ts:205; src/engine/bitmaps.ts; vite.config.ts (precarga de atlas.json)
- Qué pasa: Vercel responde con la cabecera `Age` (de 1 a 11 días en lo medido) y el navegador la resta del max-age de una hora, así que los ficheros llegan ya caducados. Con el service worker, que es lo normal, el efecto se queda en una ida y vuelta (304, sin volver a bajar datos) por cada textura en la segunda visita; desde la tercera sale todo de su caché.
- Arreglo: Ampliar el arreglo ya propuesto en A59 (main.tsx, `controllerchange` con `{ once: true }`) para que vuelva a pedir a través del service worker todo lo ya cargado de /data/, no solo los .json. Son respuestas 304, casi sin datos, y la segunda visita ya sale entera de la caché. Minutos en vez de horas, sin tocar direcciones ni vercel.json.

**B47. El service worker descarga en la primera visita los nueve diccionarios de los otros idiomas** — minutos
- Dónde: public/sw.js:14-35 (ASSET_REF y discoverAssets)
- Qué pasa: Para dejar la aplicación lista sin conexión, sigue todos los .js que aparecen citados en el código, y ahí están los diccionarios de los diez idiomas. Quien entra en español baja también alemán, chino, euskera y el resto. No le sirven sin conexión, porque las portadas /de/ o /zh/ no se guardan. Se bajan mientras el mapa aún está trayendo sus texturas.
- Arreglo: El filtro propuesto en discoverAssets y, en el mismo cambio, que el arreglo de A59 en main.tsx vuelva a pedir también los /assets/ ya cargados: `/^\/(data|assets)\//.test(new URL(name).pathname)`. El diccionario en uso sale de la caché HTTP y queda guardado en la del service worker.

**B48. planetLayers es en realidad la librería de animación entera, precargada para cinco fundidos** — minutos
- Dónde: src/ui/primitives.tsx:1 y 82; src/ui/PlayHud.tsx:2, 89, 297 y 399; src/ui/RealTime.tsx:1 y 243; src/App.tsx:1
- Qué pasa: El nombre del fichero engaña. De sus 173 kB, 134 kB son motion (motion-dom y framer-motion) y solo 2,4 kB son los datos de las capas del planeta. Se precarga porque lo comparten App y MapCanvas. Se usa el componente `motion` completo, que trae arrastre y animación de disposición, cuando solo hay cinco elementos con entrada y salida de opacidad y posición.
- Arreglo: Envolver App en `<LazyMotion features={domAnimation} strict>` y cambiar `motion.p`, `motion.div` y `motion.aside` por `m.p`, `m.div` y `m.aside` de `motion/react-m`. No añade dependencias. Ahorro: 49 kB de código y unos 13,5 kB de descarga; en tiempo, alrededor de una décima en una red lenta.

## Diseño (10)

### Gravedad media (5)

**B9. El botón Atrás del navegador saca de la web en vez de volver a la pantalla anterior** — horas
- Dónde: src/app/store.ts:561-575 (go), src/App.tsx:69
- Qué pasa: Las pantallas (jugar, resultados, explorar, progreso, listas, ranking) no entran en el historial. En Android, el gesto de volver desde Progreso o en mitad de una partida abandona la web sin preguntar, aunque el botón «Salir» sí pide confirmación. Al volver con «Adelante» aparece la portada y la partida se ha perdido. Lo ya respondido no se pierde, porque se guarda respuesta a respuesta; se pierde la partida en curso.
- Arreglo: Al salir de 'home' hacia otra pantalla, un solo history.pushState con la misma dirección. En popstate: si se está jugando, volver a poner la entrada y abrir «¿Salir de la partida?»; si no, go('home'). Al volver a la portada desde la interfaz, history.back() para no acumular entradas. La confirmación es hoy estado local de PlayHud (`quitting`): hay que subirla al almacén o escuchar popstate dentro de PlayHud.

**B24. En el tema oscuro, la barra superior no tiene fondo y se lee mal sobre mapas claros, también sin la tinta** — minutos
- Dónde: src/ui/TopBar.tsx:162 (header) y sus botones btn-ghost
- Qué pasa: Los textos de la barra (crema) van directamente sobre el mapa. Con el globo entero caen sobre el cielo oscuro, pero al acercarse quedan sobre los colores pastel del mapa político, sobre la arena de la foto de satélite o sobre los amarillos de la capa de temperatura, y cuesta leer «Explorar», «Progreso» y «El planeta». Le pasa también al enlace «Apoya el proyecto», abajo a la derecha. Los botones con caja (Globo 3D / Mapa 2D) sí se leen.
- Arreglo: El mismo degradado, pero solo cuando no se está jugando (`!playing`), o en un elemento aparte, fijo arriba, sin eventos de puntero y con z-index por debajo de los paneles y de la tarjeta de la pregunta (por ejemplo z-[16], justo sobre los rótulos del mapa, que van en 15).
- Incluye B52, el mismo fallo visto desde otra área.

**B49. El mapa de climas y el de densidad se quedan sin leyenda al cerrar el menú de capas** — horas
- Dónde: src/ui/MapControls.tsx:186-216 (leyendas), :221-225 (orden dentro del menú), :250 y :262 (solo existen con el menú abierto)
- Qué pasa: Al encender «Colorear por clima» o «Densidad de población», la leyenda sale al final del menú, después de Meteorología, Espacio, Líneas y Aspecto. En el móvil hay que bajar 614 px dentro de la hoja para verla. Al cerrar el menú desaparece, así que el estudiante ve países morados, verdes y naranjas sin saber qué significan. La descarga PNG sí lleva leyenda; la pantalla no. La temperatura y los satélites la tienen junto a su interruptor, pero también se pierde al cerrar.
- Arreglo: Sacar los bloques de clima y densidad a un componente MapLegend y pintarlo sobre el mapa mientras la capa esté encendida y no se juegue: `float fixed z-20 px-3 py-2`. En el móvil, `left-3` y `bottom: pad.bottom + 12`, sin llegar a los controles; en ancho, `right-20 bottom-4`. Más barato, a medias: pasar cada leyenda como `extra` de «Datos por país», como ya hace weatherLegend. Evita bajar, pero no que se pierda al cerrar. Contar con B32: las dos leyendas ocuparían el mismo sitio sobre la hoja.

**B50. Al terminar una partida en el móvil, «Repasar fallos» y «Otra partida» quedan fuera de la pantalla** — minutos
- Dónde: src/ui/ResultsPanel.tsx:182-195
- Qué pasa: La acción que más ayuda a aprender va detrás de la nota, cinco recuadros, el ranking y la lista de fallos. En la primera pantalla del resultado no hay ningún botón para seguir. Además, al plegar la hoja no queda ninguno, porque esta fila no lleva `data-sheet-foot`. En la portada, «Empezar» sí está siempre a mano.
- Arreglo: Dar a esa fila el mismo pie pegajoso que en HomePanel.tsx:228-230: `data-sheet-foot` y `sticky bottom-0 z-10 -mx-5 mt-5 border-t border-rule bg-surface px-5 py-3 wide:static wide:mx-0 wide:mt-7 wide:border-0 wide:bg-transparent wide:p-0`. En el móvil, «Cambiar de reto» puede ir fuera del pie, debajo, para que este ocupe una sola fila.

**B56. El botón principal de las páginas estáticas no se lee bien en tema oscuro (2,48:1)** — minutos
- Dónde: scripts/build-pages.mjs:93 (.cta)
- Qué pasa: El texto crema (#fff7ee) es fijo, pero en oscuro el fondo pasa a #ff7654. Es la única llamada a la acción de quien llega desde un buscador a países, juegos, capas o la 404. En la aplicación el mismo botón lleva texto oscuro.
- Arreglo: Añadir `--on-accent:#fff7ee` a las variables claras y `--on-accent:#1d0d08` a las oscuras, y dejar `.cta { background:color-mix(in srgb, var(--accent) 88%, black); color:var(--on-accent) }`, como `.btn-accent` en src/index.css.

### Gravedad baja (5)

**B25. Jugando con «Dibujo a tinta» casi no se distingue qué países entran en el reto** — minutos
- Dónde: src/engine/palette.ts:320-321 (INK_STYLES: blank y muted)
- Qué pasa: Los países que se preguntan (#e0e6ee) y los que quedan fuera (#e7ecf2) tienen un contraste de 1,06:1 entre sí, y los de fuera, 1,01:1 con el mar. En la paleta clara es 1,27:1. En un reto de África, España y Argelia se ven casi iguales.
- Arreglo: Oscurecer muted (por ejemplo #c3ccd8) y aclarar blank hacia el papel (#f4f6f9), que es la misma relación que tiene PAPER.

**B51. En el móvil no se ve que hay que elegir zona: el paso 2 empieza por debajo del pie** — horas
- Dónde: src/ui/HomePanel.tsx:140-146, :155, :165 y :211-213
- Qué pasa: Quien llega nuevo ve el paso «1 Reto» y el botón Empezar, y nada indica que la partida será solo de Europa salvo «Todos (50)». Las zonas quedan tapadas por el pie y el enlace «Estúdialos antes de jugar», cortado. En 360×640 solo se ve la primera de las tres filas de retos, porque el pie se parte en dos líneas.
- Arreglo: Por debajo de «wide»: ocultar el rótulo «Atlas interactivo…» y los tres subtítulos de grupo, y márgenes de sección a mt-3, sin tocar el titular. Probado a 390x844: las zonas pasan a y=748 y el pie empieza en 775, así que asoman y se entiende que hay más. Para verlas enteras, reducir el titular un poco, pero en dos líneas.

**B57. Las páginas estáticas y el aviso de cookies parecen de otra web: ni el tema elegido ni las fuentes de la marca** — horas
- Dónde: scripts/build-pages.mjs:78-82, :86-88, :147-148; public/consent.js:92 y :98
- Qué pasa: La aplicación arranca siempre de noche y recuerda el tema elegido. Las páginas solo miran el del sistema: con el sistema en claro se pasa del cielo oscuro a una página crema al pulsar «Privacidad» o «Países y capitales», aunque se haya elegido el oscuro. Los títulos salen en Georgia y el texto en la fuente del sistema, no en Besley y Atkinson. El aviso de cookies, lo primero que ve quien llega, también usa la del sistema. La barra del navegador es siempre crema (`theme-color` fijo).
- Arreglo: consent.js: separar el atajo en font-size, line-height y font-weight más font-family:inherit. En las páginas, tema.js que aplique el tema solo si hay uno elegido a mano en «mapamundi:ajustes»; si no, seguir con el del sistema. Las dos fuentes, como se propone.

**B58. «Toca el país en el mapa» parece un botón y no lo es** — minutos
- Dónde: src/ui/PlayHud.tsx:420-423 (indicación) y :425-432 («No lo sé»)
- Qué pasa: La instrucción y el botón «No lo sé» van juntos y tienen la misma píldora, borde, altura e icono. La que destaca más es la que no hace nada: pulsarla no responde. A un menor en su primera partida le invita a tocar ahí y no en el mapa.
- Arreglo: Quitar la píldora del dock y dejar solo «No lo sé». La instrucción pasa a la tarjeta, donde hoy pone solo «intentos»: con respuesta en el mapa y sin fallos, mostrar `text.tap`. La frase ya está traducida. Si los intentos necesitan nombre, se queda en el `title` que ya tienen.

**B60. Mientras carga el globo queda un hueco oscuro con un «Tú» suelto** — horas
- Dónde: src/ui/MapCanvas.tsx:400 y :427; src/engine/MapEngine.ts:607-615
- Qué pasa: El lienzo y los marcadores se dan por listos al crear el motor, pero el primer dibujo espera a que terminen de compilarse los sombreadores. Entre tanto se ve el panel completo, una zona vacía y el punto «Tú» flotando en la nada. La transición de entrada del mapa se gasta con el lienzo en blanco y el globo aparece de golpe. Nada dice que está cargando.
- Arreglo: Que el motor emita un aviso al terminar `ready()` y guardar en MapCanvas un estado `drawn`. Usarlo en la opacidad del lienzo y para mostrar RealTimeMarkers y ScaleRuler. Mientras sea falso, enseñar en el hueco libre el logotipo girando con «Desplegando el atlas…», que ya existe y está traducido en Loading (src/App.tsx:36-41).

## Hallazgos de noviembre

De los 96 de `auditoria-completa-2026-11-14.md`, 17 estaban arreglados, 2 a medias (A40 y A77) y 77 pendientes. De los pendientes, 30 merecían la pena; el detalle está en aquel informe.

**Arreglados el 31-dic-2026, los 12 de juego y de datos:** A21, A23, A24, A25, A26, A44, A45, A46, A47, A48, A80 y A81. Además:

- Con A26 se quitan también los artículos «o» y «a» del gallego y el portugués: «Habana» fallaba para «A Habana».
- Con A48 valen en los diez idiomas Cotonou (Benín) y Melekeok (Palaos), que solo valían en algunos.
- En el mapa de Croacia, Zagreb ya sale traducida en italiano y en chino, y Gospić en chino (**A49**), y «Panamá» deja de valer como errata de Manama.
- Con A25 se descuentan también, en el reto de capitales de ocho países, las unidades que A23 deja de preguntar.
- Serbia, 77.474 km² (CIA, *The World Factbook*, archivo de 2023, sin Kosovo). La Oficina de Estadística de Serbia publica otro total (88.499 km² con Kosovo y 10.910 km² de Kosovo), que daría 77.589.

**Arreglados el mismo día, los otros 18:**

- **Interfaz y accesibilidad:** A32, A35, A38, A64, A71 y A79. Con lector de pantalla se oyen la pregunta, lo fallado, los intentos que quedan y la solución. En un móvil en horizontal las respuestas van en una fila: sin solapes a 844×390 y a 667×340.
- **Textos:** A51, A52, A54 y A55.
- **Rendimiento y carga:** A27 (en pausa, la portada pasa de 60 a unos 9 dibujos por segundo, y el giro se reanuda solo), A28 y A61. En el tema claro, un toque en el mar podía parar el giro para siempre: arreglado también.
- **Servidor y privacidad:** A11, A13, A74 y A78. `db-init.mjs --probar` no se ha vuelto a ejecutar: habla con la base real.

**A73**, también el 31-dic-2026: Vercel no pasa el dominio a un despliegue nuevo hasta que la CI de GitHub termina bien (*Deployment Check* en el panel). No alarga la compilación. Por ver en el primer despliegue. Con esto no queda ninguno de los 30.

## Comprobado y sin problemas

- **Juego:** partidas completas de casi todos los retos, en el mundo, en cuatro mapas de país y en geografía física. Las respuestas sin tildes ni letras especiales valen en los diez idiomas.
- **Motor:** sin fugas al encender y apagar capas ni al cambiar de mapa; se recupera al perder el contexto WebGL.
- **Páginas estáticas:** 971 HTML sin enlaces rotos, con un solo h1, `lang` correcto e imágenes con texto alternativo.
- **Chino:** las pantallas principales, sin cortes ni solapes propios del idioma.
- **Coste por fotograma en escritorio:** 1 a 3 ms de JavaScript, también con muchas capas a la vez.
- **Descartado tras probarlo:** quitar la comprobación de dibujo por software no ahorra nada, y sacar los comentarios de los sombreadores ahorraría solo unos 9 kB.

## Sin cubrir

- Móvil real, Safari y Firefox: todo se midió en Chrome de escritorio con emulación, y la máquina estaba muy cargada, así que los tiempos absolutos son orientativos.
- Lector de pantalla real y teclado en pantalla.
- Sincronización y ranking contra el servidor real: solo con respuestas simuladas.
- Starlink, las teselas de detalle y las capas del tiempo tras horas con la página abierta.
