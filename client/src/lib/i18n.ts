import { useSyncExternalStore } from 'react';

export type Lang = 'ms' | 'en';
const KEY = 'airspace-lang';
const isLang = (v: unknown): v is Lang => v === 'ms' || v === 'en';

/** Keutamaan: ?lang= dalam URL, kemudian pilihan tersimpan, kemudian Bahasa Malaysia. */
export function pickLang(search: string, saved: string | null): Lang {
  const q = new URLSearchParams(search).get('lang');
  if (isLang(q)) return q;
  return isLang(saved) ? saved : 'ms';
}

function initial(): Lang {
  if (typeof window === 'undefined') return 'ms';
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storan disekat */ }
  return pickLang(window.location.search, saved);
}

let lang: Lang = initial();
if (typeof document !== 'undefined') document.documentElement.lang = lang;
const listeners = new Set<() => void>();

export function setLang(next: Lang) {
  lang = next;
  document.documentElement.lang = next;
  try { localStorage.setItem(KEY, next); } catch { /* storan disekat */ }
  listeners.forEach((f) => f());
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export type T = (ms: string, en: string) => string;

export function useLang(): { lang: Lang; t: T } {
  const l = useSyncExternalStore(subscribe, () => lang, () => 'ms' as Lang);
  return { lang: l, t: (ms, en) => (l === 'en' ? en : ms) };
}

/** Nama kumpulan yang datang daripada API dalam Bahasa Malaysia. Nama syarikat dipulangkan seperti asal. */
export function airlineLabel(name: string, t: T): string {
  if (name === 'Lain-lain') return t(name, 'Others');
  if (name === 'Tidak dikenal pasti') return t(name, 'Unidentified');
  return name;
}
