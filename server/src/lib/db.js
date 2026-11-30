import pg from 'pg';

export function createPool(connectionString) {
  if (!connectionString) throw new Error('DATABASE_URL belum ditetapkan');
  // Neon/Supabase: letak ?sslmode=require dalam URL.
  const pool = new pg.Pool({ connectionString, max: 5, connectionTimeoutMillis: 15_000 });
  // Tanpa pendengar ini, sambungan melahu yang diputuskan pelayan (cth compute Neon digantung) mematikan proses Node.
  pool.on('error', (e) => console.error('Ralat sambungan DB (diabaikan, akan disambung semula):', e.message));
  return pool;
}
