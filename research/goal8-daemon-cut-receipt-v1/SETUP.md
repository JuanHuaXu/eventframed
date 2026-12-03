# Directed test setup corrections

The first generated overlay expected the ordinary Put lock and defer to be
adjacent; inherited timing code places a stamp between them. Attach the cut
guard immediately after the original deferred unlock. This preserves the
intended lock order and leaves the grouped write path separately guarded.

The initial directed test tried to use `TryRLock`, which the lab corpus gate
does not expose. Use its existing `TryLock` to observe that the backfill has
reached the writer gate before releasing the cut read fence.

Both failures preceded measured waves. The ordinary benchmark uses the
same custody mechanism as the passing race control; its additional counter
distinguishes successful durable receipts from attempted guard acquisitions.
