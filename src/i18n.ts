import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import es from './locales/es.json';

export const locale = 'es';

i18next.use(initReactI18next).init({
  lng: locale,
  fallbackLng: locale,
  resources: { es: { translation: es } },
  interpolation: { escapeValue: false },
});

const dayFormat = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const momentFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
const percentFormat = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
const listFormat = new Intl.ListFormat(locale, { type: 'conjunction' });

export const formatDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`));
export const formatMoment = (iso: string) => momentFormat.format(new Date(iso));
export const formatPercent = (value: number) => percentFormat.format(value);
export const formatDecimal = (value: number) => decimalFormat.format(value);
export const formatList = (items: string[]) => listFormat.format(items);

export const today = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
