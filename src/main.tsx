import { createRoot } from 'react-dom/client';
import { initI18n } from './i18n';
import './index.css';

// El diccionario del idioma tiene que estar cargado antes de importar la aplicación: muchos módulos
// traducen sus textos al evaluarse (los títulos de los retos, las etiquetas de las capas…).
await initI18n();
const [{ default: App }, { getEngine }, { followOtherTabs, useApp, useProgress, useSettings }, { initSync }, { followBackButton }] = await Promise.all([
  import('./App'),
  import('./app/engineRef'),
  import('./app/store'),
  import('./app/sync'),
  import('./app/back'),
]);

// Sin <StrictMode>: en desarrollo montaría dos veces el lienzo y crearía dos contextos WebGL.
createRoot(document.getElementById('root')!).render(<App />);
// Progreso y listas al día entre las pestañas de este navegador.
followOtherTabs();
followBackButton();
// Progreso compartido entre dispositivos, si este tiene un código (src/app/sync.ts).
initSync();

// Funcionamiento sin conexión (public/sw.js). En desarrollo no: serviría copias viejas de Vite.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const register = () => void navigator.serviceWorker.register('/sw.js').catch(() => {});
  // En la primera visita casi todo se descarga antes de que el service worker esté en marcha: se vuelve
  // a pedir para que lo guarde. Sale de la caché del navegador, así que apenas gasta red.
  if (!navigator.serviceWorker.controller) {
    const again = () => {
      const since = performance.now();
      // (con un observador, porque lo que está a medias no consta hasta que acaba)
      new PerformanceObserver((list) => {
        for (const { name, startTime } of list.getEntries()) {
          const { origin, pathname } = new URL(name);
          if (startTime < since && origin === location.origin && /^\/(data|assets)\//.test(pathname)) void fetch(name).catch(() => {});
        }
      }).observe({ type: 'resource', buffered: true });
    };
    navigator.serviceWorker.addEventListener('controllerchange', again, { once: true });
  }
  // El módulo espera al diccionario y a la aplicación: para entonces «load» puede haber pasado ya.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}

// Solo en desarrollo: acceso al estado desde la consola (`__swm.useApp.getState()`).
if (import.meta.env.DEV) {
  /**
   * Avanza el motor `ms` milisegundos de golpe, sin esperar a requestAnimationFrame. Sirve para
   * comprobar el resultado de una animación en una pestaña en segundo plano, donde no hay fotogramas.
   */
  const settle = (ms = 2500) => {
    const engine = getEngine() as unknown as { tick(now: number): void } | null;
    if (!engine) return;
    const start = performance.now();
    for (let t = 16; t <= ms; t += 16) engine.tick(start + t);
  };
  Object.assign(window, { __swm: { useApp, useSettings, useProgress, getEngine, settle } });
}
