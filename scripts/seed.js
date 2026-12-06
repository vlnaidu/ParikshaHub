import 'dotenv/config';
import pg from 'pg';
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL||'postgres://pariksha:local_dev_password@localhost:5432/parikshahub'});
await pool.query(`INSERT INTO centres(code,district,capacity,ground_floor_seats,scribe_seats) VALUES ('HYD-01','HYDERABAD',1200,100,50),('RNG-01','RANGAREDDY',900,80,40) ON CONFLICT(code) DO NOTHING`);
const c=await pool.query(`INSERT INTO candidates(full_name,email,phone) VALUES ('Demo Candidate','demo.candidate@example.test','9000000000') ON CONFLICT(email) DO UPDATE SET full_name=EXCLUDED.full_name RETURNING id`);
const a=await pool.query(`INSERT INTO applications(candidate_id,exam_code) VALUES($1,'STATE-RECRUIT-2026') ON CONFLICT(candidate_id,exam_code) DO UPDATE SET exam_code=EXCLUDED.exam_code RETURNING id`,[c.rows[0].id]);
console.log(JSON.stringify({candidateId:c.rows[0].id,applicationId:a.rows[0].id},null,2));await pool.end();
