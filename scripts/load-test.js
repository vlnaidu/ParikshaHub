const base=process.env.EXAM_URL||'http://localhost:3003';
const candidateId=process.argv[2];
if(!candidateId){console.error('Usage: npm run load -- <candidateId>');process.exit(2);}
const n=500, start=Date.now();let ok=0,failed=0;
await Promise.all(Array.from({length:n},async()=>{try{const r=await fetch(`${base}/api/results/${candidateId}`);if(r.ok)ok++;else failed++;}catch{failed++;}}));
console.log(JSON.stringify({requests:n,success:ok,failed,durationMs:Date.now()-start,requestsPerSecond:Number((ok/((Date.now()-start)/1000)).toFixed(2)),note:'Local smoke load only; not a 20-lakh peak benchmark.'},null,2));
