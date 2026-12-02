import {readFileSync,writeFileSync} from 'node:fs';

function replace(s,a,b){
  if(s.split(a).length!==2)throw Error('Nonunique anchor: '+a);
  return s.replace(a,b);
}
async function run(s){await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));}

let capture=readFileSync(new URL('../goal8-capture-offer-trace-v1/overlay.mjs',import.meta.url),'utf8');
const armEdit="\nedit('research_full_backlog_restart_test.go',[";
if(capture.split(armEdit).length!==2)throw Error('Missing old arm boundary');
capture=capture.split(armEdit)[0];
capture=replace(capture,"['ElapsedUS int64', 'ElapsedUS, SendUS int64']",
  "['ElapsedUS, FinishedUS int64', 'ElapsedUS, FinishedUS, SendUS int64']");
capture=replace(capture,'2*labRecoveryCaptures','labRecoveryCaptures+labWaveOffered(context.WithValue(context.Background(),labCaptureWaveKey{},true))');
await run(capture);

let capacity=readFileSync(new URL('../goal8-capacity-release-trace-v1/overlay.mjs',import.meta.url),'utf8');
const width=' if len(ids)==4{labCut';
if(capacity.split(width).length!==3)throw Error('Unexpected retire-cut anchors');
capacity=capacity.replaceAll(width,' if len(ids)==4||len(ids)==8{labCut');
await run(capacity);

const path='internal/store/libravdbstore/research_full_backlog_restart_test.go';
let arms=readFileSync(path,'utf8');
arms=replace(arms,'[]string{"control","late","late","control"}','[]string{"control","trace","trace","control"}');
arms=replace(arms,
  '        c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=1","EF_LAB_IMAGE_CUTOFF=1","EF_LAB_RANK_HYDRATE=0")\n        if arm=="late"{c.Env=append(c.Env,"EF_LAB_RANK_HYDRATE=1")}',
  `        c.Env=append(c.Env,"EF_LAB_BATCH_EIGHT=1","EF_LAB_IMAGE_CUTOFF=1","EF_LAB_RANK_HYDRATE=1","EF_LAB_CAPTURE_OFFER_TRACE=0")
        if arm=="trace"&&recovering{c.Env=append(c.Env,"EF_LAB_CAPTURE_OFFER_TRACE=1")}`);
writeFileSync(path,arms);
