import { readFileSync, writeFileSync } from 'node:fs';

const dir = 'internal/store/libravdbstore/';
function edit(file, ...pairs) {
  const path = dir + file;
  let source = readFileSync(path, 'utf8');
  for (const [old, replacement] of pairs) {
    if (source.split(old).length !== 2) throw new Error(`Nonunique anchor in ${file}: ${old}`);
    source = source.replace(old, replacement);
  }
  writeFileSync(path, source);
}

edit('scoped_append_overlap_lab.go',
  ['backups     map[int]*Store', 'backups     map[int]*Store\n\tviewMemo labViewMemo'],
  ['labVerifyMainRows(ctx, seg, []string{id}, map[string]string{id: digest})', 'o.verifyViewRow(ctx, seg, id, digest)'],
);
edit('scoped_append_immutable_lab.go',
  ['func (o *labOverlapOwner) closeImages() {', `func (o *labOverlapOwner) closeImages() {
    if o.viewMemo.hits+o.viewMemo.checks != 0 {
        fmt.Fprintf(os.Stderr, "LAB_VIEW_MEMO hits=%d checks=%d\\n", o.viewMemo.hits, o.viewMemo.checks)
    }
    o.viewMemo.rows = nil`],
);
edit('scoped_append_merge_lab.go',
  ['delete(o.backups, key)', 'delete(o.backups, key)\n\t\tdelete(o.viewMemo.rows, s)'],
);
edit('research_placement_restart_load_test.go',
  ['{"multiway","warm","warm","multiway"}', '{"warm","memo","memo","warm"}'],
  ['{"multiway","warm"}', '{"warm","memo"}'],
  ...['BOUNDED_COMPACT', 'MULTIWAY_CAP'].map(flag => [
    `if arm=="warm"||arm=="multiway"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_${flag}=1")}`,
    `if arm=="warm"||arm=="memo"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_${flag}=1")}`,
  ]),
  ['if arm=="warm"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_PRISTINE_HANDOFF=1")}',
   'if arm=="warm"||arm=="memo"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_PRISTINE_HANDOFF=1")}\n if arm=="memo"{p.cmd.Env=append(p.cmd.Env,"EF_LAB_VIEW_MEMO=1")}'],
  ['||strings.HasPrefix(line,"LAB_RECALL_BUSY ")', '||strings.HasPrefix(line,"LAB_RECALL_BUSY ")||strings.HasPrefix(line,"LAB_VIEW_MEMO ")'],
);
writeFileSync(dir + 'scoped_append_view_memo_lab.go', `package libravdbstore

import (
    "context"
    "os"

    "github.com/JuanHuaXu/eventframed/internal/store"
)

const labMemoMaxRowsPerImage = 16
var labMemoEnabled = os.Getenv("EF_LAB_VIEW_MEMO") == "1"

// Access is serialized by the owner mutex. A memo is valid only for its
// exact open, immutable image and expected row digest. It never survives
// retirement or restart, and does not certify external filesystem changes.
type labViewMemo struct {
    rows map[*Store]map[string]string
    hits, checks int
}

func (o *labOverlapOwner) verifyViewRow(ctx context.Context, s *Store, id, digest string) error {
    if !labMemoEnabled {
        return labVerifyMainRows(ctx, s, []string{id}, map[string]string{id:digest})
    }
    return o.viewMemo.verify(ctx, s, id, digest, labPlacedDigest)
}

func (m *labViewMemo) verify(ctx context.Context, s *Store, id, digest string,
    read func(context.Context, *Store, string) (string, error)) error {
    if err := ctx.Err(); err != nil {
        return err
    }
    if digest == "" {
        return store.ErrStaleSnapshot
    }
    if old := m.rows[s][id]; old != "" {
        if old != digest {
            return store.ErrStaleSnapshot
        }
        m.hits++
        return nil
    }
    m.checks++
    observed, err := read(ctx, s, id)
    if err != nil {
        return err
    }
    if observed != digest {
        return store.ErrStaleSnapshot
    }
    if len(m.rows[s]) < labMemoMaxRowsPerImage {
        if m.rows == nil {
            m.rows = map[*Store]map[string]string{}
        }
        if m.rows[s] == nil {
            m.rows[s] = map[string]string{}
        }
        m.rows[s][id] = digest
    }
    return nil
}
`);
