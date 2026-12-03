import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const measurements={};
for(const line of readFileSync(process.argv[2],'utf8').split('\n')){
 const m=/^Benchmark(\S+)-\d+\s+\d+\s+([\d.]+) ns\/op\s+(\d+) B\/op\s+(\d+) allocs\/op$/.exec(line);
 if(m)(measurements[m[1]]??=[]).push(m.slice(2).map(Number));
}
const keys=['EvidenceVerify/cached=false','EvidenceVerify/cached=true','LabLineage/Open96','LabLineage/PointVerify','LabLineage/Lookup96'];
assert.equal(Object.keys(measurements).length,keys.length);
const result=Object.fromEntries(keys.map(k=>{
 const xs=measurements[k];
 assert.equal(xs?.length,3,k);
 const ns=xs.map(x=>x[0]).toSorted((a,b)=>a-b);
 return [k,{ns,median:ns[1],bytes:xs.map(x=>x[1]),allocs:xs.map(x=>x[2])}];
}));
const t=k=>result[k].median;
const build=t(keys[2]),lookup=t(keys[4]);
const amortized=Object.fromEntries([1,2,8,14,32,96].map(n=>[n,(build+n*lookup)/n]));
const breakEven=Object.fromEntries([keys[0],keys[1],keys[3]].map(k=>[k,Math.floor(build/(t(k)-lookup))+1]));
console.log(JSON.stringify({result,amortized,breakEven},null,2));
