import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const measurements=new Map();
for(const line of readFileSync(process.argv[2],'utf8').split('\n')){
 const m=/^BenchmarkLabLineageRefresh\/(\S+)-\d+\s+\d+\s+([\d.]+) ns\/op\s+(\d+) B\/op\s+(\d+) allocs\/op$/.exec(line);
 if(m){
  const xs=measurements.get(m[1])??[];
  xs.push(m.slice(2).map(Number));
  measurements.set(m[1],xs);
 }
}
const result=Object.fromEntries(['ReadAuthenticate','Sign96','Replace','Prepare'].map(k=>{
 const xs=measurements.get(k);
 assert.equal(xs?.length,3,k);
 const ns=xs.map(x=>x[0]).toSorted((a,b)=>a-b);
 return [k,{ns,median:ns[1],bytes:xs.map(x=>x[1]),allocs:xs.map(x=>x[2])}];
}));
const t=k=>result[k].median,read=t('ReadAuthenticate'),produce=t('Replace')+t('Sign96'),lookup=t('Prepare');
const amortized=Object.fromEntries([1,8,32,96].map(n=>[n,{reader:read/n+lookup,combined:(read+produce)/n+lookup}]));
console.log(JSON.stringify({result,amortized},null,2));
