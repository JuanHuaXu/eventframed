import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

function edit(file,pairs){
 let s=readFileSync(file,'utf8');
 for(const [a,b] of pairs){
  assert.equal(s.split(a).length,2,file+': '+a);
  s=s.replace(a,()=>b);
 }
 writeFileSync(file,s);
}
edit('internal/epistemic/evidence.go',[
 ['func Describe(event model.Event) Descriptor {',`func Describe(event model.Event) Descriptor{return describe(event,true)}
func EvidenceGroupKey(event model.Event)string{return describe(event,false).EvidenceGroupKey}
func describe(event model.Event,withTerms bool)Descriptor{`],
 ['return Descriptor{ClaimKey: claimKey,','var claimTerms map[string]struct{}\n if withTerms{claimTerms=terms(claim)}\n return Descriptor{ClaimKey: claimKey,'],
 ['claimTerms: terms(claim)','claimTerms: claimTerms'],
]);
edit('internal/service/service.go',[
 ['candidate.EvidenceGroupKey = epistemic.Describe(result.Event).EvidenceGroupKey',`
 if labExactNative{
  candidate.EvidenceGroupKey=epistemic.EvidenceGroupKey(result.Event)
  labNativeKeyCount.Add(1)
 }else{candidate.EvidenceGroupKey=epistemic.Describe(result.Event).EvidenceGroupKey}`],
 ['contractCandidates := make([]retrieval.Candidate, 0, len(candidates))',`
 if labExactNative&&rankShortcutSafe(s.ranker,candidates,recallK){
  labNativeRankCount.Add(1)
  return rankPassthrough(candidates),nil
 }
 contractCandidates := make([]retrieval.Candidate, 0, len(candidates))`],
]);
const rank=readFileSync(new URL('../goal5-recall-rank-v1/rank.go.txt',import.meta.url),'utf8');
writeFileSync('internal/service/research_native_exact.go',
 rank.replace('"math"','"math"\n "os"\n "sync/atomic"')+`
var labExactNative=os.Getenv("EF_ARCHIVE_EXACT_SERVICE")=="1"
var labNativeKeyCount,labNativeRankCount atomic.Uint64
func LabNativeExactServiceCounts()(uint64,uint64){
 return labNativeKeyCount.Load(),labNativeRankCount.Load()
}
`,{flag:'wx'});
const path='internal/store/libravdbstore/research_archive_handler_load_test.go';
const seq=readFileSync(path,'utf8').match(/\[\]string\{"native20-50","receipt20-50","pressure-50"[^}]*\}/)?.[0];
assert(seq);
edit(path,[
 [seq,'[]string{"native20-50","exact20-50","exact20-50","native20-50"}'],
 ['"503","541","577","613"}[i/4]','"2237","2269"}[i/2]'],
 ['if i>=8{recallRate="200"}','if i>=2{recallRate="200"}'],
 ['"EF_ARCHIVE_AUDIT_HYDRATE="+auditHydrate,','"EF_ARCHIVE_AUDIT_HYDRATE="+auditHydrate,"EF_ARCHIVE_EXACT_SERVICE="+map[bool]string{true:"1",false:"0"}[strings.HasPrefix(mode,"exact")],'],
 ['AuditEarlyStarts,AuditEarlyDefers uint64','AuditEarlyStarts,AuditEarlyDefers,ExactKeys,ExactRanks uint64'],
 ['r.AuditEarlyStarts,r.AuditEarlyDefers=service.LabArchiveAuditPressureCounts()',
  'r.AuditEarlyStarts,r.AuditEarlyDefers=service.LabArchiveAuditPressureCounts()\n r.ExactKeys,r.ExactRanks=service.LabNativeExactServiceCounts()'],
]);
