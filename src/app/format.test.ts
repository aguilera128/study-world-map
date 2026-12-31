import { expect, test } from 'vitest';
import { formatArea, formatGrade } from './format';

test('la nota no se redondea hacia arriba: un 4,97 es un suspenso', () => {
  expect(formatGrade((98 / 197) * 10)).toBe('4,9');
  expect(formatGrade(8.96)).toBe('8,9');
  // Los decimales exactos no pierden una décima por el redondeo del ordenador.
  for (let n = 0; n <= 100; n++) expect(formatGrade((n / 100) * 10)).toBe(String(n / 10).replace('.', ','));
});

test('la superficie de los países más pequeños lleva decimales', () => {
  expect(formatArea(0.44)).toBe('0,44 km²');
});
