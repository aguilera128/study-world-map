import { afterEach, expect, test, vi } from 'vitest';
import { loadGroups } from './satellites';

const row = ['ISS (ZARYA)', 25544, '2026-12-31T00:00:00', 15.5, 0.0005, 51.6, 10, 20, 30, 0.0001, 0.0001, 0, '1998-067A'];
/** La función contesta bien a todos los grupos menos a los de `down`. */
const serve = (down: string[]) =>
  vi.stubGlobal('fetch', (url: string) => Promise.resolve(down.some((g) => url.endsWith(g)) ? new Response('{}', { status: 502 }) : Response.json({ fetched: '2026-12-31T12:00:00Z', sats: [row] })));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

test('un grupo de satélites que falla no deja sin los demás', async () => {
  serve(['starlink']);
  const { lists, missing } = await loadGroups(['estaciones', 'starlink']);
  expect(lists.map((l) => l.group)).toEqual(['estaciones']);
  expect(lists[0].rows).toHaveLength(1);
  expect(missing).toEqual(['starlink']);
});

test('al renovarlos, el que falla se queda con los datos de antes', async () => {
  serve([]);
  await loadGroups(['navegacion']);
  vi.useFakeTimers({ now: Date.now() + 7 * 3600_000 });
  serve(['navegacion']);
  const { lists, missing } = await loadGroups(['navegacion']);
  expect(lists).toHaveLength(1);
  expect(missing).toEqual([]);
});

test('si fallan todos, es un error', async () => {
  serve(['meteorologicos']);
  await expect(loadGroups(['meteorologicos'])).rejects.toThrow();
});
