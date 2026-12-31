#!/usr/bin/env node
// Genera src/i18n/intl/<idioma>.json: los nombres de monedas, idiomas, meses y días de los idiomas de la
// web que Chrome no trae en `Intl`, o trae a medias en Android (euskera y gallego). Sin ellos usa los del idioma
// del navegador, sin avisar.
//
// Los da Node, que lleva los datos completos de Unicode CLDR (licencia Unicode-3.0). Se ejecuta a mano, si
// cambia el atlas o al actualizar Node, y la salida va al repositorio:
//
//   node scripts/build-intl.mjs
//
// Una prueba (src/app/intl.test.ts) avisa si falta el nombre de alguna moneda del atlas.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = join(ROOT, 'src', 'i18n', 'intl');
const IDIOMAS = { eu: 'eu-ES', gl: 'gl-ES' };
/** Las formas de fecha que usa la aplicación (`SHAPES` en src/app/intl.ts). */
const FORMAS = {
  long: { dateStyle: 'long' },
  dayMonth: { day: 'numeric', month: 'long' },
  short: { weekday: 'short', day: 'numeric', month: 'short' },
  weekdayTime: { weekday: 'short', hour: '2-digit', minute: '2-digit' },
};

const { countries } = JSON.parse(readFileSync(join(ROOT, 'public', 'data', 'atlas.json'), 'utf8'));
const codigos = (campo) => [...new Set(countries.flatMap((c) => c[campo] ?? []))].sort();
const dia = (mes, d) => new Date(2026, mes, d, 13, 5);

mkdirSync(SALIDA, { recursive: true });
for (const [idioma, locale] of Object.entries(IDIOMAS)) {
  if (!Intl.DateTimeFormat.supportedLocalesOf(locale).length) throw new Error(`Este Node no trae «${locale}»`);
  const nombres = (tipo, campo) => {
    const de = new Intl.DisplayNames(locale, { type: tipo, fallback: 'none' });
    return Object.fromEntries(codigos(campo).map((c) => [c, de.of(c)]).filter(([, n]) => n));
  };
  const parte = (forma, tipo, fecha) => new Intl.DateTimeFormat(locale, FORMAS[forma]).formatToParts(fecha).find((p) => p.type === tipo).value;
  const meses = (forma) => Array.from({ length: 12 }, (_, m) => parte(forma, 'month', dia(m, 1)));
  const datos = {
    currencies: nombres('currency', 'currencies'),
    languages: nombres('language', 'languages'),
    months: { long: meses('long'), short: meses('short') },
    // Empezando en domingo, como Date.getDay(): el 1 de febrero de 2026 lo es.
    weekdays: Array.from({ length: 7 }, (_, d) => parte('short', 'weekday', dia(1, 1 + d))),
    // Cada forma, con sus partes entre llaves: «{day} de {month}».
    shapes: Object.fromEntries(Object.entries(FORMAS).map(([forma, o]) => [forma, new Intl.DateTimeFormat(locale, o).formatToParts(dia(11, 31)).map((p) => (p.type === 'literal' ? p.value : `{${p.type}}`)).join('')])),
  };
  writeFileSync(join(SALIDA, `${idioma}.json`), `${JSON.stringify(datos, null, 1)}\n`);
  console.log(`${idioma}: ${Object.keys(datos.currencies).length} monedas, ${Object.keys(datos.languages).length} idiomas · ${JSON.stringify(datos.shapes)}`);
}
