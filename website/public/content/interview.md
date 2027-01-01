# Interview playbook

## A 45-minute plan
| Minutes | Do | Say out loud |
|---|---|---|
| 0–5 | Scope | users, core actions, what is out |
| 5–10 | Numbers | peak load, storage, latency target |
| 10–15 | API and data | contracts, keys, access patterns |
| 15–25 | Simple design | one request, end to end |
| 25–40 | Deep dive | the riskiest part and its failures |
| 40–45 | Wrap up | trade-offs, what you would do next |

**Then stress it:** what breaks first at 10x load? At 100x?

## Score yourself (0–2 each)
Scope, numbers, design, failures, trade-offs. Below 7, redo the same problem tomorrow. Practise on the [use cases](#/katas).

## 15-minute screening variant
| Minutes | Do | Listen for |
|---|---|---|
| 0–2 | Scope in one line | who uses it and the one core action |
| 2–5 | Numbers | peak load, storage growth, one latency target |
| 5–9 | Sketch | one request end to end, name the stores |
| 9–12 | Failure pass | the two biggest risks and the alerts for each |
| 12–15 | Trade-off close | one alternative and why you said no |

## Follow-up question bank
### Scaling
| Question | What good sounds like |
|---|---|
| Cache hit ratio fell from 95% to 80% at 10x load. First check? | Key churn, TTLs and hot keys, not a bigger cache |
| A fan-out is fine at 100 followers. What breaks at 10 million? | Write amplification, then a hybrid pull design |
| You added servers and latency did not move. Why? | The bottleneck moved to a shared store, lock or pool |
| What number tells you it is time to shard? | Write rate or working set passing a measured limit |

### Data
| Question | What good sounds like |
|---|---|
| A migration cannot stop writes. Walk through it | Expand, backfill in batches, switch reads, contract later |
| Two services report different revenue. Next step? | One owned definition, then reconciliation, not a third dashboard |
| A replay must be repeatable. What changes? | Idempotent consumers and recorded offsets |
| When is eventual consistency the wrong answer? | Money and inventory, or read-your-own-writes flows |

### Reliability
| Question | What good sounds like |
|---|---|
| Three dependencies each fail 1% of calls. End to end? | About 3%, because availability multiplies |
| The queue is 10 hours behind. Options? | Shed, scale consumers, a drop policy, never silence the alarm |
| Nightly backups exist. What can still hurt you? | An untested restore, a 24-hour RPO window, corruption copied forward |
| What stops a circuit breaker flapping? | Half-open probes and per-dependency thresholds |

### Security
| Question | What good sounds like |
|---|---|
| A tenant reads another tenant's invoices. Where was the gap? | Object-level authorisation on every read path |
| Your agent reads documents and sends email. Top risk? | Tool scope, with permission checks outside the model |
| A secret leaked into git history. First three moves? | Revoke, rotate, audit use. History rewrite is cosmetic |

### AI
| Question | What good sounds like |
|---|---|
| Token spend grew 10x with flat traffic. Causes? | Context creep, cache misses, runaway agent loops |
| Retrieved passages leak other tenants' data. Fix? | Permission filtering at retrieval, never in the prompt |
| The demo works, production fails for 5% of inputs. Next? | An eval set with known answers and a fallback path |

## Red flags
- "We will just add servers." The save: name the shared bottleneck that more servers cannot fix.
- "The queue makes it reliable." The save: queues delay work, consumers and dedup make it safe.
- "Everything must be strongly consistent." The save: pick consistency per flow and defend the choice.
- "We have backups." The save: quote restore time and the date of the last restore test.
- "No single point of failure." The save: list your DNS, secret and pipeline dependencies and say which are single.
- "We will go microservices." The save: name the seams, the team count and the first two services.
- "The model will handle it." The save: caps, tool scopes and an eval set.
- "Latency is fine, I tested locally." The save: quote p95 at production load with production-sized data.

## A 30-day practice plan
| Week | Focus | Do | You are ready when |
|---|---|---|---|
| 1 | Words and loop | [Foundations](#/foundations) and [Caching](#/caching), two [Katas](#/katas) | you explain cache-aside and a stampede aloud |
| 2 | Data | [Storage](#/storage), [Partitioning](#/partitioning), [Replication](#/replication), [Consistency](#/consistency) | you design a sharded table with a key and a migration |
| 3 | Failure | [Reliability](#/reliability), [Async](#/async), [Queueing](#/queueing), [Geo](#/geo), plus the [on-call game](#/game) | you write a failure table with alerts for your last design |
| 4 | Full runs | two timed runs from [Interview](#/interview), daily [Quiz](#/quiz), review the [Casebook](#/casebook) | you score 7 or more on all five axes |

## Dojo card
**Remember:** clarify before drawing. **Trade-off:** depth in one area costs breadth, so pick the riskiest.
