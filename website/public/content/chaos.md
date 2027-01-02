# Chaos engineering

> Chaos engineering injects failure on purpose, in a controlled blast radius, to verify resilience before the next real outage does.

## The discipline
Outages find the resilience you never built. Chaos engineering reverses the order: state how the system should survive a fault, inject that fault in a small controlled scope, and watch what happens. It is an experiment with a hypothesis, not vandalism: [resilience](#/resilience) designs the behaviors, chaos verifies them under production-like conditions, and [reliability](#/reliability) owns the steady state the experiments defend.

## Steady state and the experiment loop
A steady-state hypothesis names the metrics that mean healthy and the ranges they must stay in: order success rate above 99.9%, p99 latency under 300 ms, queue backlog under 10,000 messages. Without it an experiment proves nothing, because nobody agreed on what healthy looked like before the fault went in.

```mermaid
flowchart LR
  H[Hypothesis: system survives fault X] --> B[Shrink blast radius]
  B --> I[Inject fault]
  I --> W{Steady state holds}
  W -->|yes| V[Resilience verified]
  W -->|no| A[Abort and roll back]
  A --> F[Fix what was found]
```

Agree abort conditions before injecting: if success rate drops below 99% for 60 seconds, the tooling kills the injection by itself. Waiting for a human to notice is how experiments become incidents.

## Fault classes
| Fault | Tests | Classic finding |
|---|---|---|
| Latency injection | Timeouts, backpressure, backlogs | Missing timeouts, retry storms |
| Error injection | Fallbacks and error paths | Panic propagation |
| Resource exhaustion | Connection pools, disk, quotas | Pool leaks, autoscaling thresholds |
| Network partitions | Consensus, replication, sharding | Split-brain, stalled writes |
| Clock skew | Leases, tokens, ordering | Premature expiry |

Latency injection reveals more than error injection, because fast failures hide behind timeouts that never fire: a database that suddenly answers in 3 seconds exposes every missing timeout in the fleet within minutes.

<div class="deep">

### Deep dive: choosing the blast radius
Grow the radius as experiments pass, and control it with four knobs: which instances, which traffic fraction, which zone, and how long. Start with one pod out of twenty, or 1% of traffic, or one of three zones, for 15 minutes, during working hours with the team watching. Keep an exclusion list for anything too critical to touch early, such as the primary payment path, and make every injection reversible by a single kill switch, not by a redeploy. The escalation ladder is the whole safety model: one pod, then 1% of traffic, then one zone, then the dependency you actually fear — and an experiment that cannot name its abort conditions does not run.
</div>

## Environments and graduation
Start in staging, where mistakes are cheap, but do not stop there: staging never has production's traffic shape, data volume or hidden dependencies, so it certifies the happy path only. Graduate to production with guardrails in place — abort conditions, kill switch, informed on-call, business-hours window. The first production experiments target infrastructure you can already recover from, and production is the only place the fleet's real retry storms and timeout gaps can be seen.

## Game days and continuous verification
A game day is a scheduled, scenario-driven exercise: a named incident, a team that responds, an observer who records where the runbooks failed. Once per quarter beats never. Between game days, run small experiments continuously and automatically — chaos checks as part of [delivery](#/delivery) pipelines — so regressions are found by the next scheduled injection instead of the next Tuesday morning. Every finding gets an owner and a ticket, or the same finding returns.

## The culture problem
The hardest part is not tooling but blame: an experiment that breaks something looks identical to an engineer breaking something. Blameless drills are the point — the finding is systemic, the fix is engineering, and nobody is written up for what an experiment exposed. Announce experiments, share schedules, and treat found failures as saved incidents, because a culture that hides them will quietly disable the tool.

## Numbers to remember
| Number | Meaning |
|---|---|
| 1 pod of 20 | First instance-level blast radius |
| 1% of traffic | First traffic fraction |
| 99% for 60 seconds | Typical abort condition |
| 15 minutes | First experiment duration, business hours |
| Quarterly | Game day cadence |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Verify autoscaling works | CPU saturation on one group | Test noise in staging |
| Prove failover is real | Kill the primary on schedule | Brief real user impact |
| Validate backups | Restore drills with data checks | Engineering time |
| Onboard new on-call | Game day with a known scenario | Senior time to run it |


## Dojo card
- **Mental model:** An experiment with a hypothesis and an abort switch, not random breakage.
- **Estimation rule:** Start at 1% of traffic or one pod of twenty; grow only after passes.
- **Trade-off:** Controlled discovery today vs uncontrolled discovery at 3am.
- **Illustrative failure and fix:** Injected latency, no timeouts, retry storm took the fleet down. Kill switch first, timeouts added as the finding.
