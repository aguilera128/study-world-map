import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Atlas } from '../atlas/atlas';
import type { RawAtlas } from '../atlas/types';
import { DEFAULT_CONFIG } from '../game/config';
import { dailyConfig } from '../game/daily';
import { missed } from '../game/session';
import * as atlases from '../atlas/atlas';
import { rankingOf } from './ranking';
import { useApp, useProgress, useSettings } from './store';

const atlas = new Atlas(JSON.parse(readFileSync('public/data/atlas.json', 'utf8')) as RawAtlas);
const app = useApp.getState;

/** Juega la partida en curso rindiéndose en cada pregunta, hasta los resultados. */
function giveUpAll() {
  while (app().screen === 'play') {
    app().answer({ kind: 'giveUp' });
    app().next();
  }
}

describe('repasar fallos', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useSettings.setState({ config: DEFAULT_CONFIG });
    useApp.setState({ atlas, screen: 'home', session: null, daily: null, reviewOnly: false });
  });
  afterEach(() => vi.useRealTimers());

  // El 14 toca el reto de climas y el 15 el de localizar: con la configuración de serie (Europa,
  // localizar), el repaso preguntaba otro reto en otra zona, o nada y la pantalla quedaba vacía.
  it.each(['2026-11-14', '2026-11-15'])('tras el reto del día (%s) repasa ese reto y esa zona, sin contar como reto del día', (key) => {
    vi.setSystemTime(new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10), 12));
    app().startDaily();
    giveUpAll();
    const daily = app().session!;
    const record = useProgress.getState().daily;
    const toReview = missed(daily);
    expect(toReview).toHaveLength(10);

    app().start(toReview);
    const review = app().session!;
    expect(app().screen).toBe('play');
    expect(review.config).toEqual(dailyConfig(key));
    expect(review.scopeLabel).toBe(daily.scopeLabel);
    expect(review.total).toBe(10);
    expect(review.queue.map((q) => q.country).sort()).toEqual([...toReview].sort());
    expect(app().daily).toBeNull();
    expect(app().reviewOnly).toBe(true);
    // Lo elegido en la portada no cambia.
    expect(useSettings.getState().config).toEqual(DEFAULT_CONFIG);

    giveUpAll();
    expect(app().screen).toBe('results');
    expect(useProgress.getState().daily).toBe(record);
    expect(app().newBest).toBe(false);
    expect(rankingOf(app().session!.config, { daily: app().daily, review: app().reviewOnly, lists: [] })).toBeNull();
  });

  it('tras una partida normal repasa la misma partida', () => {
    app().start();
    giveUpAll();
    const played = app().session!;
    app().start(missed(played));
    expect(app().session!.config).toEqual(played.config);
    expect(app().session!.total).toBe(missed(played).length);
    expect(app().reviewOnly).toBe(true);
  });

  it('una partida sin preguntas no se empieza', () => {
    app().start();
    giveUpAll();
    const played = app().session;
    app().start([]);
    expect(app().screen).toBe('results');
    expect(app().session).toBe(played);
  });
});

describe('reto del día repetido', () => {
  beforeEach(() => {
    useProgress.setState({ daily: null });
    useApp.setState({ atlas, screen: 'home', session: null, daily: null, reviewOnly: false });
  });

  it('solo el primer intento va al ranking', () => {
    const ranking = () => rankingOf(app().session!.config, { daily: app().daily, review: app().reviewOnly, lists: [] });
    app().startDaily();
    const first = app().session!.queue.map((q) => q.country);
    giveUpAll();
    expect(ranking()).toBe(`dia/${app().daily}`);
    const record = useProgress.getState().daily;

    app().startDaily();
    expect(app().session!.queue.map((q) => q.country)).toEqual(first);
    giveUpAll();
    expect(ranking()).toBeNull();
    expect(useProgress.getState().daily).toBe(record);
  });

  it('si el de hoy llega ya hecho de otro dispositivo a mitad de partida, tampoco', () => {
    app().startDaily();
    const elsewhere = { date: app().daily!, grade: 3, streak: 4 };
    useProgress.getState().absorb({ daily: elsewhere });
    giveUpAll();
    expect(app().reviewOnly).toBe(true);
    expect(useProgress.getState().daily).toEqual(elsewhere);
  });
});

describe('cambiar de mapa', () => {
  /** Descargas en curso: cada una acaba cuando se llama a la suya. */
  const arrive: Record<string, () => void> = {};
  const fail: Record<string, () => void> = {};

  beforeEach(() => {
    vi.spyOn(atlases, 'loadAtlas').mockImplementation(
      (_lang, map = 'world') => new Promise((done, reject) => {
          arrive[map] = () => done(Object.assign(Object.create(atlas) as Atlas, { map }));
          fail[map] = () => reject(new Error('red'));
        }),
    );
    useSettings.setState({ config: DEFAULT_CONFIG });
    useApp.setState({ atlas, pendingMap: null, screen: 'home', session: null, daily: null, reviewOnly: false });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    useSettings.setState({ config: DEFAULT_CONFIG });
  });

  it('se abre el último pedido, aunque el anterior tarde más', async () => {
    const fr = app().setMap('fr');
    const de = app().setMap('de');
    expect(app().pendingMap?.map).toBe('de');
    arrive.de();
    expect(await de).toBe(true);
    arrive.fr();
    expect(await fr).toBe(false);
    expect(app().atlas!.map).toBe('de');
    expect(useSettings.getState().config.map).toBe('de');
    expect(app().pendingMap).toBeNull();
  });

  it.each(['start', 'startDaily'] as const)('empezar a jugar (%s) anula el cambio pendiente', async (start) => {
    const fr = app().setMap('fr');
    app()[start]();
    const { session } = app();
    arrive.fr();
    expect(await fr).toBe(false);
    expect(app().screen).toBe('play');
    expect(app().session).toBe(session);
    expect(app().atlas).toBe(atlas);
  });

  it('ir a otra pantalla anula el cambio pendiente y conserva la lista en edición', async () => {
    const fr = app().setMap('fr');
    app().go('lists');
    const draft = { id: 'lista-x', name: 'Examen', countries: ['ESP'] };
    app().setDraft(draft);
    arrive.fr();
    expect(await fr).toBe(false);
    expect(app().screen).toBe('lists');
    expect(app().draft).toBe(draft);
  });

  it('pedido dos veces, el fallo de la primera descarga no tira la segunda', async () => {
    const first = app().setMap('fr');
    const failFirst = fail.fr;
    const second = app().setMap('fr');
    failFirst();
    expect(await first).toBe(false);
    arrive.fr();
    expect(await second).toBe(true);
    expect(app().atlas!.map).toBe('fr');
    expect(app().error).toBeNull();
  });

  it('volver a pedir el mapa abierto anula el cambio pendiente', async () => {
    const fr = app().setMap('fr');
    expect(await app().setMap('world')).toBe(true);
    arrive.fr();
    expect(await fr).toBe(false);
    expect(app().atlas).toBe(atlas);
  });
});
