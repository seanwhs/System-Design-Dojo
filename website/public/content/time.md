# Time, clocks and ordering

> A timestamp is a claim about order, not a fact about time. Building order on wall clocks is how data gets silently lost.

## Why wall clocks lie
A commodity crystal drifts 20 to 50 parts per million, about 2 to 4 seconds per day unsynced. NTP pulls that back to roughly 1 ms on a LAN and 10 to 100 ms across the WAN, which sounds safe until two things happen:

- **NTP steps.** A large correction is applied instantly, not slewed. A node 2 seconds fast can jump backwards mid-day, and an interval of timestamps can repeat.
- **Pauses.** A virtual machine freezes its clock through a stop-the-world pause, then leaps forward and gets corrected backwards, see [resilience](#/resilience).

Neither is exotic. Every mechanism below exists because comparing two timestamps fails on that substrate.

## Lamport and vector clocks
A Lamport clock is a counter: bump it on every local event, and on receiving a message take max of local and sender plus 1. If a happened before b, a's clock is smaller. The converse is false and equal counters say nothing, so a Lamport clock cannot tell you whether two events were concurrent.

A vector clock keeps one counter per replica and merges the whole vector on every message. Compare two vectors and you get a verdict: a before b, b before a, or concurrent. That third verdict is what conflict detection needs. The cost is an entry per writer, pruned with dotted versions once replicas churn.

<div class="deep">

### Deep dive: hybrid logical clocks
HLC pairs a physical millisecond value with a logical counter. On every event, take max of local physical time and the largest physical value seen; if it did not move, bump the counter. You keep Lamport-style causality and monotonicity even when NTP steps backwards, and the value stays within milliseconds of real time, so humans and range scans can still use it. CockroachDB and YugabyteDB order writes this way rather than trusting the wall clock or paying consensus per read, see [consistency](#/consistency).

A cheap sanity test in any codebase: reject any timestamp that moves backwards relative to the last one you issued. It catches stepped clocks before they reorder your data.
</div>

## Bounded uncertainty
Rather than pretend the clock is exact, read it as an interval: the truth lies between earliest and latest. TrueTime-style designs feed that interval from GPS receivers and atomic clocks; the published Spanner design keeps uncertainty bounded at about 7 ms. A writer that must order events against the outside world picks a timestamp above every interval it has seen, then waits until that timestamp is certainly in the past. That commit wait, a few milliseconds per write, buys externally consistent order with no per-transaction coordination, see [distributed](#/distributed).

```mermaid
flowchart LR
  G[GPS and atomic clocks] --> M[time masters]
  M -->|interval to every node| A[database node a]
  M -->|interval to every node| B[database node b]
  A --> W[write timestamp above all seen intervals]
  W --> CW[commit wait out uncertainty]
  CW --> OK[externally consistent order]
```

## Leases and fencing tokens
A lease is a time-bounded promise that one node may act as leader. It is safe only if the lease outlasts worst-case clock drift plus the longest GC pause; otherwise an expired holder keeps serving. Run a 10 second lease renewed at half its term, and check the pause ceiling fits. Fencing closes the remaining hole: each lease grants a monotonically increasing token, and storage rejects any write carrying a lower token than it has seen. Lease plus fencing is the minimum. A bare lease is a lock that opens itself, see [consensus](#/consensus).

## Event time in streams
Streams carry two clocks: event time, when it happened, and processing time, when the consumer saw it. A phone offline for four hours replays its backlog, so sorting by processing time scrambles history. Key events by entity id so per-key order holds, advance progress with watermarks — a watermark declares that no earlier event is still expected — and buffer stragglers for a bounded grace period, see [streaming](#/streaming) and [partitioning](#/partitioning).

Lateness is a policy, not a bug: declare how late an event may arrive, process it anyway, and close aggregates with explicit corrections when something lands after the watermark.

## Last-write-wins loses data
LWW keeps the write with the highest timestamp and discards the other with no error and no trace. Concurrent writes are routine: two replicas accept writes during a network blip, or one client runs 5 seconds fast and wins every race it enters. The loser is not merged or reported; it is gone. Escalating fixes:

- Keep both versions and surface a conflict to the user.
- Order by HLC with causal context, so a fast clock cannot steal order.
- Use a type whose merge preserves both intents, see [crdts](#/crdts).

## Numbers to remember
| Quantity | Value | Note |
|---|---|---|
| Crystal drift | 20–50 ppm | 2–4 s per day unsynced |
| NTP accuracy | 1 ms LAN, 10–100 ms WAN | Your real skew budget |
| TrueTime uncertainty | about 7 ms worst case | Paid as commit wait per write |
| Lease duration | 10 s typical | Must cover drift plus pauses |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Scheduler leader election | Lease with fencing token | Renewal traffic |
| Offline-first mobile app | Vector or hybrid clocks per device | Vector size per writer |
| Distributed tracing spans | HLC-like timestamps | Near-order, not proof |
| Midnight billing cutoff | Interval arithmetic, not the wall clock | Waiting out uncertainty |


## Dojo card
- **Mental model:** Clocks estimate; counters and intervals order.
- **Estimation rule:** Budget 100 ms of skew across WAN nodes and set leases above drift plus the longest pause.
- **Trade-off:** Commit wait milliseconds vs trusting a clock you cannot verify.
- **Illustrative failure and fix:** NTP stepped a node back 2 s and LWW erased a minute of writes. Order by HLC and reject timestamps that move backwards.
