import { AnimatePresence, domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { parsePreset, parseSharedList } from './app/share';
import { useApp, useSettings } from './app/store';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { ExplorePanel } from './ui/ExplorePanel';
import { HomePanel } from './ui/HomePanel';
import { Logo } from './ui/Icon';
import { ListsPanel } from './ui/ListsPanel';
import { MapControls } from './ui/MapControls';
import { PlayHud } from './ui/PlayHud';
import { ProgressPanel } from './ui/ProgressPanel';
import { RankingPanel } from './ui/RankingPanel';
import { RealTimeStatus } from './ui/RealTime';
import { ResultsPanel } from './ui/ResultsPanel';
import { TopBar } from './ui/TopBar';
import { useTheme } from './ui/hooks';
import { t } from './i18n';

// El lienzo arrastra three.js: se descarga aparte, en paralelo con los datos del atlas.
const mapCanvas = import('./ui/MapCanvas');
const MapCanvas = lazy(() => mapCanvas);

function Loading({ error }: { error: string | null }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-paper p-8 text-center">
      {error ? (
        <div className="max-w-sm">
          <p className="display text-2xl">{t('No se ha podido cargar el mapa')}</p>
          <p className="mt-2 text-ink-soft">{error}</p>
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-5">
            {t('Reintentar')}
          </button>
        </div>
      ) : (
        <Unfolding />
      )}
    </div>
  );
}

function Unfolding() {
  return (
    <div className="flex flex-col items-center gap-4 text-center text-ink">
      <div className="animate-[spin_2.4s_cubic-bezier(0.6,0,0.4,1)_infinite]">
        <Logo size={52} />
      </div>
      <p className="label">{t('Desplegando el atlas…')}</p>
    </div>
  );
}

/** En el hueco del mapa, mientras se prepara. Con retardo: en un equipo rápido no llega a salir. */
function MapPending() {
  const pending = useApp((s) => s.mapPending);
  const pad = useApp((s) => s.pad);
  if (!pending) return null;
  return (
    <div role="status" className="map-pending pointer-events-none fixed z-10 grid place-items-center" style={pad}>
      <Unfolding />
    </div>
  );
}

export default function App() {
  const atlas = useApp((s) => s.atlas);
  const error = useApp((s) => s.error);
  const screen = useApp((s) => s.screen);
  const session = useApp((s) => s.session);
  const load = useApp((s) => s.load);
  const realTime = useSettings((s) => s.realTime);
  useTheme();

  // Lista de estudio o reto recibidos por enlace: se guardan, se dejan elegidos y se limpia la dirección.
  // Va antes de cargar el atlas: el enlace puede pedir otro mapa (?mapa=es).
  useEffect(() => {
    const shared = parseSharedList(window.location.search);
    const preset = parsePreset(window.location.search);
    if (!shared && !preset) return;
    const settings = useSettings.getState();
    if (shared) {
      // Las listas son del mapa del mundo. Si ya se recibió, se queda como esté: puede haberse editado.
      if (!settings.lists.some((l) => l.id === shared.id)) settings.saveList(shared);
      settings.setConfig({ map: 'world', scope: shared.id });
    }
    if (preset) settings.setConfig(preset);
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <ErrorBoundary>
      {/* reducedMotion="user": las transiciones respetan la preferencia del sistema */}
      {/* LazyMotion con `m.*`: sin él viene la librería entera, con arrastre y maquetación, para unos fundidos. */}
      <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="backdrop" />
        {atlas && (
          <Suspense fallback={null}>
            {/* Un lienzo (y un motor) por mapa: al cambiar de atlas se monta de nuevo, sin estado del anterior. */}
            <MapCanvas key={atlas.map} />
          </Suspense>
        )}
        {atlas && <MapPending />}
        <div className="grain" />

        {atlas ? (
          <>
            <TopBar />
            <MapControls />
            <AnimatePresence>{realTime && screen !== 'play' && screen !== 'results' && <RealTimeStatus key="real-time" />}</AnimatePresence>
            <AnimatePresence mode="wait">
              {screen === 'home' && <HomePanel key="home" />}
              {screen === 'explore' && <ExplorePanel key="explore" />}
              {screen === 'progress' && <ProgressPanel key="progress" />}
              {screen === 'lists' && <ListsPanel key="lists" />}
              {screen === 'ranking' && <RankingPanel key="ranking" />}
              {screen === 'results' && session && <ResultsPanel key="results" />}
              {screen === 'play' && session && <PlayHud key="play" />}
            </AnimatePresence>
          </>
        ) : (
          <Loading error={error} />
        )}
      </MotionConfig>
      </LazyMotion>
    </ErrorBoundary>
  );
}
