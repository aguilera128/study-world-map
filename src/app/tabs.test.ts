import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_LIST } from '../game/config';

// Lo que escribe otra pestaña llega por el evento «storage». El almacén se crea al importarse, así que
// el navegador de mentira tiene que estar antes.
const saved = new Map<string, string>();
const localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: vi.fn((key: string, value: string) => void saved.set(key, value)),
  removeItem: (key: string) => void saved.delete(key),
};
const target = Object.assign(new EventTarget(), { localStorage });
vi.stubGlobal('localStorage', localStorage);
vi.stubGlobal('window', target);
vi.stubGlobal('location', { search: '', pathname: '/', hash: '' });
vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
const { followOtherTabs, useProgress, useSettings } = await import('./store');
const { initSync, joinCode, syncNow, useSync } = await import('./sync');
followOtherTabs();
initSync();

/** Otra pestaña guarda `state` en `key`. */
function otherTab(key: string, state: unknown, version: number) {
  const newValue = JSON.stringify({ state, version });
  saved.set(key, newValue);
  target.dispatchEvent(Object.assign(new Event('storage'), { key, newValue }));
}
const stats = { box: 2, seen: 1, right: 1, last: 5 };
const list = { id: 'lista-x', name: 'Examen', countries: ['ESP', 'FRA'] };

describe('varias pestañas', () => {
  beforeEach(() => {
    useProgress.setState({ progress: {}, bests: {}, daily: null });
    useSettings.setState({ lists: [SAMPLE_LIST], theme: 'night' });
    localStorage.setItem.mockClear();
  });

  it('lo ganado en otra pestaña no se pierde al responder en esta', () => {
    otherTab('mapamundi:progreso', { progress: { ESP: { locate: stats } }, bests: {}, daily: null }, 2);
    expect(localStorage.setItem).not.toHaveBeenCalled();
    useProgress.getState().recordAnswer('FRA', 'locate', 'first');
    expect(Object.keys(JSON.parse(saved.get('mapamundi:progreso')!).state.progress)).toEqual(['ESP', 'FRA']);
  });

  it('de los ajustes solo se toman las listas, y sin volver a guardarlas', () => {
    const { config } = useSettings.getState();
    otherTab('mapamundi:ajustes', { ...useSettings.getState(), theme: 'paper', lists: [SAMPLE_LIST, list], config: { ...config, map: 'fr' } }, 3);
    expect(useSettings.getState().lists).toEqual([SAMPLE_LIST, list]);
    expect(useSettings.getState().theme).toBe('night');
    expect(useSettings.getState().config).toEqual(config);
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it('si la otra pestaña borra la lista elegida, aquí deja de estarlo', () => {
    useSettings.getState().saveList(list);
    useSettings.getState().setConfig({ map: 'world', scope: list.id });
    otherTab('mapamundi:ajustes', { ...useSettings.getState(), lists: [SAMPLE_LIST] }, 3);
    expect(useSettings.getState().config.scope).not.toBe(list.id);
  });

  it('no hace caso a lo guardado por otra versión, a lo borrado ni a lo que no se entiende', () => {
    useProgress.getState().recordAnswer('FRA', 'locate', 'first');
    otherTab('mapamundi:progreso', { progress: {} }, 3);
    target.dispatchEvent(Object.assign(new Event('storage'), { key: 'mapamundi:progreso', newValue: null }));
    target.dispatchEvent(Object.assign(new Event('storage'), { key: 'mapamundi:progreso', newValue: '{' }));
    expect(Object.keys(useProgress.getState().progress)).toEqual(['FRA']);
  });
});

describe('sincronización y pestañas', () => {
  const [OLD, NEW] = ['ABCDEFGHJKMN', 'PQRSTWXYZ234'];
  /** Lo guardado con cada código, y las peticiones hechas. */
  let server: Record<string, { progress: object } | undefined>;
  let calls: string[];
  /** Espera antes de contestar a la próxima lectura. */
  let delay = 0;

  beforeEach(async () => {
    vi.useFakeTimers();
    useSync.setState({ code: null });
    useProgress.setState({ progress: {}, bests: {}, daily: null });
    await vi.advanceTimersByTimeAsync(10_000);
    server = {};
    calls = [];
    delay = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = init.body ? (JSON.parse(init.body as string) as { code: string; data: { progress: object } }) : null;
        const code = body?.code ?? (init.headers as Record<string, string>)['X-Sync-Code'];
        calls.push(`${init.method} ${code}`);
        const data = structuredClone(server[code]);
        if (init.method === 'GET' && delay) await new Promise((done) => setTimeout(done, delay));
        if (init.method === 'PUT') server[code] = body!.data;
        return { status: init.method === 'GET' && !data ? 404 : 200, json: async () => ({ data }) };
      }),
    );
  });
  afterEach(() => vi.useRealTimers());

  /** En otra pestaña se deja el código (null) o se pone otro. */
  function otherTabCode(code: string | null) {
    if (code) saved.set('mapamundi:sync', code);
    else saved.delete('mapamundi:sync');
    target.dispatchEvent(Object.assign(new Event('storage'), { key: 'mapamundi:sync', newValue: code }));
  }
  const has = (code: string) => Object.keys(server[code]?.progress ?? {});
  const some = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { locate: stats }]));

  it('dejar el código y borrar el progreso en otra pestaña no vacía lo guardado con él', async () => {
    server[OLD] = { progress: some('ESP') };
    useProgress.setState({ progress: some('ESP') });
    useSync.setState({ code: OLD });
    otherTabCode(null);
    otherTab('mapamundi:progreso', { progress: {}, bests: {}, daily: null }, 2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(useProgress.getState().progress).toEqual({});
    expect(calls).toEqual([]);
  });

  it('si después se pone allí otro código con menos progreso, no se sustituye lo guardado con él', async () => {
    useProgress.setState({ progress: some('ESP', 'FRA', 'ITA') });
    useSync.setState({ code: OLD });
    await vi.advanceTimersByTimeAsync(10_000);
    otherTabCode(null);
    otherTab('mapamundi:progreso', { progress: {}, bests: {}, daily: null }, 2);
    server[NEW] = { progress: some('BRA', 'CHL') };
    otherTabCode(NEW);
    otherTab('mapamundi:progreso', { progress: some('BRA'), bests: {}, daily: null }, 2);
    useProgress.getState().recordAnswer('PER', 'locate', 'first');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(has(NEW).sort()).toEqual(['BRA', 'CHL', 'PER']);
  });

  it('lo jugado en otra pestaña lo sube ella; lo borrado, las dos', async () => {
    server[OLD] = { progress: some('ESP') };
    useProgress.setState({ progress: some('ESP') });
    useSync.setState({ code: OLD });
    otherTab('mapamundi:progreso', { progress: some('ESP', 'FRA'), bests: {}, daily: null }, 2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toEqual([]);
    otherTab('mapamundi:progreso', { progress: {}, bests: {}, daily: null }, 2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(calls).toEqual([`PUT ${OLD}`]);
    expect(has(OLD)).toEqual([]);
  });

  it('un borrado mientras se bajaba lo guardado no se deshace', async () => {
    server[OLD] = { progress: some('ESP') };
    useSync.setState({ code: OLD });
    useProgress.setState({ progress: some('ESP') });
    delay = 1000;
    const syncing = syncNow();
    useProgress.setState({ progress: {} });
    await vi.advanceTimersByTimeAsync(10_000);
    await syncing;
    expect(useProgress.getState().progress).toEqual({});
    expect(has(OLD)).toEqual([]);
  });

  it('que el código anterior ya no exista no quita el nuevo', async () => {
    server[NEW] = { progress: some('BRA') };
    useSync.setState({ code: OLD });
    delay = 1000;
    const syncing = syncNow();
    delay = 0;
    void joinCode(NEW);
    await vi.advanceTimersByTimeAsync(10_000);
    await syncing;
    expect(useSync.getState().code).toBe(NEW);
    expect(Object.keys(useProgress.getState().progress)).toEqual(['BRA']);
  });
});
