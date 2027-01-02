# Schedulers and batch

> Cron works until the host dies, the job runs twice, or it silently stops producing — schedulers exist to fix all three.

## Why cron breaks at scale
Cron on one host has no failover, no retry and no visibility: the host reboots mid-run and the job is simply gone; the run fails and nothing tells you; nobody can see run history without logging into the box. It also cannot parallelise a job past one machine. None of this matters for a nightly vacuum job on a single box. It matters the moment jobs carry data quality or revenue.

The classics: two hosts run the same crontab during a migration and the nightly aggregation fires twice into an append-only table. Or the host that owned the job was decommissioned and a month passes before anyone notices the report stopped. Both are invisible until something downstream reads the data.

## Distributed cron and leader election
Run the scheduler itself as a replicated service and elect one leader via a lease in a shared store — followers stand by and take over within the lease period if the leader dies, see [consensus](#/consensus). Exactly-one-firing is the property that matters, because the alternative is a job running twice. If the lease store is unavailable, the safe failure is that nothing fires, not that everything fires twice.

```mermaid
flowchart LR
  S1[Scheduler one] -->|acquire lease| LS[(Lease store)]
  S2[Scheduler two] -->|acquire lease| LS
  LS -->|leadership| S1
  S1 -->|enqueue due jobs| Q[Job queue]
  Q --> E[Idempotent executors]
```

<div class="deep">

### Deep dive: the lease is the whole system
The lease period trades failover speed against duplicate risk: a 30 second lease takes over quickly, but a leader that merely pauses — a GC stop, a network blip — can be declared dead and the schedule fires twice. Fencing fixes the zombie: the leader stamps its lease token into every job it enqueues, and executors refuse jobs carrying an older token than the highest they have seen. Dedupe keys give a second layer: job name plus scheduled time makes a re-fired schedule idempotent, the same contract as [idempotency](#/idempotency). Choose the failure modes deliberately — nothing fires for five minutes beats everything fires twice, and both beat silently firing on two hosts.
</div>

## Idempotent jobs and workflow engines
Every job runs at least twice eventually, so the contract is at-least-once with idempotent effects: key work by job name plus its scheduled time, make writes upserts, and never send a notification that a duplicate run would repeat. Multi-step jobs with state — resume where you stopped, retry one step, show progress — belong in a workflow engine, not a crontab, see [workflows](#/workflows).

The test is simple: run the job twice against the same inputs and check the outputs match a single run. If they do not, the job needs a dedupe key, an upsert, or a natural key that makes the second run a no-op. An executor that skips a job whose dedupe key is already done turns at-least-once into effectively-once.

## Backfills, fairness and spot workers
A backfill runs a job over history: chunk it, checkpoint progress so a crash resumes where it stopped, order oldest first, and rate-limit it, because it competes with live traffic for the same database, see [ratelimit](#/ratelimit). Fairness needs structure: resource pools per team or workload class with weights, a high-priority lane that can pre-empt batch, and quotas so one team's runaway backfill cannot starve the fleet.

Batch and backfill belong on spot or preemptible workers at a fraction of on-demand cost, evicted with minutes of warning. Checkpoint state to durable storage and resume on a fresh worker; treat eviction as normal, not exceptional; keep stateful primaries off spot, see [platform](#/platform). A job that cannot checkpoint cannot use spot safely.

Announce backfills like releases: they are fleet-visible events that move real load. Publish the schedule, cap the rate against current p99, and give the job a kill switch — a backfill without one will outlive its welcome.

## Delayed jobs, priority and freshness
Queues with delayed delivery run jobs at a future time — retries with backoff, reminders, captures queued after a provider outage — and priority lanes decide what runs first when capacity is short, see [queueing](#/queueing). Monitor freshness, not just failures: alert on last-success age per job, because a job that silently stops producing is the classic slow outage — the dashboard goes stale on Tuesday and nobody notices until Friday. Age of newest data is the metric, see [observability](#/observability).

## The co-scheduling deadlock
Gang scheduling starts a job only when every member gets a slot at once, and two gangs each holding half their slots, each waiting for the other to release, deadlock the pool. Fix it structurally: per-pool quotas that cannot both be exhausted, preemption of lower-priority holds, or fall back to scheduling members one at a time with idempotent coordination instead of all-or-nothing slot reservations.

Watch for the softer version too: a job that holds connections, locks or slots while waiting on a dependency it could have asked for first. Order acquisition, or bound every wait with a timeout that releases the held resources.

## Numbers to remember
| Number | Meaning |
|---|---|
| 15 to 60 seconds | Typical lease period; failover vs duplicate risk |
| 2x interval | Alert when last-success age exceeds it |
| 1k to 10k rows | Backfill chunk size, illustrative |
| About 2 minutes | Spot eviction notice to survive |
| 60 to 90% | Spot discount over on-demand, illustrative |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Nightly aggregation | Distributed cron, idempotent job | Lease store dependency |
| Historical recompute | Chunked rate-limited backfill | Days of runtime |
| Deadline reports | Delayed queue with priority | Priority inversion risk |
| Model retraining | Checkpointed spot workers | Eviction handling |
| Per-tenant jobs | Fair-share pools with quotas | Starvation of small tenants |
| Cleanup and TTL jobs | Delayed queue with dedupe keys | Tombstone growth |


## Dojo card
- **Mental model:** Exactly-one-fire is the scheduler's lease; safe-to-run-twice is the job's contract.
- **Estimation rule:** Alert when last-success age exceeds twice the schedule interval.
- **Trade-off:** Fast failover via short leases vs duplicate-run risk.
- **Illustrative failure and fix:** Leader paused during GC and the nightly job fired twice. Fencing tokens and dedupe keys.
