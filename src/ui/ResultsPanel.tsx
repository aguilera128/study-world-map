import { levelLabel, levelOf } from '../game/population';
import { climateText } from '../game/climate';
import { useState, type CSSProperties } from 'react';
import { formatGrade, formatTime, plural } from '../app/format';
import { rankingOf } from '../app/ranking';
import { showCountry, useApp, useProgress, useSettings } from '../app/store';
import type { Atlas } from '../atlas/atlas';
import type { Country } from '../atlas/types';
import { modeDef, type GameConfig } from '../game/config';
import type { Outcome } from '../game/progress';
import { gradeLabel, missed, score } from '../game/session';
import { useLast, useWide } from './hooks';
import { Icon } from './Icon';
import { Flag, Panel } from './primitives';
import { Ranking } from './Ranking';
import { SyncOffer } from './SyncOffer';
import { t, LOCALE } from '../i18n';

const order = (i: number) => ({ '--i': i }) as CSSProperties;

const TONE: Record<Outcome, string> = { first: 'bg-ok', later: 'bg-help', failed: 'bg-bad' };

/** Lo que había que saber de un país en este reto, para la lista de repaso. */
function answerFor(country: Country, config: GameConfig, { continents, regions }: Atlas): string | null {
  if (config.mode === 'capital') return country.capital ?? null;
  if (config.mode === 'region') return regions[country.regions[0]].name;
  if (config.mode === 'continent') return continents[country.continents[0]];
  if (config.mode === 'climate') return climateText(country.climate, 2);
  if (config.mode === 'inhabitants') return country.population ? country.population.toLocaleString(LOCALE) : null;
  if (config.mode === 'population') {
    const level = levelOf(country);
    return level ? levelLabel(level) : null;
  }
  return null;
}

function Tile({ value, label, tone }: { value: number | string; label: string; tone?: string }) {
  return (
    <div className="flex-1 rounded-[10px] border border-rule-strong bg-surface px-3 py-2.5">
      <div className="display tabular flex items-center gap-2 text-2xl">
        {tone && <span className={`h-2.5 w-2.5 rounded-full ${tone}`} />}
        {value}
      </div>
      <div className="mt-0.5 text-xs font-semibold text-ink-soft">{label}</div>
    </div>
  );
}

/** Final de la partida: nota, resumen y los países que conviene repasar. */
export function ResultsPanel() {
  const atlas = useApp((s) => s.atlas)!;
  const session = useLast(useApp((s) => s.session))!;
  const newBest = useApp((s) => s.newBest);
  const reviewOnly = useApp((s) => s.reviewOnly);
  const daily = useApp((s) => s.daily);
  const streak = useProgress((s) => s.daily?.streak ?? 0);
  const [shared, setShared] = useState(false);
  const start = useApp((s) => s.start);
  const go = useApp((s) => s.go);

  const result = score(session);
  const toReview = missed(session);
  const mode = modeDef(session.config.mode, session.config.map);
  const perfect = result.first === result.total;
  const lists = useSettings((s) => s.lists);
  const ranking = rankingOf(session.config, { daily, review: reviewOnly, lists });

  const wide = useWide();
  const change = (
    <button type="button" onClick={() => go('home')} className="btn btn-ghost min-h-12 px-4">
      {t('Cambiar de reto')}
    </button>
  );

  return (
    <Panel label={t('Resultado')}>
      <p className="label" style={order(0)}>
        {daily ? t('Reto del día') : reviewOnly ? t('Repaso') : t('Resultado')} · {mode.title} · {session.scopeLabel}
      </p>

      <div className="mt-5 flex items-center gap-5" style={order(1)}>
        <div
          className={`stamp stamp-in flex-col gap-0! px-5! py-3! ${result.grade >= 5 ? 'text-ok-text' : 'text-bad-text'}`}
          style={{ '--tilt': '-5deg', animationDelay: '0.45s' } as CSSProperties}
        >
          <span className="tabular text-[3.25rem] leading-none tracking-normal">{formatGrade(result.grade)}</span>
          <span className="text-sm">{gradeLabel(result.grade)}</span>
        </div>
        <div className="min-w-0">
          <h1 className="display text-[1.75rem]">
            {perfect ? t('¡Pleno!') : result.grade >= 7 ? t('¡Muy bien!') : result.grade >= 5 ? t('Vas por buen camino') : t('Toca repasar')}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {perfect
              ? t('Has acertado todo a la primera.')
              : t('Has acertado a la primera {n} de {total}.', { n: result.first, total: plural(result.total, t('pregunta'), t('preguntas')) })}
          </p>
          {newBest && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-highlight px-2 py-0.5 text-sm font-bold text-[#1b2a3a]">
              <Icon name="star" size={15} />
              {t('Nueva mejor marca')}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 flex gap-2" style={order(2)}>
        <Tile value={result.first} label={t('A la primera')} tone={TONE.first} />
        <Tile value={result.later} label={t('Con ayuda')} tone={TONE.later} />
        <Tile value={result.failed} label={t('Sin acertar')} tone={TONE.failed} />
      </div>
      <div className="mt-2 flex gap-2" style={order(3)}>
        <Tile value={formatTime(result.ms)} label={t('Tiempo')} />
        <Tile value={result.bestStreak} label={t('Mejor racha')} />
      </div>

      {ranking && (
        <div className="mt-5" style={order(4)}>
          <Ranking category={ranking} result={{ grade: result.grade, ms: result.ms, total: result.total }} />
        </div>
      )}

      {toReview.length > 0 && (
        <section className="mt-6" style={order(4)}>
          <h2 className="label mb-2">
            {t('Para repasar')} · {toReview.length}
          </h2>
          <ul className="thin-scroll -mx-1 max-h-56 overflow-y-auto px-1">
            {toReview.map((index) => {
              const country = atlas.countries[index];
              // Si la respuesta es el propio nombre (la provincia que se llama como su capital), no se repite.
              const answer = answerFor(country, session.config, atlas);
              const extra = answer === country.name ? null : answer;
              return (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => showCountry(atlas, index)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[rgb(var(--shadow)/0.07)]"
                    title={t('Ver en el mapa')}
                  >
                    {/* El color de cómo salió la pregunta, que es lo que cuentan los recuadros de arriba: si después se
                        acertó el repaso, el mapa lo anota, pero aquí sigue contando como fallo. */}
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${TONE[session.results.find((r) => !r.review && r.country === index)?.outcome ?? 'failed']}`} />
                    {/* (las unidades de un país no tienen bandera: sin esto salía un hueco gris) */}
                    {(country.a2 || !atlas.frame) && <Flag a2={country.a2} height={18} />}
                    <span className="min-w-0 flex-1 truncate font-semibold">{country.name}</span>
                    {extra && <span className="shrink-0 text-sm text-ink-soft">{extra}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {daily && (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2" style={order(4)}>
          <span className="flex items-center gap-1.5 text-sm font-bold">
            <Icon name="flame" size={17} className="text-accent" />
            {t('Racha')}: {plural(streak, t('día'), t('días'))}
          </span>
          {reviewOnly ? (
            <p className="text-sm text-ink-soft">{t('Repetido: solo cuenta la primera vez que lo terminas.')}</p>
          ) : (
            <button
              type="button"
              className="btn min-h-10 px-4 text-sm"
              onClick={async () => {
                const text = t('Reto del día de Study World Map ({mode}): {grade} sobre 10. Racha: {streak}.', {
                  mode: mode.title,
                  grade: formatGrade(result.grade),
                  streak: plural(streak, t('día'), t('días')),
                });
                const url = window.location.origin + window.location.pathname;
                try {
                  // En el móvil abre el menú de compartir; en el escritorio se copia al portapapeles.
                  if (navigator.share) await navigator.share({ text, url });
                  else await navigator.clipboard.writeText(`${text} ${url}`);
                  setShared(true);
                } catch {
                  // Compartir cancelado o portapapeles sin permiso: no pasa nada.
                }
              }}
            >
              <Icon name={shared ? 'check' : 'link'} size={16} />
              {shared ? t('Resultado compartido') : t('Compartir resultado')}
            </button>
          )}
        </div>
      )}

      {/* En el móvil, lo que sigue a la partida se queda pegado al borde de la hoja, como «Empezar». */}
      <div
        data-sheet-foot
        className="sticky bottom-0 z-10 -mx-5 mt-5 flex flex-wrap gap-2.5 border-t border-rule bg-surface px-5 py-3 wide:static wide:mx-0 wide:mt-7 wide:border-0 wide:bg-transparent wide:p-0"
        style={order(5)}
      >
        {toReview.length > 0 && (
          <button type="button" onClick={() => start(toReview)} className="btn btn-accent min-h-12 px-5">
            <Icon name="replay" size={18} />
            {t('Repasar {n}', { n: plural(toReview.length, t('fallo'), t('fallos')) })}
          </button>
        )}
        <button type="button" onClick={() => start()} className={`btn min-h-12 px-5 ${toReview.length ? '' : 'btn-accent'}`}>
          {t('Otra partida')}
        </button>
        {wide && change}
      </div>
      {!wide && change}
      <SyncOffer style={order(6)} />
    </Panel>
  );
}
