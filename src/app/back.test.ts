import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Atlas } from '../atlas/atlas';
import type { RawAtlas } from '../atlas/types';

/** Historial de mentira: como el del navegador, go() tarda y avisa con «popstate». */
const target = new EventTarget();
Object.assign(target, { parent: target });
const history = {
  entries: [null] as unknown[],
  at: 0,
  get state() {
    return this.entries[this.at];
  },
  pushState(state: unknown) {
    this.entries = [...this.entries.slice(0, ++this.at), state];
  },
  move(by: number) {
    this.at += by;
    target.dispatchEvent(new Event('popstate'));
  },
  go(by: number) {
    setTimeout(() => this.move(by));
  },
};
vi.stubGlobal('window', target);
vi.stubGlobal('history', history);
const { useApp } = await import('./store');
const { followBackButton } = await import('./back');
followBackButton();

const app = useApp.getState;
const atlas = new Atlas(JSON.parse(readFileSync('public/data/atlas.json', 'utf8')) as RawAtlas);
const settle = () => new Promise((done) => setTimeout(done, 5));

describe('botón Atrás', () => {
  beforeEach(async () => {
    useApp.setState({ atlas });
    app().go('home');
    await settle();
    expect(history.at).toBe(0);
  });

  it('de cualquier pantalla lleva a la portada, y pasar por varias no acumula entradas', async () => {
    app().go('explore');
    app().go('progress');
    expect(history.at).toBe(1);
    history.move(-1);
    await settle();
    expect([app().screen, history.at]).toEqual(['home', 0]);
  });

  it('volver a la portada desde la interfaz quita la entrada, y Adelante no hace nada', async () => {
    app().go('lists');
    app().go('home');
    await settle();
    expect(history.at).toBe(0);
    history.move(1);
    await settle();
    expect([app().screen, history.at]).toEqual(['home', 0]);
  });

  it('jugando pregunta sin salir ni añadir entradas; otra vez, lleva a la portada', async () => {
    app().start();
    const { session } = app();
    expect(history.at).toBe(2);
    history.move(-1);
    expect([app().screen, app().quitting, history.at]).toEqual(['play', true, 1]);
    expect(app().session).toBe(session);
    // «Seguir» repone la entrada, y Atrás vuelve a preguntar.
    app().setQuitting(false);
    expect(history.at).toBe(2);
    history.move(-1);
    expect(app().quitting).toBe(true);
    history.move(-1);
    await settle();
    expect([app().screen, app().quitting, history.at]).toEqual(['home', false, 0]);
  });

  it('con «¿Salir?» abierto desde el botón, Atrás sale', async () => {
    app().start();
    app().setQuitting(true);
    history.move(-1);
    await settle();
    expect([app().screen, history.at]).toEqual(['home', 0]);
  });

  it.each(['home', 'explore', 'play'] as const)('con una hoja abierta (%s), Atrás solo la cierra', async (screen) => {
    if (screen === 'play') app().start();
    else app().go(screen);
    const before = history.at;
    const close = vi.fn(() => useApp.setState({ closeSheet: null }));
    useApp.setState({ closeSheet: close });
    expect(history.at).toBe(before + 1);
    history.move(-1);
    await settle();
    expect(close).toHaveBeenCalledOnce();
    expect([app().screen, app().quitting, history.at]).toEqual([screen, false, before]);
    // Cerrada con su botón, en la portada no queda ninguna entrada de más.
    useApp.setState({ closeSheet: close });
    useApp.setState({ closeSheet: null });
    app().go('home');
    await settle();
    expect(history.at).toBe(0);
  });

  it('hagas lo que hagas, Atrás tiene siempre algo que deshacer y en la portada no sobra nada', async () => {
    let seed = 7;
    const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const close = () => useApp.setState({ closeSheet: null });
    const actions = [
      () => app().go('explore'),
      () => app().go('home'),
      () => app().start(),
      () => app().screen === 'play' && app().setQuitting(!app().quitting),
      () => useApp.setState({ closeSheet: close }),
      close,
      // (Atrás y Adelante, con el historial quieto: el nuestro tarda milisegundos)
      () => settle().then(() => history.at > 0 && history.move(-1)),
      () => settle().then(() => history.at < history.entries.length - 1 && history.move(1)),
    ];
    for (let i = 0; i < 200; i++) {
      await actions[pick(actions.length)]();
      if (pick(3)) continue; // a veces, varias seguidas sin esperar al historial
      await settle();
      const { screen, quitting, closeSheet } = app();
      const wanted = (screen === 'home' ? 0 : screen === 'play' && !quitting ? 2 : 1) + (closeSheet ? 1 : 0);
      if (screen === 'home') expect([i, history.at]).toEqual([i, wanted]);
      else expect(history.at).toBeGreaterThanOrEqual(wanted);
    }
    close();
  });

  it('pasar por la portada un instante (cambiar de mapa en el ranking) deja la entrada puesta', async () => {
    app().go('ranking');
    app().go('home');
    app().go('ranking');
    await settle();
    expect([app().screen, history.at]).toEqual(['ranking', 1]);
  });
});
