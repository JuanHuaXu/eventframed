import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const label='eventframed-fixed-serial-restart-pairs-v1';
const hash=s=>createHash('sha256').update(s).digest();
const trials=Array.from({length:8},(_,i)=>i);
const first=k=>new Set(trials.slice().sort((a,b)=>Buffer.compare(hash(label+':'+k+':'+a),hash(label+':'+k+':'+b))).slice(0,4));
const modeFirst=first('mode'),cutFirst=first('cut');
const tag='SERIAL_TIMED_RESTART ';

function block(i){
  const seed=hash(label+':'+i).readUInt32BE();
  const cuts=cutFirst.has(i)?['archive-sealed','archive-unsealed']:['archive-unsealed','archive-sealed'];
  return cuts.map((cut,j)=>{
    const width=(Number(modeFirst.has(i))+j)%2;
    return [{seed,cut,width},{seed,cut,width:1-width}];
  });
}
const expected=trials.flatMap(i=>block(i));

export function scoreRows(raw,race){
  assert.ok(raw.includes('--- PASS: TestResearchSerialTimedRestart ('));
  assert.doesNotMatch(raw,/DATA RACE/);
  const rows=raw.split('\n').filter(l=>l.startsWith(tag)).map(l=>JSON.parse(l.slice(tag.length)));
  const plan=race?expected.slice(0,2):expected;
  assert.equal(rows.length,2*plan.length,'missing fixed sample count');
  return plan.map((pair,i)=>{
    const xs=rows.slice(i*2,i*2+2);
    for(const [j,r] of xs.entries()){
      const {seed,cut,width}=r;
      assert.deepEqual({seed,cut,width},pair[j],'launch order or fresh seed mismatch');
      assert.ok(r.captures===257&&r.journals===16,'wrong durable receipt count');
      assert.equal(r.archive_restored,cut==='archive-sealed','wrong publication state after recovery');
      assert.ok(Number.isSafeInteger(r.ack_ns)&&Number.isSafeInteger(r.open_ns)&&r.ack_ns>=r.open_ns&&r.open_ns>0,
        'invalid Open-to-ACK clocks');
    }
    const a=xs.find(r=>r.width===0),b=xs.find(r=>r.width===1);
    const openDelta=b.open_ns-a.open_ns;
    const afterOpenDelta=(b.ack_ns-b.open_ns)-(a.ack_ns-a.open_ns);
    const ackDelta=b.ack_ns-a.ack_ns;
    assert.equal(ackDelta,openDelta+afterOpenDelta);
    const ratio=b.ack_ns/a.ack_ns;
    return {block:Math.floor(i/2),seed:a.seed,cut:a.cut,firstWidth:xs[0].width,
      interleaved:{openNS:a.open_ns,ackNS:a.ack_ns},stagedSerial:{openNS:b.open_ns,ackNS:b.ack_ns},
      openDeltaNS:openDelta,afterOpenDeltaNS:afterOpenDelta,ackDeltaNS:ackDelta,ratio,
      absolute:b.ack_ns<=1e8,relative:ratio<=1.05,joint:b.ack_ns<=1e8&&ratio<=1.05};
  });
}
export function summarize(ordinary,race){
  const byBlock=trials.map(i=>Math.max(...ordinary.filter(p=>p.block===i).map(p=>p.ratio)));
  const ordered=byBlock.slice().sort((a,b)=>a-b);
  return { ordinary,race,
    gates:{
      absPass:ordinary.filter(p=>p.absolute).length,relPass:ordinary.filter(p=>p.relative).length,
      individualPass:ordinary.every(p=>p.joint),
      worstRatioByBlock:byBlock,
      medianWorstRatio:(ordered[3]+ordered[4])/2,upperMedianWorstRatio:ordered[6],upperCoverage:247/256,
      conditionalMedianPass:ordered[6]<=1.05,
    },
  };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  const dir=process.argv[2]??fileURLToPath(new URL('.',import.meta.url));
  const read=k=>readFileSync(join(dir,k+'.txt'),'utf8');
  console.log(JSON.stringify(summarize(scoreRows(read('ordinary'),false),scoreRows(read('race'),true)),null,2));
}
