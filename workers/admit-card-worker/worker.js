import 'dotenv/config';
import { consume } from '../../src/broker.js';
import { query } from '../../src/db.js';
await consume('admit-card.generate',async message=>{
 const seen=await query('SELECT 1 FROM processed_messages WHERE consumer=$1 AND message_id=$2',['admit-card-worker',message.messageId]);
 if(seen.rowCount)return;
 // The demo stores an object key reference. Production must render a PDF and upload it to S3.
 await query("UPDATE admit_cards SET status='READY',object_key=$2,updated_at=now() WHERE candidate_id=$1",[message.candidateId,`admit-cards/${message.candidateId}/v1.pdf`]);
 await query('INSERT INTO processed_messages(consumer,message_id) VALUES($1,$2) ON CONFLICT DO NOTHING',['admit-card-worker',message.messageId]);
 console.log('Admit card ready',message.candidateId);
});
