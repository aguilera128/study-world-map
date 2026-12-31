import { motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../app/store';
import { t } from '../i18n';
import { usePad, useWide } from './hooks';

export function Flag({ a2, height = 24, className = '' }: { a2: string | null; height?: number; className?: string }) {
  const width = Math.round((height * 4) / 3);
  if (!a2) return <span style={{ width, height }} className={`inline-block shrink-0 rounded-[3px] bg-sunken ${className}`} />;
  return (
    <img
      src={`/flags/${a2}.svg`}
      alt=""
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={`inline-block shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_var(--rule-strong)] ${className}`}
    />
  );
}

interface SegmentedOption<T> {
  value: T;
  label: ReactNode;
  title?: string;
}

/** Grupo de opciones excluyentes en fila. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className = '',
}: {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex flex-wrap gap-1.5 ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          title={option.title}
          onClick={() => onChange(option.value)}
          className="tile flex min-h-9 items-center gap-1.5 px-3 text-sm font-semibold"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Columna de contenido que acompaña al mapa: a la izquierda en pantallas anchas (fundida con el
 * papel) y como hoja inferior en el móvil. Reserva su hueco para que la cámara no encuadre debajo.
 */
export function Panel({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLElement>(null);
  const wide = useWide();
  usePad(ref, wide ? 'left' : 'bottom', wide ? 0.68 : 1);
  // En el móvil la hoja se pliega y deja a la vista solo su última fila —el botón de empezar— para
  // ver el mapa entero. Se pliega deslizándola hacia abajo (desde arriba del todo) o tocando el
  // tirador; plegada, el tirador es una fila entera que dice qué hace y se abre también deslizando
  // hacia arriba en cualquier punto.
  const [folded, setFolded] = useState(false);
  const touch = useRef<{ y: number; atTop: boolean } | null>(null);
  const fold = (value: boolean) => {
    if (value && ref.current) ref.current.scrollTop = 0;
    setFolded(value);
  };
  const closed = !wide && folded;
  return (
    <motion.aside
      ref={ref}
      aria-label={label}
      initial={{ opacity: 0, x: wide ? -28 : 0, y: wide ? 0 : 40 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: wide ? -28 : 0, y: wide ? 0 : 40 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={`panel fixed inset-x-0 bottom-0 z-30 overscroll-contain transition-[max-height] duration-300 wide:inset-y-0 wide:right-auto wide:max-h-none wide:w-[40rem] wide:overflow-hidden ${closed ? 'overflow-hidden' : 'max-h-[60dvh] overflow-y-auto'}`}
      // Plegada, el CSS oculta todo el contenido menos la fila del pie (data-sheet-foot).
      data-folded={closed || undefined}
      onTouchStart={wide ? undefined : (e) => (touch.current = { y: e.touches[0].clientY, atTop: (ref.current?.scrollTop ?? 0) <= 0 })}
      onTouchEnd={
        wide
          ? undefined
          : (e) => {
              const from = touch.current;
              touch.current = null;
              if (!from) return;
              const moved = e.changedTouches[0].clientY - from.y;
              if (folded && moved < -24) fold(false);
              else if (!folded && from.atTop && moved > 56) fold(true);
            }
      }
    >
      {!wide && (
        <button type="button" className="sheet-handle" data-folded={folded || undefined} aria-expanded={!folded} onClick={() => fold(!folded)} title={folded ? t('Desplegar el panel') : t('Plegar el panel')}>
          <span className="sr-only">{folded ? t('Desplegar el panel') : t('Plegar el panel')}</span>
          {folded && (
            <span aria-hidden="true" className="sheet-handle-label">
              {t('Más opciones')}
            </span>
          )}
        </button>
      )}
      <div className="panel-body stagger wide:max-w-[30rem] px-5 pb-7 pt-1 wide:pt-5 wide:pb-8 wide:pl-10 wide:pr-[4.5rem] wide:pt-[clamp(4.75rem,10vh,6rem)]">{children}</div>
    </motion.aside>
  );
}

/**
 * Menú de los controles del mapa en el móvil: una hoja que sube desde abajo, por encima de todo. Va en
 * <body> porque un «fixed» dentro de los controles se colocaría respecto a ellos y no a la pantalla.
 */
export function Sheet({ ref, title, onClose, children }: { ref: Ref<HTMLDivElement>; title: string; onClose: () => void; children: ReactNode }) {
  // El foco entra en la hoja, que está al final del documento, y al cerrarla vuelve al botón que la abrió.
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    useApp.setState({ closeSheet: onClose });
    return () => {
      useApp.setState({ closeSheet: null });
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
    // (solo al abrir y al cerrar: `onClose` cambia en cada dibujo, pero siempre hace lo mismo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <div
      ref={ref}
      className="fixed inset-0 z-50 flex flex-col justify-end"
      // Las teclas se quedan en la hoja: si no, durante una partida responderían la pregunta de detrás.
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}
    >
      <button type="button" aria-label={t('Cerrar')} onClick={onClose} className="absolute inset-0 bg-[rgb(var(--shadow)/0.45)]" />
      <div className="thin-scroll relative max-h-[78dvh] overflow-y-auto overscroll-contain rounded-t-[20px] border-t border-rule-strong bg-surface px-5 pb-6 pt-3 outline-none" ref={panel} tabIndex={-1} role="dialog" aria-label={title}>
        <div className="sticky top-0 z-10 -mx-5 mb-2 flex items-center justify-between bg-surface px-5 py-2">
          <h2 className="display text-xl">{title}</h2>
          <button type="button" onClick={onClose} className="btn btn-ghost min-h-10 px-3 text-sm">
            {t('Cerrar')}
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Título de sección numerado, como los apartados de una leyenda. */
export function Step({ n, children, className = 'mb-2' }: { n: number; children: ReactNode; className?: string }) {
  return (
    <div className={`label flex items-center gap-2 ${className}`}>
      <span className="display grid h-5 w-5 place-items-center rounded-full border border-rule-strong text-[0.6875rem] tracking-normal text-ink">
        {n}
      </span>
      {children}
    </div>
  );
}
