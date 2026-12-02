/** Formatting helpers shared by the public site and the admin panel. */

import type { Language } from '@/i18n';

const LOCALE_BY_LANGUAGE: Record<Language, string> = {
  kk: 'kk-KZ',
  ru: 'ru-KZ',
  en: 'en-GB',
};

export function formatDate(value: string | null | undefined, lang: Language = 'ru'): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(LOCALE_BY_LANGUAGE[lang], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value: string | null | undefined, lang: Language = 'ru'): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(LOCALE_BY_LANGUAGE[lang], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatNumber(value: number | null | undefined, lang: Language = 'ru'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat(LOCALE_BY_LANGUAGE[lang]).format(value);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

/** `MM.DD.YYYY` — used for `<input type="date">` values. */
export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Picks the localized variant of a content field, falling back to the base value. */
export function localizeField<T extends object>(
  entity: T | null | undefined,
  field: 'title' | 'name' | 'summary' | 'description' | 'content',
  lang: Language,
): string {
  if (!entity) return '';
  const record = entity as Record<string, unknown>;
  const base = (record[field] as string | null | undefined) ?? '';
  if (lang === 'kk') {
    const kk = record[`${field}_kk`] as string | null | undefined;
    if (kk) return kk;
  }
  if (lang === 'en') {
    const en = record[`${field}_en`] as string | null | undefined;
    if (en) return en;
  }
  return base;
}

export function pluralize(count: number, forms: { one: string; few: string; many: string }): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms.one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms.few;
  return forms.many;
}
