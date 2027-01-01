# Stream processing

> A stream job is a database that never stops: windows, state and recovery all live in it.

## Event time vs processing time
Event time is when the thing happened; processing time is when your job saw it. A phone offline for an hour delivers an hour of events at once. Totals keyed on processing time go wrong whenever clients buffer, clocks skew or queues back up, so group by event time and expect corrections.

```mermaid
flowchart LR
  E[Events] --> P[Parse and stamp event time] --> W[Window operators] --> S[(State store)]
  W --> Sink[(Idempotent sink)]
  CKPT[Checkpoint every 30 s] -.-> W
  CKPT -.-> S
```

## Watermarks and late data
A watermark is the job's estimate of event time seen so far, usually the maximum event time minus an allowed lateness. A window closes when the watermark passes its end. Events arriving after that are late: route them to a side output and correct the aggregate, or accept and drop them.

<div class="deep">

### Deep dive: choosing allowed lateness
Measure the real distribution of event-time delay for a week. If 99% of events arrive within 5 minutes of their event time, allowed lateness of 10 minutes buys margin at the cost of holding every window open 10 minutes longer. Set it from data, not fear: each extra minute of lateness is a minute of extra state and a minute of delayed results.
</div>

## Window types
| Window | Definition | Fits |
|---|---|---|
| Tumbling | Fixed spans, no overlap | Hourly counters |
| Sliding | Fixed length, moves by step | 5-minute rate over a 1-hour lookback |
| Session | Gap-based, closes after silence | User activity bursts |
A sliding window of 5 minutes stepped every minute counts each event in five windows, so budget state and output accordingly.

## Exactly-once
Two workable designs:
- **Idempotent sink:** write results keyed by something deterministic, such as the window end, so replay overwrites instead of duplicating. Simple, and most teams should stop here.
- **Transactions:** the job stages output and commits it atomically with the checkpoint, so a replay resumes exactly at the last checkpoint. Stronger, with higher latency and more moving parts.
Exactly-once processing plus an idempotent sink is the standard combination, and it still depends on the source being replayable. The general pattern is the same as [idempotency](#/idempotency) anywhere else.

## State and checkpointing
Operators keep counts, join buffers and session data in a state store, usually RocksDB backed by the log. Checkpoints snapshot state every 30 seconds or so. On failure the job restores the last checkpoint and replays the log from there, so it reprocesses at most one checkpoint interval of events. Put a TTL on state: a join keyed by user ID otherwise remembers every user forever and grows until recovery takes longer than the outage.

## Joins and enrichment
A stream-table join enriches events with slowly changing reference data such as currency rates; the table side is a compacted topic keyed by currency. A stream-stream join needs time bounds, for example matching a click to an impression 1 to 30 minutes earlier. The bound is what bounds the state.

## Replay and reprocessing
Because the log retains events, logic mistakes are recoverable. Reset the job to offsets from before the incident, deploy corrected code, and recompute state and sinks from the log. Replaying 1 billion events at 100,000 per second takes about 2.8 hours; run reprocessing against the same sink keys so it overwrites rather than doubles. This is what makes derived views rebuildable, as in [dataarch](#/dataarch).

## Sizing, and when batch still wins
| Question | Rule of thumb |
|---|---|
| Cores needed | Events per second / 10,000 to 50,000 per core |
| Partitions | At least the parallelism you might scale to |
| Latency floor | The checkpoint interval for transactional sinks |
| State size | Key count x per-key bytes |
Say it plainly: many metrics need 5-minute freshness, and a 5-minute batch job is cheaper, simpler and easier to debug than a stream job. Choose streaming when minutes matter or state must be continuous, such as fraud checks. See [pipelines](#/pipelines) for where the index and warehouse fit.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Per-minute dashboard | Tumbling windows to an idempotent sink | Late corrections needed |
| Card fraud checks | Streaming with state and a tight latency budget | Cost and on-call load |
| Click and impression attribution | Bounded stream-stream join | State grows with the bound |
| Fixing a bug in logic | Replay from the log with corrected code | Hours of recompute |

## Dojo card
- **Mental model:** The log is the truth, state is derived.
- **Estimation rule:** Reprocess time = events / processing rate.
- **Trade-off:** Freshness vs running a second system.
- **Illustrative failure and fix:** Unbounded join state made recovery take hours. Add TTLs and compact keys.
