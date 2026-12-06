export function scoreAnswers(answers, key, dropped=[]) {
 const drop=new Set(dropped.map(Number)); let score=0;
 for(let q=1;q<=150;q++){
   if(drop.has(q)){score+=1;continue;}
   const submitted=answers?.[q]; if(submitted===undefined||submitted===null||submitted==='')continue;
   const expected=key[q]; const accepted=Array.isArray(expected)?expected.map(String):[String(expected)];
   if(accepted.includes(String(submitted)))score+=1; else score-=0.25;
 }
 return Number(score.toFixed(2));
}
export function normalizeMarks(raw, shiftMean, shiftSd, overallMean, overallSd){
 if(!shiftSd) return Number(raw.toFixed(2));
 return Number((((raw-shiftMean)/shiftSd)*overallSd+overallMean).toFixed(2));
}
