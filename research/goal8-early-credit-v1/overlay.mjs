import { readFileSync, writeFileSync } from 'node:fs';

const dir='internal/store/libravdbstore/';
function edit(file,...pairs) {
  const path=dir+file;
  let src=readFileSync(path,'utf8');
  for (const [before,after] of pairs) {
    if (src.split(before).length!==2) throw new Error(`Nonunique anchor in ${file}: ${before}`);
    src=src.replace(before,after);
  }
  writeFileSync(path,src);
}
edit('scoped_append_overlap_lab.go',
  ['viewMemo labViewMemo', 'viewMemo labViewMemo\n admissionPublishedThrough int\n earlyCreditAdmissions int'],
  [`		var n int
		if err = o.l.side.QueryRowContext(ctx, "SELECT count(*) FROM lab_append_rows WHERE location!='retired'").Scan(&n); err != nil {
			return 0, false, err
		}
		if n >= labOverlapCap {
			return 0, false, errLabOverlapFull
		}`, `		physical, logical, err := o.labAdmissionCounts(ctx)
		if err != nil {
			return 0, false, err
		}
		if physical >= labPhysicalCap() || logical >= labLogicalCap() {
			return 0, false, errLabOverlapFull
		}`],
  ['return 0, false, err\n\t\t}\n\t}\n if trace!=nil{mark(&trace.CapNativeUS)}',
   'return 0, false, err\n\t\t}\n\t\tif labEarlyCredit && physical >= labLogicalCap() { o.earlyCreditAdmissions++ }\n\t}\n if trace!=nil{mark(&trace.CapNativeUS)}'],
  ['min(k, labOverlapCap)+labOverlapCap', 'min(k, labPhysicalCap())+labPhysicalCap()'],
);
for (const [file,checks] of [
  ['scoped_append_layout_rank_lab.go', ['labOverlapCap+1','> labOverlapCap']],
  ['scoped_append_native_rank_lab.go', ['labOverlapCap+1','> labOverlapCap']],
]) edit(file,...checks.map(v=>[v,v.replace('labOverlapCap','labPhysicalCap()')]));
edit('research_segmented_daemon.go',
  ['if _,err=publish(ctx);err!=nil{return false,rev,stage,err}\n   mark("fuse-retire")',
   'if err=o.labPublishPlacement(ctx,publish,rev);err!=nil{return false,rev,stage,err}\n   mark("fuse-retire")'],
  ['if _,err=publish(ctx);err!=nil{return false,rev,stage,err}\n  }\n  mark("reclaim")',
   'if err=o.labPublishPlacement(ctx,publish,rev+len(batch)-1);err!=nil{return false,rev,stage,err}\n  }\n  mark("reclaim")'],
);
edit('scoped_append_immutable_lab.go',
  ['func (o *labOverlapOwner) closeImages() {', `func (o *labOverlapOwner) closeImages() {
    if labEarlyCredit {
        fmt.Fprintf(os.Stderr, "LAB_EARLY_CREDIT %d\\n", o.earlyCreditAdmissions)
    }`],
);
writeFileSync(dir+'scoped_append_credit_lab.go', `package libravdbstore

import (
    "context"
    "os"

    "github.com/JuanHuaXu/eventframed/internal/model"
)

var labEarlyCredit = os.Getenv("EF_LAB_EARLY_CREDIT") == "1"
var labWidePhysical = labEarlyCredit || os.Getenv("EF_LAB_WIDE_PHYSICAL") == "1"

func labPhysicalCap() int {
    if labWidePhysical { return 8 }
    return labOverlapCap
}

func labLogicalCap() int {
    if labEarlyCredit { return labOverlapCap }
    return labPhysicalCap()
}

// Caller owns o.mu. An intent without a revision consumes both caps.
// A shadow copy stops consuming logical credit only after its verified
// sealed view has been published; it still consumes physical capacity.
func (o *labOverlapOwner) labAdmissionCounts(ctx context.Context) (p, l int, err error) {
    if !labEarlyCredit {
        err = o.l.side.QueryRowContext(ctx, "SELECT count(*) FROM lab_append_rows WHERE location!='retired'").Scan(&p)
        return p, p, err
    }
    err = o.l.side.QueryRowContext(ctx, "SELECT count(*), count(CASE WHEN location!='main' OR revision IS NULL OR revision>? THEN 1 END) FROM lab_append_rows WHERE location!='retired'", o.admissionPublishedThrough).Scan(&p,&l)
    return
}

// Only the placement worker advances credit, after a successful published
// view of its contiguous batch. On restart the watermark begins at zero;
// the existing startup repair remains the source of truth.
func (o *labOverlapOwner) labPublishPlacement(ctx context.Context,
    publish func(context.Context)(model.Snapshot,error), through int) error {
    if _,err:=publish(ctx);err!=nil { return err }
    if !labEarlyCredit { return nil }
    o.mu.Lock()
    o.admissionPublishedThrough=max(o.admissionPublishedThrough,through)
    o.mu.Unlock()
    if o.capacityWait!=nil { o.capacityWait.reclaimed() }
    return nil
}
`);
edit('research_placement_restart_load_test.go',
  ['arms := []string{"two","four-pair","four-batch","four-batch","four-pair","two"}',
   'arms := []string{"four","eight","early","early","eight","four"}'],
  ['arms = []string{"two","four-pair","four-batch","four-batch","four-pair","two"}',
   'arms = []string{"four","eight","early","early","eight","four"}'],
  ['if arm!="two"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_APPEND_FOUR=1")}\n    if arm=="four-batch"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_BATCH_FOUR=1")}',
   `p.cmd.Env=append(p.cmd.Env,"EF_LAB_APPEND_FOUR=1","EF_LAB_BATCH_FOUR=1")
    if arm=="eight"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_WIDE_PHYSICAL=1")}
    if arm=="early"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_EARLY_CREDIT=1")}`],
  ['||strings.HasPrefix(line,"LAB_VIEW_MEMO ")','||strings.HasPrefix(line,"LAB_VIEW_MEMO ")||(child==owner&&strings.HasPrefix(line,"LAB_EARLY_CREDIT "))'],
);
