import { describe, it, expect } from 'vitest';
import { formatAge } from './freshness';
import { airlineLabel, pickLang, type T } from './i18n';

const ms: T = (a) => a;
const en: T = (_, b) => b;

describe('formatAge', () => {
  it('memilih unit yang sesuai', () => {
    expect(formatAge(12, ms)).toBe('12 minit lalu');
    expect(formatAge(60, en)).toBe('1 hour ago');
    expect(formatAge(180, ms)).toBe('3 jam lalu');
    expect(formatAge(35878, ms)).toBe('24 hari lalu');
    expect(formatAge(35878, en)).toBe('24 days ago');
  });
  it('jam pelayar yang lewat tidak memberi umur negatif', () => expect(formatAge(-2, ms)).toBe('0 minit lalu'));
});

describe('bahasa', () => {
  it('URL mengatasi pilihan tersimpan, lalai Bahasa Malaysia', () => {
    expect(pickLang('?lang=en', 'ms')).toBe('en');
    expect(pickLang('', 'en')).toBe('en');
    expect(pickLang('?lang=xx', null)).toBe('ms');
  });
  it('menterjemah kumpulan sahaja, bukan nama syarikat', () => {
    expect(airlineLabel('Lain-lain', en)).toBe('Others');
    expect(airlineLabel('AirAsia', en)).toBe('AirAsia');
  });
});
