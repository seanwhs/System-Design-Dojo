# Event sourcing and CQRS

> The log is the truth; every view of it is a cache you can rebuild.

## Commands and events
A command is a request: PlaceOrder may fail and may be rejected. An event is a fact: OrderPlaced happened, is written past tense, and cannot be edited. The event store is the source of truth — an append-only log where each aggregate owns a stream, and current state is the fold over that stream. Commands load an aggregate, check its invariants, and append new events in one transaction; nothing else writes.

Keep the fold deterministic: no clock reads, no random draws, no external calls inside the aggregate. A nondeterministic fold breaks replay, snapshots and tests in one stroke — the same discipline durable workflows demand, see [workflows](#/workflows).

## Projections
A projection consumes the log and maintains a read model: orders in Postgres for the ops screen, a search index for lookup, a daily revenue table for finance. Each projector stores its position in the log, so a restart resumes instead of reprocessing, and updates the read model idempotently because delivery repeats, see [async](#/async) for the consumption pattern and [streaming](#/streaming) for the log mechanics.

Rebuilding is the point: drop the read model, replay the log, get a correct projection while the write path never stopped. If you cannot rebuild a projection with confidence, you do not have event sourcing; you have a log you are afraid of.

<div class="deep">

### Deep dive: event versioning and upcasting
Events are forever, so schema evolution is a permanent discipline. Never rewrite history: add a version to each event and upcast at read time — an OrderCreated v1 without currency becomes v2 with a default as it enters a projector. Two policies exist. Lazy upcasting keeps the store untouched and puts the upcaster in every consumer; an eager rewrite produces a new log once, a big-bang migration with a dual-run period. Lazy is the default. The change that actually hurts is semantic, such as quantity flipping from units to dozens: upcast the payload, rename the event, and version the meaning, because meaning outlives format.
</div>

## The read and write models
```mermaid
flowchart LR
  Cmd[command] --> Agg[aggregate validates]
  Agg --> ES[event store append only]
  ES -->|events| Pr[projector]
  Pr --> RM[read model]
  Q[query] --> RM
  ES -->|replay on rebuild| Pr
```

| | Write model | Read model |
|---|---|---|
| Shape | Aggregates and invariants | Denormalised views |
| Store | Event log | Postgres, Elasticsearch, cache |
| Consistency | Strong, per aggregate | Eventually consistent |
| Owner | Domain logic | Each query need |

The gap is real: a command commits, and the read model lags 50 to 500 ms. Route read-your-own-writes to the write model or to that user's projection, see [consistency](#/consistency).

## Benefits and real costs
Benefits: a complete audit trail for free, time travel — state at any past point — and debuggability, because a support ticket replays against staging deterministically. Costs are equally concrete: reads lag, every consumer learns event versioning, and storage grows forever — 1 KB per event at 10,000 events per second is about 6 TB for 7 days, so retention and compaction need an explicit decision, see [queueing](#/queueing).

GDPR deletion meets append-only storage head-on. The workable pattern is crypto-shredding: encrypt each user's personal fields with a per-user key, and honour deletion by destroying the key. The events remain, as ciphertext without a key, and the projections drop the row, see [privacy](#/privacy).

## When not to use it
An admin CRUD panel, a single write path per entity, or a team without the appetite to version events: use plain tables plus an outbox for integration events. Event sourcing pays off when audit history, answering new questions from old events, or gnarly invariants are the product — not as a default architecture, see [dataarch](#/dataarch) for where CQRS sits.

If unsure, start hybrid: keep tables for current state, write events for the decisions that matter, and promote the log to source of truth only when a real need appears. Half-adopted CQRS is easy to keep; fully adopted CQRS is a way of life.

## Numbers to remember
| Quantity | Value | Note |
|---|---|---|
| Snapshot interval | every 100–500 events | Illustrative convention |
| Replay throughput | 20–50k events per second per projector | Illustrative; size from your own replay |
| Read model lag | 50–500 ms typical | Design the UI for it |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Fraud investigations | Full event history with replay | Storage |
| Payments ledger | Immutable events, double entry | Schema discipline |
| Undo in an editor | Events as invertible history | Versioning |
| Tenant-level analytics | Per-tenant projections | Rebuild cost per tenant |


## Dojo card
- **Mental model:** The log is the truth; every view is a cache you can rebuild.
- **Estimation rule:** At 20–50k events per second per projector, a 1-billion-event rebuild is 6 to 14 hours — keep projections hot.
- **Trade-off:** Immutable history and rebuildable views vs eventual reads and permanent schema discipline.
- **Illustrative failure and fix:** A GDPR erase demanded a rewrite of the immutable log. Encrypt personal fields per user and delete the key instead.
