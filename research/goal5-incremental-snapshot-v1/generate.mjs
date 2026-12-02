import assert from 'node:assert/strict';

export function incremental(s){
 const replace=(a,b)=>{
  assert.equal(s.split(a).length,2,a);
  s=s.replace(a,()=>b);
 };
 replace('source [][]Document, qs','seed []Document, batches []documentBatch, qs');
 replace('source[0], source[0][0].AvailableAt','seed, seed[0].AvailableAt');
 replace('o, api := newViewOwner(hybrid), newBudgetAPI(hybrid)',`
  o, api := newViewOwner(hybrid), newBudgetAPI(hybrid)
  queue:=newFoldedQueue(seed,seed[0].AvailableAt)`);
 replace('queue := &rebuildQueue{kick: make(chan struct{}, 1)}','var applyErr error');
 replace('queue.offer(offeredRevision{i, at})','if applyErr=queue.apply(batches[i-1],at);applyErr!=nil{break}');
 replace('pending, done := queue.next(live < 3)','pending, docs,cutoff,done:=queue.take(live<3)');
 replace('docs := source[pending.seq]','');
 replace('next, e := NewResearchPacked(context.Background(), docs, docs[0].AvailableAt)','next, e := NewResearchPacked(context.Background(),docs,cutoff)');
 replace('begin = time.Now().Add(3 * time.Millisecond)','if applyErr!=nil{t.Fatal(applyErr)}\n begin = time.Now().Add(3 * time.Millisecond)');
 replace('row.Replaced = queue.replaced','row.Replaced=queue.replaced\n if queue.current!=revisions{t.Fatal("accepted source sequence incomplete")}');
 replace('for i, d := range source {\n\t\tv, e := NewResearchPacked(context.Background(), d, d[0].AvailableAt)',`
 source,cutoffs:=oracleSnapshots(seed,batches)
 for i,d:=range source{
  v,e:=NewResearchPacked(context.Background(),d,cutoffs[i])`);
 replace('shift := 1103','shift := 5279');
 replace('shift = 3139','shift = 7151');
 replace(`source := make([][]Document, revisions+1)
		for i := range source {
			source[i] = fanoutDocs(budgetDocs, shift+113*pair+37*i)
		}`,`seed:=fanoutDocs(budgetDocs,shift+113*pair)
  batches:=fixtureBatches(seed)`);
 replace('loadedRebuild(t, source, qs','loadedRebuild(t, seed,batches, qs');
 return s;
}
