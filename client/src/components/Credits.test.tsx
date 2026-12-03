import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Credits from './Credits';
import { FEEDS } from '../lib/feeds';

const html = renderToStaticMarkup(<Credits />);

describe('Credits', () => {
  it('mengkreditkan keempat-empat feed dengan pautan luaran selamat', () => {
    expect(FEEDS.map((f) => f.name)).toEqual(['adsb.lol', 'airplanes.live', 'adsb.fi', 'OpenSky Network']);
    for (const f of FEEDS) {
      expect(html).toContain(f.name);
      expect(html).toContain(`href="${f.url}"`);
    }
  });

  it('semua pautan dibuka di tab baharu dengan rel noopener', () => {
    const anchors = html.match(/<a [^>]*>/g) ?? [];
    expect(anchors.length).toBeGreaterThan(5);
    for (const a of anchors) {
      expect(a).toContain('target="_blank"');
      expect(a).toContain('rel="noopener noreferrer"');
    }
  });

  it('atribusi OpenStreetMap, penafian dan pautan KenalLangit ada', () => {
    expect(html).toContain('openstreetmap.org/copyright');
    expect(html).toContain('bukan jumlah rasmi penerbangan');
    expect(html).toContain('https://kenal-langit-2-0.onrender.com');
  });
});
