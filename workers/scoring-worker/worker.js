import 'dotenv/config';
import { consume } from '../../src/broker.js';
import { query } from '../../src/db.js';
import { scoreAnswers } from '../../src/scoring.js';
async function scoreAll(version){
 const keyResult=await query('SELECT key_data,dropped_questions FROM answer_keys WHERE version=$1',[version]);
 if(!keyResult.rowCount)throw new Error(`ANSWER_KEY_NOT_FOUND:${version}`);
 const {key_data:key,dropped_questions:dropped}=keyResult.rows[0];
 const sheets=await query("SELECT id,answers FROM answer_sheets WHERE status <> 'REVIEW_REQUIRED' ORDER BY id");
 for(const sheet of sheets.rows){
  const raw=scoreAnswers(sheet.answers,key,dropped);
  await query(`INSERT INTO scores(sheet_id,raw_marks,normalised_marks,answer_key_version,normalisation_version) VALUES($1,$2,$2,$3,1) ON CONFLICT(sheet_id) DO UPDATE SET raw_marks=EXCLUDED.raw_marks,normalised_marks=EXCLUDED.normalised_marks,answer_key_version=EXCLUDED.answer_key_version,normalisation_version=EXCLUDED.normalisation_version,scored_at=now()`,[sheet.id,raw,version]);
  await query("UPDATE answer_sheets SET status='SCORED',raw_marks=$2,answer_key_version=$3,normalisation_version=1 WHERE id=$1",[sheet.id,raw,version]);
 }
 console.log(`Scored ${sheets.rowCount} sheets with key v${version}`);
}
await consume('scoring.rescore',async message=>{
 const version=Number(message.answerKeyVersion);
 const seen=await query('SELECT 1 FROM processed_messages WHERE consumer=$1 AND message_id=$2',['scoring-worker',message.messageId]);
 if(seen.rowCount)return;
 await scoreAll(version);
 await query('INSERT INTO processed_messages(consumer,message_id) VALUES($1,$2) ON CONFLICT DO NOTHING',['scoring-worker',message.messageId]);
});
await consume('scan.batch.ready',async message=>{
 const key=await query('SELECT max(version)::int AS version FROM answer_keys');
 if(key.rows[0].version)await scoreAll(key.rows[0].version);
});
