#!/bin/sh
set -eu
if [ "$1" != test ]; then
 exec "$EF_COMPACT_GO" "$@"
fi
case " $* " in
 *" ./internal/journalgen "*)
  race=
  case " $* " in *" -race "*) race=-race;; esac
  exec "$EF_COMPACT_GO" test ${race:+$race} -mod=readonly -p=1 -count=1 -v -timeout=5m -run '^Test(ResearchCompact|ResearchLocalCompactedPair)' ./internal/journalgen ./internal/store/libravdbstore
  ;;
 *) exit 0;;
esac
