import 'dotenv/config';
import fs from 'node:fs';
import pg from 'pg';
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL||'postgres://pariksha:local_dev_password@localhost:5432/parikshahub'});
const sql=fs.readFileSync(new URL('../infrastructure/migrations/001_init.sql',import.meta.url),'utf8');
await pool.query(sql);await pool.end();console.log('Database migration applied.');
