import type { T } from './i18n';

/** Dua larian 15 minit terlepas, ditambah sedikit kelonggaran. */
export const STALE_AFTER_MIN = 35;

/** 12 -> "12 minit lalu", 180 -> "3 jam lalu", 35878 -> "24 hari lalu". */
export function formatAge(min: number, t: T): string {
  const one = (n: number, ms: string, en: string) => t(`${n} ${ms} lalu`, `${n} ${en}${n === 1 ? '' : 's'} ago`);
  if (min < 60) return one(Math.max(0, min), 'minit', 'minute');
  if (min < 48 * 60) return one(Math.floor(min / 60), 'jam', 'hour');
  return one(Math.floor(min / 1440), 'hari', 'day');
}
