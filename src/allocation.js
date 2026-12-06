export function allocateDeterministically(candidates, centres) {
  const remaining = new Map();
  for (const centre of centres) for (let shift=1;shift<=3;shift++) remaining.set(`${centre.id}:${shift}`, { ...centre, shift, used:0, groundUsed:0, scribeUsed:0 });
  const sorted=[...candidates].sort((a,b)=>new Date(a.appliedAt)-new Date(b.appliedAt)||String(a.id).localeCompare(String(b.id)));
  const result=[];
  for(const candidate of sorted){
    const shift=Number(candidate.shiftNo||1); let assigned=null;
    for(const district of candidate.districtPreferences||[]){
      const options=[...remaining.values()].filter(c=>c.shift===shift&&c.district===district&&c.used<c.capacity&&(!candidate.needsGroundFloor||c.groundUsed<c.groundFloorSeats)&&(!candidate.needsScribe||c.scribeUsed<c.scribeSeats)).sort((a,b)=>a.code.localeCompare(b.code));
      if(options.length){assigned=options[0];break;}
    }
    if(!assigned)throw new Error(`NO_ACCESSIBLE_CAPACITY:${candidate.id}`);
    assigned.used++;if(candidate.needsGroundFloor)assigned.groundUsed++;if(candidate.needsScribe)assigned.scribeUsed++;
    result.push({candidateId:candidate.id,centreId:assigned.id,shiftNo:shift,seatNo:assigned.used,groundFloor:!!candidate.needsGroundFloor,scribe:!!candidate.needsScribe});
  }
  return result;
}
