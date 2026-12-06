import 'dotenv/config';
import { createApp,start } from '../../src/http.js';
import { query } from '../../src/db.js';
import { publish } from '../../src/broker.js';
const app=createApp();
app.post('/api/payments',async(req,res)=>{
 const {applicationId,idempotencyKey,amountPaise=50000}=req.body||{};
 if(!applicationId||!idempotencyKey||!Number.isInteger(amountPaise)||amountPaise<0)return res.status(400).json({error:'applicationId, idempotencyKey and valid amountPaise required'});
 try {const r=await query(`INSERT INTO payments(application_id,amount_paise,idempotency_key) VALUES($1,$2,$3) ON CONFLICT(idempotency_key) DO UPDATE SET idempotency_key=EXCLUDED.idempotency_key RETURNING id,application_id AS "applicationId",amount_paise AS "amountPaise",status`,[applicationId,amountPaise,idempotencyKey]);return res.status(201).json({data:r.rows[0]});}
 catch(e){if(e.code==='23503')return res.status(404).json({error:'APPLICATION_NOT_FOUND'});throw e;}
});
app.post('/api/payments/:id/callback',async(req,res)=>{
 const {callbackId,gatewayReference,status='SUCCESS'}=req.body||{};
 if(!callbackId||!gatewayReference)return res.status(400).json({error:'callbackId and gatewayReference required'});
 const client=await (await import('pg')).default.Pool ? null : null;
 try {
  const inserted=await query('INSERT INTO payment_callbacks(callback_id,payment_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING callback_id',[callbackId,req.params.id]);
  if(!inserted.rowCount)return res.json({accepted:true,duplicate:true});
  const r=await query("UPDATE payments SET status=$2,gateway_reference=$3 WHERE id=$1 AND status <> 'SUCCESS' RETURNING id,application_id,status",[req.params.id,status==='SUCCESS'?'SUCCESS':'FAILED',gatewayReference]);
  if(r.rowCount && r.rows[0].status==='SUCCESS') await publish('payment.succeeded',{eventType:'PaymentSucceeded',paymentId:r.rows[0].id,applicationId:r.rows[0].application_id});
  return res.json({accepted:true,updated:r.rowCount===1});
 } catch(e){ if(e.code==='23503')return res.status(404).json({error:'PAYMENT_NOT_FOUND'}); throw e; }
});
app.post('/simulator/gateway/:paymentId/timeout-then-success',async(req,res)=>{
 const {gatewayReference=`gw-${req.params.paymentId}`}=req.body||{};
 // The first attempt intentionally times out. Two callbacks model a duplicate and a late delivery.
 await new Promise(resolve=>setTimeout(resolve,250));
 const callbackIds=['sim-callback-1','sim-callback-1'];
 for(const callbackId of callbackIds){await fetch(`http://localhost:${process.env.PORT||3002}/api/payments/${req.params.paymentId}/callback`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({callbackId,gatewayReference,status:'SUCCESS'})});}
 res.json({simulated:'timeout_then_duplicate_success',callbacks:2});
});
app.get('/api/payments/:id',async(req,res)=>{const r=await query('SELECT id,application_id AS "applicationId",amount_paise AS "amountPaise",status FROM payments WHERE id=$1',[req.params.id]);if(!r.rowCount)return res.status(404).json({error:'NOT_FOUND'});res.json({data:r.rows[0]});});
start(app,3002);
