import { LOCALE, ownNames, type IntlNames } from '../i18n';

// Fechas y nombres de monedas e idiomas en el idioma de la interfaz. Los da el navegador con `Intl`,
// salvo en euskera y gallego, que Chrome no trae o trae a medias: esos, los de src/i18n/intl/.

/** Las formas de fecha de la aplicación. Son las mismas de scripts/build-intl.mjs. */
export const SHAPES = {
  /** 31 de diciembre de 2026 */
  long: { dateStyle: 'long' },
  /** 31 de diciembre */
  dayMonth: { day: 'numeric', month: 'long' },
  /** jue, 31 dic */
  short: { weekday: 'short', day: 'numeric', month: 'short' },
  /** jue, 13:05 */
  weekdayTime: { weekday: 'short', hour: '2-digit', minute: '2-digit' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateShape = keyof typeof SHAPES;

/** Una fecha con los nombres y el orden de `names`, en la hora local. */
export function dateWith(names: IntlNames, date: Date, shape: DateShape): string {
  const two = (n: number) => String(n).padStart(2, '0');
  const parts: Record<string, string> = {
    year: String(date.getFullYear()),
    month: names.months[shape === 'short' ? 'short' : 'long'][date.getMonth()],
    day: String(date.getDate()),
    weekday: names.weekdays[date.getDay()],
    hour: two(date.getHours()),
    minute: two(date.getMinutes()),
  };
  return names.shapes[shape].replace(/\{(\w+)\}/g, (_, part: string) => parts[part]);
}

export const formatDate = (date: Date, shape: DateShape): string => (ownNames ? dateWith(ownNames, date, shape) : date.toLocaleString(LOCALE, SHAPES[shape]));

const currencies = new Intl.DisplayNames(LOCALE, { type: 'currency', fallback: 'none' });
const languages = new Intl.DisplayNames(LOCALE, { type: 'language', fallback: 'none' });

/** Nombre de una moneda por su código, o undefined si no se sabe. */
export const currencyName = (code: string): string | undefined => (ownNames ? ownNames.currencies[code] : currencies.of(code));
/** Nombre de un idioma por su código, o undefined si no se sabe. */
export const languageName = (code: string): string | undefined => (ownNames ? ownNames.languages[code] : languages.of(code));
