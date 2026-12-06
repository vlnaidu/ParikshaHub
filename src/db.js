import pg from 'pg';
const { Pool } = pg;
export const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 20 });
export async function query(text, params = []) { return pool.query(text, params); }
export async function healthDb() { await pool.query('SELECT 1'); return true; }
