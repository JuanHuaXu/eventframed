import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

function replace(s,a,b){
  assert.equal(s.split(a).length,2,a);
  return s.replace(a,b);
}
async function capture(s){
  const rows=[],print=console.log;
  try{
    console.log=x=>rows.push(JSON.parse(x));
    await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
  }finally{console.log=print;}
  return rows;
}
const src=new URL('../goal8-rank-hydrate-v1/score.mjs',import.meta.url);
let base=readFileSync(src,'utf8');
for(const [a,b] of [
  ["new URL('../goal8-image-cutoff-v1/score.mjs',import.meta.url)",`new URL('../goal8-image-cutoff-v1/score.mjs',${JSON.stringify(src.href)})`],
  ['(control|late)-','(control|trace)-'],
  ["['control','late','late','control']","['control','trace','trace','control']"],
  ["        if(r.arm==='control')assert(Object.values(a).every(n=>n===0));",''],
])base=replace(base,a,b);
const serving=await capture(base);
for(const r of serving)assert(r.hydrate.resumed.live.raw_ranked>0);

const timing=readFileSync(new URL('../goal8-capture-offer-trace-v1/score.mjs',import.meta.url),'utf8');
const prelude='import assert from "node:assert/strict";\nimport {readFileSync} from "node:fs";\nimport {join} from "node:path";\n';
const timed=await capture(prelude+'const serving='+JSON.stringify(serving)+';\n'+timing.slice(timing.indexOf('const sum=')));
const release=readFileSync(new URL('../goal8-capacity-release-trace-v1/score.mjs',import.meta.url),'utf8');
const releases=await capture(replace(release,'assert.equal(trace.size,192);','assert.equal(trace.size,256);'));
let i=0;
for(const r of timed){
  if(r.arm==='trace'){
    r.release=releases[i++];
    assert.equal(r.release.build,r.build);
    assert(r.phases&&r.release);
  }
  console.log(JSON.stringify(r));
}
assert.equal(i,4);
assert.equal(i,releases.length);
