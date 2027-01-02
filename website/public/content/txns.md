# Transactions and isolation

> Transactions buy the right to reason about concurrent writes as if they were serial. Every level below serial is a dial between that guarantee and throughput.

## ACID in practice
Atomicity is an undo log: the engine records how to reverse each change and rolls back on failure. Durability is a write-ahead log flushed before the commit is acknowledged — about 1 ms per fsync on NVMe, which is why grouped commit matters. Isolation is the concurrency control below. Consistency is mostly your job: the database enforces constraints, the domain rules live in your code, see [storage](#/storage).

## Isolation levels and their anomalies
| Level | Dirty read | Non-repeatable read | Phantom | Lost update | Write skew |
|---|---|---|---|---|---|
| Read committed | yes | yes | yes | yes | yes |
| Repeatable read | no | no | yes | yes | yes |
| Snapshot isolation | no | no | no | no | yes |
| Serializable | no | no | no | no | no |

Read committed is the default in Postgres, SQL Server and Oracle, and weaker than most teams assume: every statement sees a fresh snapshot, so two reads in one transaction can disagree. Implementations then drift from the standard: Postgres repeatable read is snapshot isolation with a different name, InnoDB pins the snapshot and gap-locks ranges to close most phantoms, and snapshot isolation aborts the second writer on the same row — which kills lost updates but not write skew.

<div class="deep">

### Deep dive: write skew
Two doctors are on call. Each checks that at least one other doctor is on call, then removes themselves. Both checks read the same snapshot, both commits touch different rows, so snapshot isolation sees no write-write conflict — and nobody is left on call. The missing property is a read-write cycle the engine never tracked. Serializable snapshot isolation tracks those dependencies and aborts one transaction; without it, force the conflict with an explicit on-call row, an advisory lock, or a materialised constraint the engine can check. The same shape appears as overlapping on-call rotations, double-booked rooms and two teams each spending from one budget line.
</div>

## MVCC vs 2PL
| | MVCC | 2PL |
|---|---|---|
| Readers block writers | No | Yes |
| Old versions | Kept, vacuumed later | None |
| Deadlocks | Rare | Routine, needs detection |
| Serializability | Only with extra checks | Yes under strict 2PL |

MVCC keeps row versions and gives every reader a consistent snapshot without locks, which is why read-heavy workloads fly and why a long transaction makes vacuum fall behind.

## Optimistic vs pessimistic concurrency
| | Optimistic | Pessimistic |
|---|---|---|
| Low contention | Cheap, no locks taken | Lock overhead |
| High contention | Abort storm, wasted work | Writers queue and wait |
| Across services | Yes, with versions | No shared lock manager |

Pick optimistic until aborts cost more CPU than waits would — illustratively, somewhere near a 20 percent abort rate on the hot path — then go pessimistic or queue the writers, see [queueing](#/queueing) for the wait arithmetic.

## Distributed transactions and 2PC
A coordinator asks every participant to prepare, then to commit. Two round trips minimum, locks held across both. The failure mode lives between the phases: if the coordinator dies after participants voted yes, each holds its locks and waits for a verdict it cannot guess. The verdict comes only from the coordinator's log, so the lock window is exactly as long as the outage. Consensus-backed databases dodge this by electing a coordinator whose state is never ambiguous, see [consensus](#/consensus).

```mermaid
sequenceDiagram
  C->>A: prepare
  C->>B: prepare
  A-->>C: yes
  B-->>C: yes
  Note over C: coordinator crashes here
  A->>A: in doubt, locks held
  B->>B: in doubt, locks held
  C->>A: commit after recovery
  C->>B: commit after recovery
```

## Cross-service transactions: don't
A transaction cannot span a Postgres cluster and a third-party charge; there is no rollback for an API call you do not own. Split the flow into local transactions plus an outbox, and compensate what already ran: charge, reserve, refund on failure. That is a saga, and it trades cross-service atomicity for availability, see [workflows](#/workflows) for the pattern, [async](#/async) for the outbox, and [idempotency](#/idempotency) so a retried compensation does not double a refund.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Hot row, 200 writers per second | Pessimistic lock or queue the writes | Latency under contention |
| Reports on live data | Replica or MVCC snapshot | Staleness or vacuum pressure |
| Booking the last seat | Serializable or an explicit lock | Throughput on the hot path |
| Order flow across services | Saga with compensation | No cross-service atomicity |


## Dojo card
- **Mental model:** Isolation is a dial between correctness and concurrency; know where yours is set.
- **Estimation rule:** 2PC costs two round trips and holds locks across both; keep transactions under 100 ms or pay in lock waits.
- **Trade-off:** Serializable guarantees vs abort rates under contention.
- **Illustrative failure and fix:** A coordinator died between prepare and commit and 400 orders sat locked for 90 seconds. Add prepare timeouts, or drop cross-service 2PC for sagas.
