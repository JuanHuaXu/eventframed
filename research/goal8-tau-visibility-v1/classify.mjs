export function reason(row,probes,deadline){
  const [lower,upper]=row;
  if(lower>deadline)return 'storageNotVisible';
  if(probes.some(p=>p.Found&&p.ReadEnd<=deadline))return 'ackAfterRead';
  if(upper<=deadline&&probes.every(p=>p.ReadStart>=deadline||(!p.Found&&p.ReadEnd<=deadline)))
    return 'noTimelySuccessfulLookup';
  return 'unresolved';
}
