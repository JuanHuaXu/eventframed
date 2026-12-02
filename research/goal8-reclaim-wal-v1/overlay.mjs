import { readFileSync, writeFileSync } from 'node:fs';
const library = 'research-native-db/';
const eventframe = 'internal/store/libravdbstore/';
function edit(src, pairs) {
  for (const [before, after] of pairs) {
    if (src.split(before).length !== 2) throw new Error(`Nonunique anchor: ${before}`);
    src = src.replace(before, after);
  }
  return src;
}
function patch(path, pairs) {
  writeFileSync(path, edit(readFileSync(path, 'utf8'), pairs));
}

writeFileSync(library + 'internal/storage/eventframe_commit_probe.go', `package storage

import (
    "context"
    "time"
)

type labCommitKey struct{}

func LabWithCommitTiming(ctx context.Context, sink func(string, time.Duration)) context.Context {
    return context.WithValue(ctx, labCommitKey{}, sink)
}

func LabCommitSpan(ctx context.Context, label string) func() {
    sink, ok := ctx.Value(labCommitKey{}).(func(string, time.Duration))
    if !ok {
        return func() {}
    }
    start := time.Now()
    return func() { sink(label, time.Since(start)) }
}
`);
patch(library + 'libravdb/eventframe_tx_probe.go', [
  ['"time"', '"time"\n\n "github.com/xDarkicex/libravdb/internal/storage"'],
  ['return context.WithValue(ctx, labTxKey{}, sink)', 'return storage.LabWithCommitTiming(context.WithValue(ctx, labTxKey{}, sink), sink)'],
]);

const engine = library + 'internal/storage/singlefile/engine.go';
const source = readFileSync(engine, 'utf8');
const start = source.indexOf('func (e *Engine) commitTx(ctx');
const end = source.indexOf('// CreateCollection creates', start);
if (start < 0 || end < 0) throw new Error('Missing storage transaction scope');
const measured = edit(source.slice(start, end), [
  ['\te.mu.Lock()\n', '\tendLock := storage.LabCommitSpan(ctx, "wal-lock")\n\te.mu.Lock()\n\tendLock()\n'],
  ['\ttxID := e.nextTxID()', '\tendEncode := storage.LabCommitSpan(ctx, "wal-encode")\n\ttxID := e.nextTxID()'],
  ['\twritten, err := e.appendTransactionLocked(frames)', '\tendEncode()\n\tendAppend := storage.LabCommitSpan(ctx, "wal-append")\n\twritten, err := e.appendTransactionLocked(frames)\n\tendAppend()'],
  ['\tif err := e.syncWALLocked(); err != nil {', '\tendSync := storage.LabCommitSpan(ctx, "wal-sync")\n\terr = e.syncWALLocked()\n\tendSync()\n\tif err != nil {'],
  ['\te.recordPendingCommitLocked()', '\tendApply := storage.LabCommitSpan(ctx, "wal-apply")\n\te.recordPendingCommitLocked()'],
  ['\treturn e.maybeCheckpointLocked()', '\tendApply()\n\tendCheckpoint := storage.LabCommitSpan(ctx, "wal-checkpoint")\n\terr = e.maybeCheckpointLocked()\n\tendCheckpoint()\n\treturn err'],
]);
writeFileSync(engine, source.slice(0, start) + measured + source.slice(end));

patch(eventframe + 'research_reclaim_pair.go', [
  ['var native [8]time.Duration', 'var native [8]time.Duration\n var wal [6]time.Duration'],
  ['native[6].Nanoseconds(), native[7].Nanoseconds())', `native[6].Nanoseconds(), native[7].Nanoseconds())
    fmt.Fprintf(os.Stderr, "LAB_RECLAIM_WAL %d %d %d %d %d %d %d\\n", started.UnixNano(),
     wal[0].Nanoseconds(), wal[1].Nanoseconds(), wal[2].Nanoseconds(), wal[3].Nanoseconds(),
     wal[4].Nanoseconds(), wal[5].Nanoseconds())`],
  ['case "publish-and-cleanup": native[7] += d', `case "publish-and-cleanup": native[7] += d
    case "wal-lock": wal[0] += d
    case "wal-encode": wal[1] += d
    case "wal-append": wal[2] += d
    case "wal-sync": wal[3] += d
    case "wal-apply": wal[4] += d
    case "wal-checkpoint": wal[5] += d`],
]);
patch(eventframe + 'research_placement_restart_load_test.go', [
  ['strings.HasPrefix(line,"LAB_RECLAIM_NATIVE ")', 'strings.HasPrefix(line,"LAB_RECLAIM_NATIVE ")||strings.HasPrefix(line,"LAB_RECLAIM_WAL ")'],
]);
