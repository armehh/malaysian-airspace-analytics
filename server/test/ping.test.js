import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('GET /api/ping', () => {
  it('200 tanpa menyentuh DB', async () => {
    let queries = 0;
    const pool = { query: async () => { queries += 1; throw new Error('DB tidak sepatutnya dipanggil'); } };
    const app = createApp({ pool, config: { collectorSecret: 's', corsOrigin: '*', cacheTtlMs: 0 } });
    const res = await request(app).get('/api/ping').expect(200);
    expect(res.body).toEqual({ ok: true });
    expect(queries).toBe(0);
  });

  it('/api/health masih 503 bila DB tiada', async () => {
    const pool = { query: async () => { throw new Error('tiada'); } };
    const app = createApp({ pool, config: { collectorSecret: 's', corsOrigin: '*', cacheTtlMs: 0 } });
    await request(app).get('/api/health').expect(503);
  });
});
