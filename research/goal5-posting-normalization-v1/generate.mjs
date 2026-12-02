import assert from 'node:assert/strict';
import {algorithms,benchmark as denseBenchmark} from '../goal5-posting-dense-v1/generate.mjs';

function edit(s,pairs){
 for(const [a,b,n=1] of pairs){
  assert.equal(s.split(a).length,n+1,a);
  s=s.replaceAll(a,()=>b);
 }
 return s;
}
export function pageVariants(page,dense){
 const {capped,adaptive}=algorithms(page);
 const routed=edit(adaptive,[
  ['SearchResearchDensePage','SearchResearchNormPage'],
  ['scanResearchBlocks','scanResearchNormBlocks'],
 ]);
 const core=edit(dense,[
  ['scanResearchBlocks','scanResearchNormBlocks'],
  ['var values [researchPageSize]float64','var values, norm [researchPageSize]float64'],
  ['base &^= researchPageSize - 1',`base &^= researchPageSize - 1
   for i:=range min(researchPageSize,len(x.ids)-base){
    norm[i]=.25+.75*float64(x.lengths[base+i])/avg
   }`],
  ['(.25+.75*float64(x.lengths[doc])/avg)','norm[offset]'],
 ]).slice(dense.indexOf('// Keep sorted'));
 return capped+'\n'+adaptive+'\n'+routed+'\n'+core;
}

export function norms(workspace){
 const at=workspace.indexOf('func (x *Index) workspaceScores');
 assert(at>=0);
 return workspace+'\n'+edit(workspace.slice(at),[
   ['workspaceScores','workspaceNormScores',2],
   ['SearchResearchWorkspace','SearchResearchNormWorkspace'],
   ['work *ResearchWorkspace)','work *ResearchWorkspace, norm []float64)',2],
   ['x.workspaceNormScores(ctx, query, work)','x.workspaceNormScores(ctx, query, work, norm)'],
   ['len(work.values)<len(x.ids)','len(work.values)<len(x.ids)||len(norm)!=len(x.ids)'],
   ['avg := float64(x.stats.Tokens) / float64(len(x.ids))',''],
   ['(.25+.75*float64(x.lengths[v.doc])/avg)','norm[v.doc]'],
   ['(.25+.75*float64(x.lengths[doc])/avg)','norm[doc]'],
 ])+`
func (x *Index) researchNormalization()[]float64{
 norm:=make([]float64,len(x.ids))
 if x.stats.Tokens==0{return norm}
 avg:=float64(x.stats.Tokens)/float64(len(x.ids))
 for i,d:=range x.lengths{norm[i]=.25+.75*float64(d)/avg}
 return norm
}
`;
}

export function benchmark(fanout){
 return edit(denseBenchmark(fanout),[
  ['docs[i] = Document{','terms.WriteString(strings.Repeat(" padding", (i+shift)%17))\n docs[i] = Document{'],
  ['methods := []func',`started:=time.Now()
   norm:=x.researchNormalization()
   normBuild:=time.Since(started).Nanoseconds()
   methods := []func`],
  ['x.SearchResearchPage,x.SearchResearchDensePage}',`x.SearchResearchPage,x.SearchResearchDensePage,x.SearchResearchNormPage,
   func(ctx context.Context,q string,k int)([]Hit,error){return x.SearchResearchNormWorkspace(ctx,q,k,w,norm)}}`],
  ['for pos := range 4 {','for pos := range 6 {'],
  ['slot := (layout + rep + pos) % 4','slot := (layout + rep + pos) % 6'],
  ['[4]string{"heap", "dense", "page", "adaptive"}','[6]string{"heap", "dense", "page", "adaptive", "blockNorm", "denseNorm"}'],
  ['NS, BytesPerCall, DenseScratch','NormBuildNS, NormBytes, NS, BytesPerCall, DenseScratch'],
  ['DenseScratch: int64(12 * n)','DenseScratch: int64(12 * n), NormBuildNS:normBuild,NormBytes:int64(8*len(norm))'],
 ]);
}
