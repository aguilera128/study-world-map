import type { ReactNode } from 'react';
import { plural } from '../app/format';
import { useApp, useMapDef, useSettings } from '../app/store';
import { filterLabel } from '../game/config';
import { Icon } from './Icon';
import { t } from '../i18n';

/** Selector de qué países (o provincias) entran: las zonas del mapa y, en el del mundo, las listas de estudio guardadas. */
export function ScopeChips({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (scope: string) => void;
  /** Botones extra al final (p. ej. «Elegir países»). */
  children?: ReactNode;
}) {
  const atlas = useApp((s) => s.atlas)!;
  const def = useMapDef();
  const saved = useSettings((s) => s.lists);
  const lists = def.extras ? saved : [];
  return (
    // En el móvil, una sola fila que se desliza con el dedo; en pantalla ancha, varias filas.
    <div
      role="radiogroup"
      aria-label={def.text.scopeAria}
      className="-mx-5 flex gap-1.5 overflow-x-auto px-5 [scrollbar-width:none] wide:mx-0 wide:flex-wrap wide:overflow-visible wide:px-0 [&>*]:shrink-0"
    >
      {def.filters.map((r) => (
        <button
          key={r.id}
          type="button"
          role="radio"
          aria-checked={value === r.id}
          onClick={() => onChange(r.id)}
          className="tile min-h-9 px-3 text-sm font-semibold"
        >
          {filterLabel(atlas, r)}
        </button>
      ))}
      {lists.map((list) => (
        <button
          key={list.id}
          type="button"
          role="radio"
          aria-checked={value === list.id}
          onClick={() => onChange(list.id)}
          className="tile flex min-h-9 max-w-full items-center gap-1.5 px-3 text-sm font-semibold"
          title={`${t(list.name)} · ${t('Lista de estudio')}: ${plural(list.countries.length, t('país'), t('países'))}`}
        >
          <Icon name="list" size={15} className="shrink-0" />
          <span className="truncate">{t(list.name)}</span>
        </button>
      ))}
      {children}
    </div>
  );
}
