import 'dotenv/config';
import express from 'express';
const app=express();app.use(express.json());
app.post('/send',async(req,res)=>{const failRate=Number(process.env.FAIL_RATE||0);if(Math.random()<failRate)return res.status(503).json({accepted:false,reason:'simulated_vendor_failure'});res.json({accepted:true,providerId:`${process.env.VENDOR_NAME||'vendor'}-${Date.now()}`});});
app.get('/health',(_req,res)=>res.json({status:'healthy',vendor:process.env.VENDOR_NAME}));
app.listen(Number(process.env.PORT||3100),()=>console.log(`${process.env.VENDOR_NAME} simulator on ${process.env.PORT||3100}`));
