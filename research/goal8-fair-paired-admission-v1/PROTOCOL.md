# Cancellable fair acquisition for paired backups

Run the previous six-second handler/audit waves with the same two
seeds, six offers, and three overlapping generation rotations.
Five arms: no backup, single-sidecar timer, generation blocking
proof, and generation fair proof with 25 ms or 50 ms admission
deadlines from scheduled offer. All generation arms use the same
FIFO weighted corpus gate; the blocking generation arm is the
same-primitive control, not literally the previous RWMutex binary.
Single-sidecar arms still use the original RWMutex behavior.
Compare all offers and the original completion/serving gates.

The fair arm queues for the corpus writer slot and uses a nonblocking
journal probe. Release the corpus slot on an inner miss and retry
after 500 us. Cancellation removes the queue entry. Hold both
fences only for capture, preserve proof staging and exact restores,
and count all refusals. Report time in the outer queue separately
from successful hold and discarded probes. Verify writer priority,
cancellation behind a live reader, no late ownership, and previous
pairing, receipt, and corruption controls under ordinary and race
builds. One clustered race subset is a correctness stress check.

Cancellable fairness changes the lock primitive on this isolated
generation path. No deployment or claims about other Store modes.
