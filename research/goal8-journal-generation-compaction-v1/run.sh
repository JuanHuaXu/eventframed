#!/bin/sh
set -eu
compact="$(cd "$(dirname "$0")" && pwd -P)"
out="$(cd "${1:?fresh output directory}" && pwd -P)"
repo="${2:-$(git -C "$compact" rev-parse --show-toplevel)}"
replay_ref="${EVENTFRAMED_JOURNAL_REPLAY_REF:-$(git -C "$repo" rev-parse HEAD)}"
export EVENTFRAMED_JOURNAL_REPLAY_REF="$replay_ref"
scratch="$(mktemp -d /tmp/ef-journal-compact.XXXXXX)"
trap 'rm -r "$scratch"' EXIT
base=research/goal8-direct-generation-restore-v1
export compact
EF_COMPACT_GO="$(command -v go)"
export EF_COMPACT_GO
mkdir "$scratch/bin"
cp "$compact/go-driver.sh" "$scratch/bin/go"
chmod u+x "$scratch/bin/go"
export PATH="$scratch/bin:$PATH"
git -C "$repo" archive -o "$scratch/base.tar" "$replay_ref" \
 "$base/run.sh" "$base/overlay.mjs" "$base/direct.go.txt" "$base/direct_test.go.txt" "$base/restore.go.txt" "$base/restore_test.go.txt"
tar -xf "$scratch/base.tar" -C "$scratch"
node "$compact/overlay.mjs" entry "$scratch/$base/run.sh"
sh "$scratch/$base/run.sh" "$out" "$repo"
