import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RawAtlas } from '../atlas/types';
import { Atlas, withBackdrop } from '../atlas/atlas';
import { createSession, submit } from './session';
import { resolveScope } from './config';
import { matchesAnswer, normalize } from './text';

// Respuestas escritas en el mapa de geografía física: valen las formas corrientes de cada nombre, con
// la palabra que dice qué es o sin ella (scripts/data/fisico-nombres.mjs).

const read = <T>(file: string) => JSON.parse(readFileSync(`public/data/fisico/${file}.json`, 'utf8')) as T;
const spanish = read<RawAtlas>('atlas').countries.map((c) => ({ id: c.id, names: [c.name, ...(c.aliases ?? [])] }));
const namesIn = (lang: string) =>
  lang === 'es' ? spanish : Object.entries(read<Names>(`names.${lang}`).countries).map(([id, c]) => ({ id, names: [c.n, ...(c.a ?? [])] }));

type Names = { countries: Record<string, { n: string; a?: string[] }> };
const world = JSON.parse(readFileSync('public/data/atlas.json', 'utf8')) as RawAtlas;
/** Los países de fondo: no se preguntan, pero su nombre no vale como errata de un accidente. */
const countriesIn = (lang: string) =>
  lang === 'es' ? world.countries.map((c) => c.name) : Object.values((JSON.parse(readFileSync(`public/data/names.${lang}.json`, 'utf8')) as Names).countries).map((c) => c.n);

/** Los accidentes para los que `text` sería una respuesta correcta, como en `isRightText` (session.ts). */
const answers = (lang: string, text: string) => {
  const all = namesIn(lang);
  const countries = countriesIn(lang);
  return all.filter((e) => matchesAnswer(text, e.names, [...all.filter((o) => o !== e).flatMap((o) => o.names), ...countries])).map((e) => e.id);
};

describe('nombrar accidentes geográficos escribiendo', () => {
  it.each([
    ['es', { 'rio-tiber': ['Tíber', 'Río Tíber', 'el río Tíber'], 'lago-titicaca': ['Lago Titicaca'], 'mar-mediterranean-sea': ['Mediterráneo', 'Mar Mediterráneo'], 'pico-mount-etna': ['Etna', 'Volcán Etna'], 'pico-mount-everest': ['Everest', 'Monte Everest'], 'desierto-sahara': ['Desierto del Sahara'], 'cordillera-andes': ['los Andes', 'Cordillera de los Andes'], 'cordillera-ural-mountains': ['Urales'], 'isla-borneo': ['Borneo'], 'mar-caribbean-sea': ['Caribe', 'Mar del Caribe'], 'meseta-tibetan-plateau': ['Tíbet'], 'lago-great-salt': ['Gran Lago Salado'], 'estrecho-strait-of-gibraltar': ['Gibraltar'] }],
    ['en', { 'rio-thames': ['River Thames', 'Thames River'], 'lago-nyanza': ['Lake Victoria'], 'desierto-sahara': ['Sahara Desert'], 'pico-mount-everest': ['Mt Everest'] }],
    ['fr', { 'rio-loire': ['Fleuve Loire'], 'mar-mediterranean-sea': ['Méditerranée'], 'pico-mount-everest': ['Mont Everest'] }],
    ['de', { 'rio-rhine': ['der Rhein'], 'oceano-atlantic-ocean': ['Atlantik'], 'desierto-sahara': ['Wüste Sahara'] }],
    ['it', { 'rio-po': ['Fiume Po'], 'mar-mediterranean-sea': ['Mediterraneo'], 'cordillera-apennines': ['Catena degli Appennini'] }],
    ['pt', { 'rio-tagus': ['Rio Tejo'], 'cordillera-andes': ['Cordilheira dos Andes'] }],
    ['ca', { 'rio-ebro': ['Riu Ebre'], 'desierto-sahara': ['Desert del Sàhara'] }],
    ['gl', { 'rio-parana-river': ['Río Paraná'], 'pico-mount-etna': ['Etna', 'Monte Etna'], 'mar-mediterranean-sea': ['Mediterráneo'], 'cordillera-andes': ['Cordilleira dos Andes'] }],
    ['eu', { 'pico-mount-everest': ['Everest mendia'] }],
    ['zh', { 'desierto-sahara': ['撒哈拉'] }],
  ] as [string, Record<string, string[]>][])('valen las formas corrientes (%s)', (lang, cases) => {
    for (const [id, texts] of Object.entries(cases)) for (const text of texts) expect([text, answers(lang, text)]).toEqual([text, [id]]);
  });

  it.each([
    ['es', ['Alaska', 'Bering', 'California', 'México', 'Antártida', 'Italia', 'Siria', 'Irán', 'Lago Tíber', 'Lago Everest', 'Volcán Everest']],
    ['en', ['California', 'Alaska', 'India', 'Antarctica', 'Syria', 'Mexico']],
    ['gl', ['Alaska']],
    ['de', ['Kalifornien', 'Kenia']],
  ])('no vale lo ambiguo, lo de otra clase ni el nombre de un país (%s)', (lang, texts) => {
    for (const text of texts) expect([text, answers(lang, text)]).toEqual([text, []]);
  });

  it('cada nombre a solas es de quien lo lleva', () => {
    expect(answers('es', 'Colorado')).toEqual(['rio-colorado']); // no la meseta
    expect(answers('es', 'Chad')).toEqual(['lago-chad']); // se llama como el país
    expect(answers('zh', '佛罗里达')).toEqual(['peninsula-florida']); // no el estrecho
  });

  it('en la partida, los países de fondo cuentan al comparar', () => {
    const atlas = new Atlas(withBackdrop(read<RawAtlas>('atlas'), structuredClone(world)), 'fisico');
    const config = { map: 'fisico', mode: 'name', answer: 'type', scope: 'fisico', length: 'all' } as const;
    const session = createSession(atlas, config, resolveScope(atlas, 'fisico', []), {}, 0);
    const ask = (id: string, text: string) => {
      const question = session.queue.find((q) => atlas.countries[q.country].id === id)!;
      return submit(atlas, { ...session, queue: [question] }, { kind: 'text', text }, 0).verdict;
    };
    expect(ask('peninsula-iberian-peninsula', 'Península Ibérica')).toBe('right');
    expect(ask('peninsula-italian-peninsula', 'Italia')).toBe('wrong');
    expect(ask('isla-iceland', 'Islandia')).toBe('right');
  });

  it.each(['es', 'en', 'fr', 'de', 'it', 'pt', 'ca', 'gl', 'eu', 'zh'])('ninguna forma añadida sirve para dos accidentes (%s)', (lang) => {
    const owners = new Map<string, Set<string>>();
    for (const e of namesIn(lang)) for (const name of e.names) owners.set(normalize(name), (owners.get(normalize(name)) ?? new Set()).add(e.id));
    // El río Ural y los montes se llaman igual en francés y en alemán: eso viene de los datos.
    expect([...owners].filter(([, ids]) => ids.size > 1).map(([name]) => name).filter((name) => !/^o?ural$/.test(name))).toEqual([]);
  });
});
