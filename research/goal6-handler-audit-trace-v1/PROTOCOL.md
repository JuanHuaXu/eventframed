# Attribute audit delay inside the isolated handler workload

Use the actual EventFramed Capture and Recall HTTP handlers
in-process on blank local LibraVDB stores. Do not run a listener.
Offer 40 captures, 100 recalls and 12 audit jobs in one second.
Cross steady and clustered arrivals with two fresh data seeds.
Use bounded independent worker queues (one capture, four recalls,
one audit) and count every offer, including refusal and HTTP error.
Compare a sham audit worker with the exact historical scan worker
on the same schedule. The sham does not produce evidence.

The historical audit reads one offer-bound committed LSN across
two bounded tenant collections. Direct checks verify identifiers,
capture-prefix scope and absence of newer rows. The native probe
is installed only in a copy of the pinned LibraVDB dependency.
It clocks immediately before the engine read mutex, at acquisition,
and after the same historical scan returns. The refined replay
also clocks the engine read mutex inside commit-LSN resolution,
using the same snapshot implementation with an optional clock.
Report dispatch lag,
worker queue wait, snapshot/setup, actual engine read-lock wait,
scan work, and remaining work separately. Do not describe
all time before the lock as OS scheduler delay, or infer lock
ownership or WAL wait from coincident intervals alone.

Directed controls must show a held worker queue can produce a
measured queue delay without being called a native lock wait;
a held real engine mutex is a separate positive control for
both lock probes. The hold is test instrumentation, not a model
of an observed sync distribution. No held barriers in the loaded
waves. Verify ordered phase boundaries and all offered responses
under ordinary and targeted race execution.

The deadlines remain 100 ms for Capture and Recall and 20 ms for
audit. Report actual completion, late and refusal counts along
with tail measurements. A diagnostic may explain a miss but
cannot qualify a serving change or prove durable audit application.
