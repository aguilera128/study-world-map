import { density, levelLabel, levelOf } from '../game/population';
import { climateText } from '../game/climate';
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { formatArea, plural } from '../app/format';
import { useApp, useMapDef, useSettings } from '../app/store';
import { clockIn, differenceLabel, localOffsetMinutes, offsetLabel, offsetMinutes } from '../app/time';
import type { Atlas } from '../atlas/atlas';
import type { Country } from '../atlas/types';
import { resolveScope } from '../game/config';
import { normalize } from '../game/text';
import { useNow } from './hooks';
import { Icon } from './Icon';
import { Flag, Panel } from './primitives';
import { ScopeChips } from './ScopeChips';
import { lang, LOCALE, t } from '../i18n';

const order = (i: number) => ({ '--i': i }) as CSSProperties;

const currencyNames = new Intl.DisplayNames(LOCALE, { type: 'currency', fallback: 'none' });
const languageNames = new Intl.DisplayNames(LOCALE, { type: 'language', fallback: 'none' });
const capital = (text: string) => text.charAt(0).toLocaleUpperCase(LOCALE) + text.slice(1);

/**
 * Un dato de la ficha: el rótulo encima y el valor debajo. Los cortos van de dos en dos y los
 * largos (`wide`) ocupan la fila entera: así la ficha cabe sin desplazarse.
 */
function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`min-w-0 border-t border-rule py-1.5 ${wide ? 'col-span-2' : ''}`}>
      <dt className="label text-[0.625rem]">{label}</dt>
      <dd className="min-w-0 text-[0.9375rem] font-semibold leading-snug">{children}</dd>
    </div>
  );
}

function CountryCard({ atlas, country }: { atlas: Atlas; country: Country }) {
  const select = useApp((s) => s.select);
  const sovereign = country.sovereign ? atlas.byIdOrThrow(country.sovereign) : null;
  const neighbors = country.neighbors.map((i) => atlas.countries[i]).sort((a, b) => a.name.localeCompare(b.name, LOCALE));
  const level = levelOf(country);
  // Los nombres de monedas e idiomas los da el propio navegador en el idioma de la interfaz;
  // lo que no sabe nombrar (devuelve undefined) no se enseña.
  const currencies = (country.currencies ?? []).map((code) => `${capital(currencyNames.of(code) ?? code)} (${code})`);
  const languages = (country.languages ?? []).map((code) => languageNames.of(code)).filter((name): name is string => !!name).slice(0, 5).map(capital);
  const now = useNow(20_000);
  const time = country.tz ? clockIn(country.tz, now) : null;
  const offset = country.tz ? offsetMinutes(country.tz, now) : null;
  const kind =
    country.kind === 'country'
      ? null
      : sovereign
        ? t('Territorio de {x}', { x: sovereign.name })
        : country.kind === 'disputed'
          ? t('Territorio especial')
          : t('Territorio');

  return (
    <div style={{ animation: 'rise 0.4s var(--ease-out-soft) both' }}>
      <button type="button" onClick={() => select(-1)} className="btn btn-ghost -ml-3 mt-1.5 min-h-9 px-3 text-sm">
        <Icon name="back" size={16} />
        {t('Volver a la lista')}
      </button>
      <article className="cartouche mt-1 p-4">
        <div className="flex items-start gap-4">
          {/* Las provincias no tienen bandera en el atlas: sin hueco vacío. */}
          {(country.a2 || !atlas.frame) && <Flag a2={country.a2} height={40} className="mt-0.5 rounded-md" />}
          <div className="min-w-0">
            {kind && <p className="label">{kind}</p>}
            <h2 className="display text-[1.5rem]">{country.name}</h2>
          </div>
        </div>
        <dl className="mt-3 grid grid-flow-row-dense grid-cols-2 gap-x-4">
          {country.capital && (
            <Fact label={t('Capital')}>
              {country.capital}
              {country.capitalNote && <span className="font-normal text-ink-soft"> ({country.capitalNote})</span>}
            </Fact>
          )}
          {country.continents.length > 0 && <Fact label={t('Continente')}>{atlas.continents[country.continents[0]]}</Fact>}
          {/* En el mundo, solo donde afina el continente (América); en el mapa de un país, la comunidad. */}
          {country.regions.length > 0 && (country.regions[0].startsWith('am-') || atlas.frame) && (
            <Fact label={t('Región')}>{atlas.regions[country.regions[0]].name}</Fact>
          )}
          {time && offset !== null && (
            <Fact label={t('Hora local')} wide>
              <span className="tabular">{time}</span>
              <span className="font-normal text-ink-soft">
                {country.tzMulti && country.capital ? ` ${t('en {place}', { place: country.capital })}` : ''} · {offsetLabel(offset)} ·{' '}
                {differenceLabel(offset - localOffsetMinutes(now))}
              </span>
            </Fact>
          )}
          {country.climate.length > 0 && <Fact label={t('Clima')} wide>{climateText(country.climate)}</Fact>}
          {country.areaKm2 && <Fact label={t('Superficie')}>{formatArea(country.areaKm2)}</Fact>}
          {country.population && (
            <Fact label={t('Población')}>
              {country.population.toLocaleString(LOCALE)}
              {country.populationYear && <span className="font-normal text-ink-soft"> ({country.populationYear})</span>}
              {/* el nivel (alta, media o baja), que es lo que pregunta el reto de población */}
              {level && <span className="font-normal text-ink-soft"> · {levelLabel(level).toLowerCase()}</span>}
            </Fact>
          )}
          {density(country) !== null && <Fact label={t('Densidad')}>{t('{n} hab./km²', { n: Math.round(density(country)!).toLocaleString(LOCALE) })}</Fact>}
          {currencies.length > 0 && <Fact label={t('Moneda')}>{currencies.join(', ')}</Fact>}
          {languages.length > 0 && <Fact label={t('Idiomas')} wide={languages.length > 2}>{languages.join(', ')}</Fact>}
          {neighbors.length > 0 && (
            <Fact label={t('Vecinos')} wide>
              <span className="flex flex-wrap gap-1.5">
                {neighbors.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => select(n.index, true)}
                    className="tile px-2 py-0.5 text-sm font-semibold"
                    title={t('Ver {x}', { x: n.name })}
                  >
                    {n.name}
                  </button>
                ))}
              </span>
            </Fact>
          )}
        </dl>
        {country.note && <p className="mt-1 border-t border-rule pt-2 text-sm text-ink-soft">{country.note}</p>}
        {country.wd && (
          // Wikidata redirige al artículo de Wikipedia en el idioma pedido, si existe.
          <a
            href={`https://www.wikidata.org/wiki/Special:GoToLinkedPage/${lang}wiki/${country.wd}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex items-center gap-1.5 border-t border-rule pt-2 text-sm font-semibold text-ink-soft underline decoration-rule-strong underline-offset-4 hover:text-accent"
          >
            <Icon name="link" size={15} />
            {t('Más sobre {x} en Wikipedia', { x: country.name })}
          </a>
        )}
      </article>
    </div>
  );
}

/**
 * Para estudiar antes de jugar: la tabla de los países elegidos (con su continente y su capital)
 * y la ficha de cualquiera que se toque en el mapa o en la lista.
 */
export function ExplorePanel() {
  const atlas = useApp((s) => s.atlas)!;
  const { text } = useMapDef();
  const selected = useApp((s) => s.selected);
  const select = useApp((s) => s.select);
  const scopeId = useApp((s) => s.exploreScope);
  const setScope = useApp((s) => s.setExploreScope);
  const go = useApp((s) => s.go);
  const lists = useSettings((s) => s.lists);
  const setConfig = useSettings((s) => s.setConfig);
  const [query, setQuery] = useState('');

  const scope = useMemo(() => resolveScope(atlas, scopeId, lists), [atlas, scopeId, lists]);
  const q = normalize(query);
  // Con texto en el buscador se busca en todo el mapa (territorios incluidos); sin él, se ve la lista elegida.
  const rows = useMemo(() => {
    const pool = q ? atlas.countries.filter((c) => c.kind !== 'context') : scope.countries.map((i) => atlas.countries[i]);
    const sorted = [...pool].sort((a, b) => a.name.localeCompare(b.name, LOCALE));
    if (!q) return sorted;
    const keys = (c: Country) => [c.name, ...c.aliases, c.capital ?? ''].map(normalize).filter(Boolean);
    // Primero el que se llama justo así (Intro abre el primero): «Siberia» antes que «Siberia Occidental».
    const exact = sorted.filter((c) => keys(c).includes(q));
    const starts = sorted.filter((c) => !exact.includes(c) && keys(c).some((k) => k.startsWith(q)));
    const contains = sorted.filter((c) => !exact.includes(c) && !starts.includes(c) && keys(c).some((k) => k.includes(q)));
    return [...exact, ...starts, ...contains];
  }, [atlas, scope, q]);

  const pick = (country: Country) => {
    select(country.index, true);
    setQuery('');
  };

  return (
    <Panel label={t('Explorar el mapa')}>
      {/* Con un país abierto el título se quita: la ficha es lo que importa y así cabe entera. */}
      <p className={`label ${selected >= 0 ? 'hidden' : ''}`} style={order(0)}>
        {t('Explorar y estudiar')}
      </p>
      <h1 className={`display mt-2.5 text-[1.75rem] wide:text-[2.1rem] ${selected >= 0 ? 'hidden' : ''}`} style={order(1)}>
        {text.study}
      </h1>

      <form
        className={`relative ${selected >= 0 ? '' : 'mt-4'}`}
        style={order(2)}
        onSubmit={(e) => {
          e.preventDefault();
          if (q && rows[0]) pick(rows[0]);
        }}
      >
        <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-3 text-ink-faint" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (selected >= 0) select(-1);
          }}
          placeholder={text.search}
          aria-label={text.searchAria}
          autoComplete="off"
          spellCheck={false}
          className="min-h-11 w-full rounded-[10px] border border-rule-strong bg-surface pl-10 pr-4 font-semibold outline-none placeholder:font-normal placeholder:text-ink-faint focus:border-ink"
        />
      </form>

      {selected >= 0 ? (
        <CountryCard key={selected} atlas={atlas} country={atlas.countries[selected]} />
      ) : (
        <>
          {!q && (
            <div className="mt-4" style={order(3)}>
              <ScopeChips value={scope.id} onChange={setScope} />
            </div>
          )}

          <div className="mt-4 flex items-baseline justify-between gap-3" style={order(4)}>
            <h2 className="label">{q ? `${t('Resultados')} · ${rows.length}` : plural(rows.length, ...text.unit)}</h2>
            {!q && (
              <button
                type="button"
                onClick={() => {
                  setConfig({ scope: scope.id });
                  go('home');
                }}
                className="label transition-colors hover:text-accent"
              >
                {text.practice}
              </button>
            )}
          </div>
          <ul className="mt-1.5" style={order(5)}>
            {rows.map((country) => (
              <li key={country.id} className="border-t border-rule">
                <button
                  type="button"
                  onClick={() => pick(country)}
                  className="flex w-full items-center gap-3 px-1 py-2 text-left transition-colors hover:bg-[rgb(var(--shadow)/0.06)]"
                >
                  {(country.a2 || !atlas.frame) && <Flag a2={country.a2} height={16} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold leading-tight">{country.name}</span>
                    {country.capital && <span className="block truncate text-xs text-ink-soft">{country.capital}</span>}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-ink-soft">
                    {country.continents.length
                      ? atlas.continents[country.continents[0]]
                      : country.kind !== 'country'
                        ? t('Territorio')
                        : country.regions.length
                          ? atlas.regions[country.regions[0]].name
                          : ''}
                  </span>
                </button>
              </li>
            ))}
            {rows.length === 0 && <li className="border-t border-rule py-4 text-sm text-ink-soft">{text.notFound}</li>}
          </ul>
        </>
      )}

      <button type="button" onClick={() => go('home')} className="btn btn-ghost -ml-3 mt-5 min-h-10 px-3 text-sm" style={order(6)}>
        <Icon name="back" size={16} />
        {t('Volver a los retos')}
      </button>
    </Panel>
  );
}
