import express from 'express';
import cors from 'cors';
export function createApp() {
 const app = express(); app.use(cors()); app.use(express.json({limit:'10mb'}));
 app.get('/health', (_req,res)=>res.json({status:'healthy', service:process.env.SERVICE_NAME || 'parikshahub'}));
 app.use((err,_req,res,_next)=>{ console.error(err); res.status(500).json({error:'INTERNAL_ERROR'}); });
 return app;
}
export function start(app, fallback) { const port=Number(process.env.PORT || fallback); app.listen(port,()=>console.log(`${process.env.SERVICE_NAME || 'service'} listening on ${port}`)); }
