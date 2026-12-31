import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RawAtlas } from '../atlas/types';
import type { IntlNames } from '../i18n';
import { dateWith } from './intl';

// Los nombres guardados para los idiomas que Chrome no trae. No se comparan con los de Node, que pueden
// cambiar de una versión a otra. Si falta alguno: node scripts/build-intl.mjs.

const { countries } = JSON.parse(readFileSync('public/data/atlas.json', 'utf8')) as RawAtlas;

/** Sin nombre en CLDR, en ningún idioma: la ficha enseña el código. */
const UNNAMED = ['ZWB', 'KID', 'TVD'];

describe.each([
  ['eu', ['2026(e)ko abenduaren 31(a)', 'urtarrilaren 4(a)', 'abe. 31(a), og.', 'ig. 09:05']],
  ['gl', ['31 de decembro de 2026', '4 de xaneiro', 'xov., 31 de dec.', 'dom., 09:05']],
])('nombres guardados (%s)', (lang, [long, dayMonth, short, weekdayTime]) => {
  const names = JSON.parse(readFileSync(`src/i18n/intl/${lang}.json`, 'utf8')) as IntlNames;

  it('están las monedas de todos los países, y los idiomas', () => {
    for (const country of countries) {
      for (const code of (country.currencies ?? []).filter((c) => !UNNAMED.includes(c))) expect([country.id, code, names.currencies[code]]).toEqual([country.id, code, expect.any(String)]);
    }
    // De algunas lenguas minoritarias no hay nombre: la ficha se las salta.
    expect(Object.keys(names.languages).length).toBeGreaterThan(100);
  });

  it('las cuatro formas de fecha', () => {
    const [last, sunday] = [new Date(2026, 11, 31, 13, 5), new Date(2026, 0, 4, 9, 5)];
    expect(dateWith(names, last, 'long')).toBe(long);
    expect(dateWith(names, sunday, 'dayMonth')).toBe(dayMonth);
    expect(dateWith(names, last, 'short')).toBe(short);
    expect(dateWith(names, sunday, 'weekdayTime')).toBe(weekdayTime);
  });
});
