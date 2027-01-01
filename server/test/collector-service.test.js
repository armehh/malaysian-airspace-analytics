import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createCollector } from '../src/collector/service.js';

const MIN = 60_000;
const config = { collectorSecret: 's', corsOrigin: '*', cacheTtlMs: 0 };
const poolWithLast = (last) => ({ query: vi.fn(async () => ({ rows: [{ last }] })) });
afterEach(() => vi.restoreAllMocks());

describe('pengawas collector', () => {
  const T0 = Date.parse('2027-01-01T00:00:00Z');

  it('berjalan sendiri bila larian terakhir sudah lama (cron dilumpuhkan)', async () => {
    const collect = vi.fn(async () => ({ ok: true }));
    const c = createCollector({ pool: poolWithLast(new Date(T0 - 25 * 24 * 60 * MIN)), collect, now: () => T0 });
    await c.tick();
    expect(collect).toHaveBeenCalledTimes(1);
  });

  it('berjalan pada DB yang belum pernah ada larian', async () => {
    const collect = vi.fn(async () => ({ ok: true }));
    await createCollector({ pool: poolWithLast(null), collect, now: () => T0 }).tick();
    expect(collect).toHaveBeenCalledTimes(1);
  });

  it('tidak bertindak selagi cron sihat, dan membaca DB sekali sahaja', async () => {
    let t = T0;
    const collect = vi.fn(async () => ({ ok: true }));
    const pool = poolWithLast(new Date(T0 - 5 * MIN));
    const c = createCollector({ pool, collect, now: () => t });
    await c.tick();
    for (let i = 0; i < 4; i++) { await c.run(); for (let m = 0; m < 15; m++) { t += MIN; await c.tick(); } }
    expect(collect).toHaveBeenCalledTimes(4); // hanya larian cron
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  it('larian gagal tidak diulang setiap minit', async () => {
    let t = T0;
    const collect = vi.fn(async () => ({ ok: false, error: 'feed' }));
    const c = createCollector({ pool: poolWithLast(null), collect, now: () => t });
    for (let m = 0; m < 18; m++) { await c.tick(); t += MIN; }
    expect(collect).toHaveBeenCalledTimes(1);
    t += MIN; await c.tick();
    expect(collect).toHaveBeenCalledTimes(2);
  });

  it('DB tidak tersedia: tidak ranap dan tidak mengetuk DB setiap minit', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const pool = { query: vi.fn(async () => { throw new Error('kuota habis'); }) };
    const collect = vi.fn(async () => { throw new Error('kuota habis'); });
    let t = T0;
    const c = createCollector({ pool, collect, now: () => t });
    for (let m = 0; m < 10; m++) { await c.tick(); t += MIN; }
    expect(pool.query).toHaveBeenCalledTimes(1);
    expect(collect).not.toHaveBeenCalled();
    expect(await c.run()).toEqual({ ok: false, error: 'kuota habis' });
  });
});

describe('POST /api/collect tidak membuat cron-job.org melumpuhkan job', () => {
  const post = (app) => request(app).post('/api/collect').set('x-collector-secret', 's');

  it('DB gagal: 200 dengan ok:false', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = createApp({ pool: {}, config, collect: async () => { throw new Error('DB'); } });
    expect((await post(app).expect(200)).body).toEqual({ ok: false, error: 'DB' });
  });

  it('larian perlahan: 202 segera, panggilan kedua berkongsi larian yang sama', async () => {
    let finish;
    const collect = vi.fn(() => new Promise((r) => { finish = r; }));
    const app = createApp({ pool: {}, config: { ...config, collectWaitMs: 20 }, collect });
    expect((await post(app).expect(202)).body).toEqual({ accepted: true });
    await post(app).expect(202);
    expect(collect).toHaveBeenCalledTimes(1);
    finish({ ok: true });
  });
});
