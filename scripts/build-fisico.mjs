#!/usr/bin/env node
// Genera el atlas del mapa de geografía física, con el mismo formato que los demás (`RawAtlas` en
// src/atlas/types.ts):
//
//   public/data/fisico/atlas.json            accidentes geográficos (en español) + países de fondo
//   public/data/fisico/names.<idioma>.json   nombres en cada idioma
//
// Entradas: el atlas del mundo ya generado (public/data/atlas.json, de build-atlas.mjs) y
// public/data/fisico.json (scripts/build-physical.py), del que solo se toman los elementos del
// temario (`quiz`). La salida no se versiona: se regenera en `pnpm dev` y `pnpm build`.
//
// Cada accidente es una entidad de tipo `country` sin polígonos: el motor la enseña como un
// marcador en su ancla, que es lo que se toca. Los países de fondo no van aquí: el atlas dice
// `base: 'world'` y la aplicación los toma del atlas del mundo, que ya tiene descargado.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize } from '../src/game/text.ts';
import { nombrePropio, otrasFormas } from './data/fisico-nombres.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'public', 'data');
const IDIOMAS = ['en', 'fr', 'de', 'it', 'pt', 'ca', 'gl', 'eu', 'zh'];

/** Grupos entre los que se elige qué estudiar: son las «regiones» de este atlas. */
const GRUPOS = {
  montanas: {
    clases: ['cordillera', 'pico'],
    nombre: { es: 'Montañas', en: 'Mountains', fr: 'Montagnes', de: 'Gebirge', it: 'Montagne', pt: 'Montanhas', ca: 'Muntanyes', gl: 'Montañas', eu: 'Mendiak', zh: '山脉' },
  },
  rios: {
    clases: ['rio', 'lago'],
    nombre: { es: 'Ríos y lagos', en: 'Rivers and lakes', fr: 'Fleuves et lacs', de: 'Flüsse und Seen', it: 'Fiumi e laghi', pt: 'Rios e lagos', ca: 'Rius i llacs', gl: 'Ríos e lagos', eu: 'Ibaiak eta aintzirak', zh: '河流和湖泊' },
  },
  mares: {
    clases: ['oceano', 'mar', 'golfo', 'estrecho'],
    nombre: { es: 'Mares y océanos', en: 'Seas and oceans', fr: 'Mers et océans', de: 'Meere und Ozeane', it: 'Mari e oceani', pt: 'Mares e oceanos', ca: 'Mars i oceans', gl: 'Mares e océanos', eu: 'Itsasoak eta ozeanoak', zh: '海洋' },
  },
  tierras: {
    clases: ['desierto', 'meseta', 'llanura', 'peninsula', 'isla'],
    nombre: { es: 'Desiertos, llanuras e islas', en: 'Deserts, plains and islands', fr: 'Déserts, plaines et îles', de: 'Wüsten, Ebenen und Inseln', it: 'Deserti, pianure e isole', pt: 'Desertos, planícies e ilhas', ca: 'Deserts, planes i illes', gl: 'Desertos, chairas e illas', eu: 'Basamortuak, lautadak eta uharteak', zh: '沙漠、平原和岛屿' },
  },
};
/** Medio ancho, en grados, del encuadre al señalar un elemento de cada clase. */
const MARGEN = { oceano: 55, mar: 14, golfo: 12, estrecho: 6, cordillera: 14, pico: 6, rio: 14, lago: 7, desierto: 14, meseta: 14, llanura: 16, peninsula: 12, isla: 10 };
// Encuadre de cada grupo: medio mundo, para que el globo se vea entero y no desde lejos.
const MUNDO = [-70, -45, 70, 55];

const mundo = JSON.parse(readFileSync(join(DATA, 'atlas.json'), 'utf8'));
const fisico = JSON.parse(readFileSync(join(DATA, 'fisico.json'), 'utf8'));
const grupoDe = (clase) => Object.keys(GRUPOS).find((g) => GRUPOS[g].clases.includes(clase));
const red = (v) => Math.round(v * 100) / 100;

const elementos = fisico.features.filter((f) => f.quiz);
/** Palabra que aclara qué es un río o un lago cuando su nombre no lo dice («Tajo», «Victoria»). */
const TIPO = {
  rio: { es: 'río', en: 'river', fr: 'fleuve', de: 'Fluss', it: 'fiume', pt: 'rio', ca: 'riu', gl: 'río', eu: 'ibaia', zh: '河' },
  lago: { es: 'lago', en: 'lake', fr: 'lac', de: 'See', it: 'lago', pt: 'lago', ca: 'llac', gl: 'lago', eu: 'aintzira', zh: '湖' },
};
const YA_LO_DICE = /(^|[\s-])(río|rio|river|fleuve|fluss|fiume|riu|ibaia|lago|lake|lac|see|llac|aintzira|mar|sea|mer|meer|itsasoa)([\s-]|$)|[河江湖海]/i;
/**
 * Nombre de cada elemento en un idioma y los que también valen al escribirlo: el suyo sin la aclaración,
 * el español y las otras formas de decirlo, si no podrían ser también las de otro elemento.
 */
function nombres(idioma) {
  // «México» a secas es el país, no el golfo; en las islas («Isla de Taiwán») sí es lo mismo.
  const traducidos = idioma === 'es' ? null : JSON.parse(readFileSync(join(DATA, `names.${idioma}.json`), 'utf8')).countries;
  const paises = new Set(mundo.countries.filter((c) => c.kind === 'country').flatMap((c) => (traducidos ? [traducidos[c.id].n, ...(traducidos[c.id].a ?? [])] : [c.name, ...(c.aliases ?? [])])).map(normalize));
  const lista = elementos.map((f) => {
    const propio = f.names[idioma] ?? f.names.en ?? f.names.es;
    const tipo = TIPO[f.kind]?.[idioma];
    const n = tipo && !YA_LO_DICE.test(propio) ? `${propio} (${tipo})` : propio;
    // Sin nombre en este idioma se rotula en inglés: valen sus formas y las del nombre español dichas en
    // este idioma («Monte Etna» en gallego).
    const formas = f.names[idioma] ? otrasFormas(propio, f, idioma) : [...otrasFormas(propio, f, 'en'), ...otrasFormas(nombrePropio(f.names.es, f.kind, 'es'), f, idioma)];
    const otras = formas.filter((forma) => f.kind === 'isla' || !paises.has(normalize(forma)));
    return { id: f.id, n, fijos: [propio, f.names.es], otras };
  });
  const duenos = new Map();
  for (const e of lista) for (const forma of [e.n, ...e.fijos, ...e.otras]) duenos.set(normalize(forma), (duenos.get(normalize(forma)) ?? new Set()).add(e.id));
  return new Map(
    lista.map((e) => {
      const vistos = new Set([normalize(e.n)]);
      const alias = [...e.fijos, ...e.otras.filter((forma) => duenos.get(normalize(forma)).size === 1)].filter((forma) => forma !== e.n && !vistos.has(normalize(forma)) && vistos.add(normalize(forma)));
      return [e.id, { n: e.n, a: alias.length ? alias : undefined }];
    }),
  );
}

const enEspanol = nombres('es');
// Solo los accidentes: los países de fondo los pone la aplicación desde el atlas del mundo (`base`).
const entidades = elementos.map((f) => {
  const [lon, lat] = f.at;
  const m = MARGEN[f.kind];
  const marco = [red(Math.max(lon - m, -180)), red(Math.max(lat - m * 0.6, -85)), red(Math.min(lon + m, 180)), red(Math.min(lat + m * 0.6, 85))];
  const { n, a } = enEspanol.get(f.id);
  return { id: f.id, a2: null, name: n, aliases: a, kind: 'country', bbox: [lon, lat, lon, lat], frame: marco, anchor: [lon, lat], size: 0, polys: [], regions: [grupoDe(f.kind)], color: 0 };
});

const atlas = {
  version: 1,
  q: mundo.q,
  source: fisico.source,
  base: 'world',
  regions: Object.fromEntries(Object.entries(GRUPOS).map(([clave, g]) => [clave, { name: g.nombre.es, frame: MUNDO }])),
  continents: {},
  zones: {},
  countries: entidades,
};

const destino = join(DATA, 'fisico');
mkdirSync(destino, { recursive: true });
const json = JSON.stringify(atlas);
writeFileSync(join(destino, 'atlas.json'), json);

// Sin nombre en un idioma se usa el inglés (y, si tampoco, el español). Al escribir vale también el
// nombre en español.
let sinNombre = 0;
for (const idioma of IDIOMAS) {
  sinNombre += elementos.filter((f) => !f.names[idioma]).length;
  const countries = Object.fromEntries(nombres(idioma));
  const regions = Object.fromEntries(Object.entries(GRUPOS).map(([clave, g]) => [clave, g.nombre[idioma]]));
  writeFileSync(join(destino, `names.${idioma}.json`), JSON.stringify({ regions, continents: {}, countries }));
}

console.log(`mapa fisico: ${elementos.length} accidentes geográficos · ${(json.length / 1024).toFixed(0)} kB · ${sinNombre} nombres sin traducir`);
