import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const path=process.argv[2];
let s=readFileSync(path,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
one('candidates := make([]model.Candidate, 0, len(results))',
  'lab,_:=ctx.Value(labRecallStagesKey{}).(*LabRecallStages)\n'+
  '\tif lab!=nil{lab.NominationN=len(results);for i,x:=range results{if x.Event.ID==lab.Target{lab.Nomination=i+1}}}\n'+
  '\tcandidates := make([]model.Candidate, 0, len(results))');
one('journal := model.BayesianJournalEntry{',
  'if lab!=nil{lab.RankedN=len(candidates);for i,x:=range candidates{if x.Event.ID==lab.Target{lab.Ranked=i+1}}}\n'+
  '\tjournal := model.BayesianJournalEntry{');
one('packet := model.ContextPacket{',
  'if lab!=nil{\n'+
  '\t\tif len(candidates)>0{lab.FirstScore=candidates[0].Score;lab.FirstTokens=candidates[0].EstimatedTokens}\n'+
  '\t\tfor _,x:=range candidates{if x.Event.ID==lab.Target{lab.TargetScore=x.Score;lab.TargetTokens=x.EstimatedTokens}}\n'+
  '\t\tcapOff:=s.config.PackingPolicy;capOff.EvidenceOccupancyLimit=0\n'+
  '\t\tfor _,x:=range packing.Select(candidates,posteriorKeys,packK,recallK,tokenBudget,capOff).Candidates{if x.Event.ID==lab.Target{lab.CapDisabledWouldPack=true}}\n'+
  '\t\tif lab.UseRepresentative{packingResult,lab.RepresentativeChanged=packing.LabRequestRepresentative(request.Query,candidates,posteriorKeys,s.config.PackingPolicy,packingResult)}\n'+
  '\t\tlab.PackedN=len(packingResult.Candidates);for i,x:=range packingResult.Candidates{if x.Event.ID==lab.Target{lab.Packed=i+1}}\n\t}\n'+
  '\tpacket := model.ContextPacket{');
writeFileSync(path,s);
