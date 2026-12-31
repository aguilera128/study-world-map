# Study World Map — guía para agentes y colaboradores

Atlas interactivo para estudiar geografía jugando (países, capitales, banderas, climas, población,
geografía física, el planeta por dentro y por fuera). Producción: https://www.studyworldmap.com.
El README cuenta qué hace y cómo está hecho el mapa; el diseño visual está en [DESIGN.md](DESIGN.md).
Este fichero recoge lo que hay que saber para tocar el proyecto sin romper nada.

## Lo esencial

- **Stack:** Vite 8, React 19, TypeScript estricto, Zustand, Tailwind CSS 4, three.js con sombreadores
  GLSL propios, Motion. Node 24. Pruebas con Vitest.
- **Gestor de paquetes: pnpm.** Nunca npm ni npx.
- **Despliegue:** Vercel, automático con cada push a `main`. CI en GitHub Actions (`.github/workflows/ci.yml`).
  Antes de `git push` se pregunta siempre.
- **Commits:** Conventional Commits, en español, sin firmas de agentes ni `Co-Authored-By`.
- **Antes de dar algo por terminado:** `pnpm typecheck`, `pnpm test` y `VERCEL=1 pnpm build`
  (el build de Vercel falla si faltan los datos del titular, que salen de variables de entorno).
- **Código abierto (AGPL-3.0).** Nada propio de un despliegue va en el repositorio: el dominio, el
  correo, el enlace de donación, la web del autor, el contenedor de Tag Manager, el almacén de teselas y los datos del
  titular salen de variables de entorno (`.env.example`; las leen `scripts/data/sitio.mjs`,
  `vite.config.ts` y `src/app/site.ts`). Sin valor, lo que depende de cada una se apaga. `index.html`
  y `scripts/data/llms.txt` llevan `%VITE_SITE_URL%`; `public/robots.txt` y `public/llms.txt` se generan.
- **No añadir dependencias sin preguntar.** Casi todo se resuelve con lo que hay.

## Comandos

```bash
pnpm dev        # genera atlas y páginas y arranca en http://localhost:5173
pnpm build      # atlas + páginas + tsc + vite build
pnpm test       # vitest
pnpm typecheck
pnpm atlas      # solo regenera public/data (atlas del mundo, de España y de geografía física)
```

## Estructura

```
api/sync.ts            función de Vercel: sincronización del progreso por código (Neon)
api/ranking.ts         función de Vercel: los diez mejores resultados de cada reto (Neon)
api/tiempo.ts          función de Vercel: el tiempo de ahora para las capas de meteorología (NOAA y NASA)
api/satelites.ts       función de Vercel: los elementos orbitales de la capa de satélites (CelesTrak)
scripts/               generadores de datos y de páginas estáticas (se ejecutan a mano o en el build)
scripts/data/          fuentes editables: países, idiomas, legales, temario físico, correcciones
public/data/           datos generados que sí van al repositorio (texturas, capas, atlas físico)
src/atlas/             carga del atlas y triangulación (sin React ni three.js, con pruebas)
src/game/              lógica pura: retos, partida, progreso, población, clima (con pruebas)
src/game/countryMaps.ts  los países que se estudian por dentro (España, EE. UU., Francia…): solo datos
src/engine/            motor del mapa: MapEngine, cámara, sombreadores, paletas, rótulos
src/app/               estado (Zustand), sincronización, exportar imagen, hora
src/weather/           el tiempo de ahora: lectura del modelo (GRIB2) y formato de la imagen (con pruebas)
src/satellites/        satélites: formato de los elementos orbitales y posición con SGP4 (con pruebas)
src/ui/                componentes de React
src/i18n/              un diccionario por idioma; el texto en español es la clave
docs/                  planes y propuestas con fecha
```

## Reglas que no se ven en el código

### Traducciones
- La clave de cada texto es la frase en español: `t('Texto en español')`. Hay nueve diccionarios
  (`src/i18n/<idioma>.ts`) y una prueba falla si a alguno le falta o le sobra una clave, o si no
  conserva las variables `{n}`.
- Los textos que llegan a `t()` en una variable hay que añadirlos a la lista de `src/i18n/i18n.test.ts`.
- Dos textos iguales en español que en algún idioma se dicen distinto (el «condado» de Suecia es
  «Provinz» en alemán y el de Irlanda, «Grafschaft») se separan con `tc('contexto', 'texto')`: el
  diccionario que necesita distinguirlos lleva además la clave «texto|contexto»; los demás, nada.
  En los mapas de un país el contexto es un dato del país (`context` en `countryMaps.ts`), y vale
  también para sus páginas estáticas.
- Las páginas estáticas tienen sus textos aparte, un fichero por idioma con las mismas claves:
  `scripts/data/idiomas/<idioma>.mjs` (portada, países, juegos) y `scripts/data/temas/<idioma>.mjs`
  (geografía física, climas, población y «El planeta»). Los nombres de climas y capas de esas
  páginas salen del diccionario de la aplicación: `scripts/build-pages.mjs` falla si falta alguno.
- Las páginas estáticas no pasan por Vite: las letras les llegan por `/fonts.css`, que emite el build
  (`pageFonts` en `vite.config.ts`; en `pnpm dev` no existe y salen con las del sistema), y el tema elegido
  en la aplicación, por `public/tema.js`.
- Las páginas de los mapas de un país salen de plantillas (`scripts/data/mapas/plantillas.mjs`),
  salvo las de España, que van a mano en `es.mjs`. Las palabras del tipo de unidad las toman del
  diccionario de la aplicación; un país nuevo solo añade allí su nombre con preposición («de
  Francia», «of France»…) en los diez idiomas.
- Chrome no trae el euskera ni el gallego en `Intl` y usa sin avisar el idioma del navegador (en Android los
  trae, pero sin muchos nombres de monedas e idiomas): las fechas
  y los nombres de monedas e idiomas se piden siempre a `src/app/intl.ts`, no a `toLocaleDateString` ni a
  `Intl.DisplayNames`. Las pruebas no lo ven, porque Node sí los trae.
- El catalán usa formas valencianas (aprén, meua, eixir) y el portugués es el de Brasil.
- Los nombres de países, accidentes, corrientes y placas no están en los diccionarios sino en los
  datos (`public/data/**/names.<idioma>.json`, `corrientes.json`, `tectonica.json`).
- Las otras formas de escribir un accidente geográfico («Río Tíber», «Mediterráneo») salen de las
  palabras genéricas de cada idioma, en `scripts/data/fisico-nombres.mjs`: un idioma nuevo necesita las
  suyas. `build-fisico.mjs` descarta las que valdrían para dos accidentes o son el nombre de un país.
- Los textos legales van aparte, un fichero por idioma con la misma estructura
  (`scripts/data/legales/<idioma>.mjs`): el original es `es.mjs` y los demás son su traducción, que
  empieza avisando de que en caso de duda manda el español. Cada fichero da también el tramo de la
  dirección de sus páginas (`rutas`); esas direcciones están repetidas en el diccionario de la
  aplicación (`'/aviso-legal/'`…) y en la lista `COOKIES` de `public/consent.js`, y el build falla si
  esta última no coincide. Los botones que citan llevan el nombre exacto que tienen en la interfaz.
- Las traducciones las ha escrito un modelo: están pendientes de revisión por hablantes nativos.

### Mapas de un país
- Un país es una entrada en `src/game/countryMaps.ts` y sus tres ficheros en `scripts/data/mapas/`
  (pasos en el README). `countryMaps.ts` **solo lleva datos y no importa nada que se ejecute**: lo
  carga también el servidor a través de `ranking.ts`.
- Los textos no van por país sino por tipo de unidad (`UNITS` en `src/game/maps.ts`): frases
  enteras, porque el género y los artículos cambian en cada idioma. Al añadir un tipo hay que mirar
  que «Estúdialos…» y «Practicar estos…» (o sus femeninos) concuerden en los nueve diccionarios.
- El atlas de un país solo trae sus unidades y los vecinos con frontera, dibujados con el mismo
  detalle para que las fronteras casen. El resto del mundo se lo añade la aplicación al cargarlo,
  del atlas mundial (`withBackdrop` en `src/atlas/atlas.ts`): sin ello, lo que no es vecino salía
  como mar. Por eso un vecino tiene que entrar entero o no entrar.
- Dos unidades de un país no pueden llamarse igual en ningún idioma (la ciudad y el condado de
  Zagreb): lo comprueba una prueba, y se arregla en `correcciones`.
- En el reto de capitales, eligiendo o escribiendo no se pregunta la unidad cuyo nombre ya trae su
  capital (Sevilla, «Provincia de Sofía»): la respuesta iría en la pregunta. Buscándola en el mapa
  sí. La forma de responder que se queda sin preguntas en una zona no se ofrece (`askableOf` y
  `answersOf` en `session.ts`); en Bulgaria, Bielorrusia, Chipre, Lituania y Eslovaquia solo queda
  el mapa. El mapa del mundo no cambia.
- Dos unidades pueden tener la misma capital (Praga lo es de la ciudad y de Bohemia Central): el
  reto de capitales no la ofrece ni la pregunta dos veces y acepta cualquiera de las dos en el mapa
  (`session.ts`). El progreso se cuenta sobre lo que cada reto puede preguntar (`practicable`), no
  sobre todas las unidades de la zona.
- En el mapa de un país pequeño la cámara se acerca más que en el del mundo (`minHeight` de la
  cámara, que fija el motor según el tamaño del país) y la unidad señalada se encuadra más de cerca
  (`showCountry` en `store.ts`).
- Si Natural Earth no trae las fronteras vigentes de un país, sus unidades salen de la capa oficial
  de ese país (`capa` en su fichero de datos, que dice de dónde se descarga; hoy, Finlandia, Noruega, Estonia, Chipre y Moldavia) y solo
  los vecinos de Natural Earth. Si esa capa llega mar adentro (Noruega) o es tan poco detallada que pisaría a los vecinos
  (Moldavia), `capa.costa` la recorta por
  la tierra de Natural Earth con `polyclip-ts`, que es dependencia de desarrollo solo para eso: no
  se importa desde `src/` ni llega al navegador. La fuente y su licencia van además en `legales.mjs`. No se mezclan
  fuentes para parchear una capa desfasada.
- Crimea y Sebastopol son de Ucrania en todos los mapas (el del mundo y los de un país), aunque
  Natural Earth las asigne a Rusia: lo corrigen `build-atlas.mjs` y `build-subdivisions.mjs`.
- Solo se añade un país si sus fronteras y su nivel administrativo son los vigentes y los que se
  estudian. Qué trae Natural Earth para cada uno y qué falta está en
  `docs/mapas-por-pais-inventario-2026-11-12.md`.

### Sombreadores (`src/engine/shaders.ts`)
- Son plantillas de texto: **nada de comillas invertidas dentro de un comentario GLSL** (rompen la
  plantilla). Para citar un nombre se usan «comillas latinas».
- Las constantes que se interpolan (`${NOISE3}`, `${SHADE}`…) tienen que estar declaradas **antes**
  en el fichero.
- La proyección de la cámara está descentrada para apartar el globo de los paneles: cualquier
  cálculo de pantalla ↔ dirección tiene que contar `projectionMatrix[2][0]` y `[2][1]`.
- El océano se compila dos veces: sin «WAVES» (mar liso, con el que arranca el mapa y se dibuja de lejos) y con «WAVES»
  (oleaje y vetas de las corrientes, que entra al acercarse o con la capa de corrientes). Lo que tenga ruido va dentro de `#ifdef WAVES`:
  cada uso del ruido alarga la compilación, que es lo que retrasa el primer fotograma.
- Los radios de las capas del interior están en dos sitios que deben coincidir: `SHELL_RADIUS` en
  `MapEngine.ts` y los números de `CUT_FRAG`.

### Motor
- Dibuja a demanda (`invalidate()`); con algo animado a la vista (agua, corrientes, estrellas,
  interior del planeta) redibuja a unos 10 fotogramas por segundo.
- Para probar algo del motor en el navegador de desarrollo:
  `(await import('/src/app/engineRef.ts')).getEngine()`. No importar así `store.ts`: crea otra copia.
- La malla de los países se construye en un hilo aparte (`src/atlas/meshAsync.ts`) y las imágenes de
  las texturas se decodifican fuera del hilo principal (`src/engine/bitmaps.ts`); las dos cosas se
  piden en cuanto llega el atlas (`load` en `store.ts`), antes de que exista el motor. Una textura
  de imagen nueva se crea con `image()` en `MapEngine.ts`, no con `TextureLoader`: decodificar en
  el hilo principal bloquea la página hasta un segundo en un móvil.
- Las pantallas no tienen dirección: el botón Atrás lo lleva `src/app/back.ts`. Lo que se abra encima de una
  pantalla y Atrás deba cerrar pone su cierre en `closeSheet` (`store.ts`), como hace `Sheet`.
- Las animaciones de Motion van con `m.*` (`motion/react-m`) dentro de `LazyMotion`: con `motion.*` se
  descargaría la librería entera, y en modo `strict` da error.
- El uso sin conexión no se puede probar con `vite preview`: manda `Vary: Origin` y las copias del service
  worker no coinciden. Hace falta un servidor sin esa cabecera, como Vercel.
- En desarrollo, tras editar un módulo puede salir en consola
  «Cannot read properties of null (reading 'countries')»: es de la recarga en caliente, no un fallo.

### Datos: de dónde sale cada cosa
Todo dato que ve un estudiante tiene que ser real y tener fuente. Cada generador lleva en su
cabecera la fuente, la licencia y cómo se vuelve a ejecutar.

| Dato | Generador | Fuente |
|---|---|---|
| Países, fronteras, banderas | `scripts/build-atlas.mjs` | Natural Earth, flag-icons, mledoze/countries |
| Monedas, idiomas, meses y días en euskera y gallego (`src/i18n/intl/`) | `scripts/build-intl.mjs` | Unicode CLDR, vía Node |
| Subdivisiones de un país (los de `scripts/data/mapas/`) | `scripts/build-maps.mjs` (datos en `scripts/data/mapas/`) | Natural Earth, Wikidata; regiones de EE. UU.: Oficina del Censo; fronteras de Finlandia: Statistics Finland; de Noruega: Kartverket (las dos, CC BY 4.0); de Estonia: Maa- ja Ruumiamet (licencia propia: citar organismo, datos y fecha); de Chipre: Department of Lands and Surveys; de Moldavia: ACNUR y OCHA vía geoBoundaries (CC BY 3.0 IGO) |
| Geografía física | `scripts/build-physical.py` + `build-fisico.mjs` | Natural Earth, Wikidata |
| Correcciones de geografía física | `scripts/data/fisico-correcciones.json` | a mano, cada una con su motivo |
| Climas | `scripts/build-climate.mjs` | Köppen-Geiger (Kottek et al. 2006) |
| Población | `scripts/data/poblacion.worldbank.json` | Banco Mundial SP.POP.TOTL |
| Relieve y profundidad del mar | `build-relief.py`, `build-depth.py` | Natural Earth |
| Relieve del fondo marino | `build-seabed.py` | ETOPO2v2 (NOAA) |
| Luces nocturnas de las ciudades | `build-nightlights.py` | Black Marble 2016 (NASA) |
| Imagen de satélite | `build-satellite.py` | Blue Marble Next Generation (NASA), con ETOPO2v2 como máscara de tierra |
| Corrientes | `build-currents.py` | OSCAR (NOAA) |
| Ficha de cada corriente | `build-current-info.py` | OSCAR (velocidad), Wikipedia en inglés (rumbo general) |
| Placas y volcanes | `build-tectonics.py` | Bird 2003 (vía H. Ahlenius), NOAA NCEI |
| Estrellas | `build-stars.mjs`, `build-stars-faint.mjs` | Yale Bright Star Catalogue (brillantes), Hipparcos de la ESA (débiles) |
| Vía Láctea | `exr-to-raw.mjs` + `build-milkyway.py` | NASA Deep Star Maps 2020 (Gaia DR2) |
| Continentes de la ilustración | `build-planet-land.mjs` | Natural Earth |
| Ilustraciones del huevo de pascua (`public/toon/`) | a mano, sin generador | diseños originales generados con IA (imágenes de Codex) a partir de una descripción propia; no son de ninguna serie |
| Temperatura, nubes y viento de ahora | `api/tiempo.ts` (`src/weather/model.ts`), en vivo | modelo GFS de NOAA/NCEP (dominio público), del almacén abierto de la NOAA en AWS |
| Lluvia y nieve de ahora | `api/tiempo.ts`, en vivo | IMERG (GPM), NASA, vía GIBS |
| Satélites | `api/satelites.ts` (`src/satellites/`), en vivo; posición con SGP4 (`satellite.js`) en el navegador | elementos orbitales GP de CelesTrak |
| Interior de la Tierra, atmósfera, Sol y Luna | `src/ui/planetLayers.ts`, `RealTime.tsx` | USGS, IGN, PREM, artículos citados, NASA |

Los ficheros grandes de origen (Natural Earth, EXR de la NASA, rejilla de Köppen) **no** van al
repositorio: se descargan a una carpeta temporal cuando hay que regenerar.

### Vercel
- Bajo `api/` solo puede haber rutas reales: todo `.ts`/`.js` que haya ahí se despliega como función
  y Vercel la arranca sin que nadie la llame. Los scripts van en `scripts/`, con guarda de módulo
  principal (`if (process.argv[1] === fileURLToPath(import.meta.url)) main()`).
- Hoy hay **cuatro** funciones (`api/sync.ts`, `api/ranking.ts`, `api/tiempo.ts` y `api/satelites.ts`). Si en *Resources*
  aparecen más, algo se despliega de más.
- El firewall de Vercel tiene una regla que **no está en el repositorio**: «Limite crear codigo sync».
  Limita `POST /api/sync` a 40 por IP cada 10 min y después responde 429. Se ve con
  `vercel firewall rules list` y se cambia con la CLI o en el panel; no hace falta redesplegar.
  No limitar GET ni PUT: un aula entera sale por la misma IP. Y nunca usar «Challenge» ni una
  respuesta 404: con un 404 la aplicación borra el código guardado (`src/app/sync.ts`).
- El dominio no pasa a un despliegue nuevo hasta que la CI de GitHub termina bien: es un *Deployment Check* de
  Vercel que **no está en el repositorio** y espera al trabajo `check` de `ci.yml`. Si se le cambia el nombre, hay
  que cambiarlo también allí, o los despliegues se quedarán esperando. Se ve con `vercel project checks`; en un
  apuro, *Force Promote* en el panel lo salta.
- `vercel.json` manda una política de contenido (cabecera `Content-Security-Policy`): solo se carga
  lo propio, el Blob de las teselas y Google Tag Manager. Consecuencias al tocar las páginas:
  - Nada de `onclick` ni otros atributos con código: se escucha desde un `.js` (así abre el aviso de
    cookies `public/consent.js` con los enlaces a `#cookies`).
  - El único script en línea permitido es el del tema, en `index.html`, por su huella. Si se cambia,
    `src/app/csp.test.ts` falla hasta que se actualice la huella en `vercel.json`.
  - Un servicio externo nuevo hay que añadirlo a la política, además de a `legales.mjs`. `connect-src`
    admite cualquier Blob público de Vercel (`*.public.blob.vercel-storage.com`) para que el almacén de
    teselas sea configurable; `vercel.json` no puede leer variables de entorno.
  - No lleva `frame-ancestors` a propósito: la web se puede incrustar (aulas virtuales).

### Sincronización y datos personales
- No hay cuentas. El progreso vive en el navegador y, solo si el usuario crea un código, también en
  Neon (PostgreSQL, Fráncfort), tabla `progress_sync(code, data, created_at, updated_at)`.
- La cadena de conexión está en `.env.local` (ignorado por git) y en Vercel como variable *Sensitive*.
  **No se imprime ni se copia nunca**: solo se revisan nombres y forma.
- El código de sincronización viaja en la cabecera `X-Sync-Code`, no en la dirección.
- Con la web abierta en varias pestañas, cada una escribe su copia entera del progreso: por eso todas releen
  lo que guardan las demás (`followOtherTabs` en `store.ts`) y siguen su código (`followCode` en `sync.ts`).
  Las dos cosas van juntas: sin la segunda, una pestaña subiría a un código el progreso de otro. Lo cubre
  `src/app/tabs.test.ts`.
- **Ranking:** tabla `ranking(id, category, nick, country, grade, ms, created_at)`, con los diez
  mejores de cada categoría (mapa/reto/respuesta/zona/preguntas, o `dia/<fecha>`). Solo se publica si
  quien juega pulsa «Publicar»; el apodo es texto libre con aviso y filtro (`cleanNick`), y el país
  sale de la cabecera `x-vercel-ip-country`: la IP no se guarda. La nota la calcula el navegador, así
  que no hay garantía contra trampas. Lo que comparten la aplicación y la función está en
  `src/game/ranking.ts`, que **no puede importar nada que se ejecute** (lo carga el servidor): la
  función lo importa con su extensión `.ts`.
- `node scripts/ranking.mjs` enseña lo publicado y borra una entrada (`--borrar <id>`): es la
  moderación de apodos.
- `node scripts/db-init.mjs --probar` pasa las dos funciones por un ciclo completo contra la base
  real y borra las filas de prueba. El ranking solo lo prueba si la categoría que usa está vacía.
- **Si cambia lo que la aplicación guarda o envía, hay que cambiar los textos legales** (el original,
  `scripts/data/legales/es.mjs`, y sus nueve traducciones, que tienen la misma estructura) y la
  fecha de revisión de `scripts/data/sitio.mjs`. Los textos legales son los de studyworldmap.com: quien
  despliegue otra copia tiene que revisarlos.
- Google Analytics solo se carga con consentimiento (`public/consent.js`).
- Las capas de meteorología (temperatura, nubes, lluvia y viento de ahora) tampoco piden nada a
  terceros desde el navegador: preguntan a `/api/tiempo`, y es la función la que habla con la NOAA
  y la NASA y guarda la respuesta media hora en la red de Vercel. Así no hay que abrir la política
  de contenido ni sale de aquí la IP de nadie. La función solo deja pedir a la NASA teselas que
  existen (no es un intermediario para cualquier dirección). Esta y la de satélites solo aceptan la consulta escrita
  justo como la manda la aplicación (otra forma se saltaría la caché): si cambia en un lado, cambia en el otro. El servicio de la NASA que da el mundo
  en una sola imagen tarda de veinte segundos a dos minutos: por eso se piden teselas. En
  desarrollo la sirve Vite (`devWeather` en `vite.config.ts`). Lo que comparten la función y la
  aplicación está en `src/weather/format.ts`, que no puede importar nada que se ejecute; lo que
  carga la función se escribe sin «propiedades de parámetro» ni nada que Node no sepa quitar.
- La capa de satélites funciona igual: pregunta a `/api/satelites?grupo=…` (solo los grupos de
  `src/satellites/format.ts`), y la función habla con CelesTrak y guarda la respuesta seis horas en
  la red de Vercel. CelesTrak renueva los datos cada dos horas y pide descargarlos como mucho una
  vez por renovación y dejar de preguntar en cuanto contesta con un error
  (https://celestrak.org/usage-policy.php): la función se calla media hora tras un error. Cada despliegue vacía la caché: con dos
  seguidos, o al probar en producción, CelesTrak puede contestar 403 hasta su siguiente renovación. Cada grupo
  se carga por separado y el que falta se vuelve a pedir a la media hora. Lo comparte
  con la aplicación `src/satellites/format.ts`; `satellite.js` solo lo carga `src/satellites/orbit.ts`,
  y este con `import()` al encender la capa. Solo se dibujan órbitas de hasta 5 radios terrestres
  (`MAX_ORBIT_RADII`): con la capa encendida la cámara puede alejarse hasta verlas enteras (`reach`
  en `camera.ts`). Las geoestacionarias (6,6 radios) obligarían a alejarse tanto que el globo
  quedaría diminuto: no se dibujan, y la leyenda lo dice.
  Cada satélite es un icono con la silueta de su grupo (`src/satellites/icons.ts`, de donde salen la
  función GLSL y el SVG de la leyenda); Starlink va como punto. Las órbitas (menos las de Starlink)
  se trazan con SGP4 cada diez minutos y el motor solo las gira con la Tierra entre tanto. La ficha
  al pasar el cursor solo enseña lo que trae CelesTrak (nombre, número NORAD, año del designador
  internacional) y lo calculado con SGP4: nada de país, operador ni propósito.
- La aplicación no pide nada a terceros (salvo Google Analytics, con consentimiento). Las teselas de
  detalle de la imagen de satélite y de las luces nocturnas son de la NASA, pero se sirven desde
  un almacén propio (`VITE_TILE_STORE`; en producción, el Blob de Vercel `study-world-map-teselas`, público, Fráncfort): `scripts/download-tiles.mjs`
  las baja a `teselas/` (fuera del repositorio), `scripts/convert-tiles.py` las pasa a WebP (la foto
  con pérdida, las luces sin ella) y `scripts/upload-tiles.mjs` sube los `.webp`. Si se añade
  un servicio externo, va a `legales.mjs`.

## Pendiente conocido

- Revisión nativa de las traducciones y revisión profesional de los textos legales (bases legales,
  menores de 14 años, transferencias de Neon y Vercel).
- Pruebas en móvil real.
- Aparcado a propósito: cuentas con correo, mapas históricos, otras proyecciones, flujos de
  migración y comercio. Ver `docs/`.

## Vercel no compila lo que no se despliega

`ignoreCommand` en `vercel.json` (24-nov-2026; los builds de Vercel se van a cobrar por minuto): un push que solo toca `docs/`, `.github/` o los `.md` de la raíz sale como despliegue CANCELADO y producción sigue en el anterior; es lo esperado. Compara con el último despliegue (`VERCEL_GIT_PREVIOUS_SHA`) y, si esa variable no llega, compila siempre. No excluir ahí nada que el build o la web lean; si se crea otra carpeta que no se despliega, añadirla. Regla general: un push al final del día o de la rama, no uno por cambio.
