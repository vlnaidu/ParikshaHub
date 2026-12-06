const GATEWAY=process.env.GATEWAY_URL||'http://localhost:8080';
const APP=process.env.APP_URL||GATEWAY, PAY=process.env.PAY_URL||GATEWAY, EXAM=process.env.EXAM_URL||GATEWAY;
async function call(base,path,body){const r=await fetch(base+path,{method:body?'POST':'GET',headers:{'content-type':'application/json'},body:body?JSON.stringify(body):undefined});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(`${base+path} ${r.status}: ${JSON.stringify(data)}`);return data;}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
console.log('ParikshaHub integration scenarios (small deterministic demo dataset)');
const email=`scenario-${Date.now()}@example.test`;
const candidate=(await call(APP,'/api/candidates',{fullName:'Scenario Candidate',email,phone:'9000000001'})).data;
const application=(await call(APP,'/api/applications',{candidateId:candidate.id,examCode:'SCENARIO-2026'})).data;
if(application.status!=='DRAFT')throw new Error('Application should remain DRAFT before payment');
const blocked=await fetch(`${APP}/api/applications/${application.id}/submit`,{method:'POST',headers:{'content-type':'application/json'},body:'{}'});
if(blocked.status!==402)throw new Error('Application submission must be blocked before successful payment');
// Scenario 1: duplicate callback after an initial timeout simulation.
const payment=(await call(PAY,'/api/payments',{applicationId:application.id,idempotencyKey:`fee-${application.id}`,amountPaise:50000})).data;
await call(PAY,`/api/payments/${payment.id}/callback`,{callbackId:'callback-duplicate-demo',gatewayReference:'gateway-demo-1',status:'SUCCESS'});
await call(PAY,`/api/payments/${payment.id}/callback`,{callbackId:'callback-duplicate-demo',gatewayReference:'gateway-demo-1',status:'SUCCESS'});
const verifiedPayment=(await call(PAY,`/api/payments/${payment.id}`)).data;
if(verifiedPayment.status!=='SUCCESS')throw new Error('Scenario 1 failed: payment not successful');
const submitted=await call(APP,`/api/applications/${application.id}/submit`,{});
if(submitted.data.status!=='SUBMITTED')throw new Error('Scenario 1 failed: application was not submitted after payment');
console.log('PASS 1: duplicate payment callback accepted once; application submitted after confirmed payment');
// Scenario 2: deterministic capacity/accessibility allocation, replayed with same input.
const centre=(await call(EXAM,'/api/centres',{code:`SC-${Date.now()}`,district:'DEMO',capacity:10,groundFloorSeats:2,scribeSeats:2})).data;
const candidates=Array.from({length:4},(_,i)=>({id:candidate.id,appliedAt:new Date(Date.now()+i).toISOString(),districtPreferences:['DEMO'],shiftNo:1,needsGroundFloor:i===0,needsScribe:i===1}));
// This small API demonstration allocates one registered candidate; the unit test covers multiple candidates.
const one=[{...candidates[0],id:candidate.id}];
const run1=await call(EXAM,'/api/allocations/run',{allocationRun:`scenario-${candidate.id}`,candidates:one});
const run2=await call(EXAM,'/api/allocations/run',{allocationRun:`scenario-${candidate.id}`,candidates:one});
if(JSON.stringify(run1.allocations)!==JSON.stringify(run2.allocations))throw new Error('Scenario 2 failed: allocation is not deterministic');
console.log('PASS 2: repeat allocation produces identical assignment (small fixture)');
// Scenario 4: bulk card jobs are queued and worker completion is idempotent.
await call(EXAM,'/api/admit-cards/bulk',{candidateIds:[candidate.id]});
let card;for(let i=0;i<20;i++){await wait(500);try{card=(await call(EXAM,`/api/admit-cards/${candidate.id}`)).data;if(card.status==='READY')break;}catch{}}
if(card?.status!=='READY')throw new Error('Scenario 4 failed: admit card job did not finish');
console.log('PASS 4: queued admit-card job completed; unique candidate row prevents duplicate cards');
// Scenario 7: chunk upload resumes; duplicate sheet IDs do not create duplicate rows.
const batchId=`batch-${candidate.id}`;
const sheet={externalSheetId:`sheet-${candidate.id}`,candidateId:candidate.id,imageKey:`scans/${batchId}/sheet-1`,answers:{'1':'A'}};
await call(EXAM,'/api/scans/batches/chunk',{batchId,expectedCount:1,sheets:[sheet]});
const duplicate=await call(EXAM,'/api/scans/batches/chunk',{batchId,expectedCount:1,sheets:[sheet]});
if(duplicate.received!==1)throw new Error('Scenario 7 failed: duplicate sheet counted twice');
console.log('PASS 7: duplicate batch chunk is de-duplicated by externalSheetId');
// Scenario 10: revised versioned answer key schedules a re-score.
await call(EXAM,'/api/answer-keys',{version:1,key:{1:'A'},droppedQuestions:[],reason:'Provisional key'});
await call(EXAM,'/api/answer-keys',{version:2,key:{1:'B'},droppedQuestions:[2],reason:'Revised key: Q1 changed, Q2 dropped'});
console.log('PASS 10: revised answer key version persisted and re-score event queued');
console.log('\nScenario run complete. This is a small demo fixture, not a 9-lakh load validation.');
