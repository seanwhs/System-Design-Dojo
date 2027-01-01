# Messaging and events

## Queues explained
**What:** a waiting line between a producer and a worker.
**Why:** users need not wait for slow work, and bursts are smoothed.
**When:** email, video processing and reports. Avoid it when the caller needs the answer immediately.
**How:** the worker takes a message, does the work, then acknowledges it. If it crashes before acknowledging, the message returns.

That last rule means a message can run twice. **Idempotency** makes the repeat harmless: record the message ID in the same transaction as the effect.

<div class="deep">

### Deep dive: external effects
A database transaction cannot include sending an email. Pass an idempotency key to the provider if it supports one. Otherwise accept and document a small chance of a duplicate.
</div>

A queue hands each job to one worker. A log such as Kafka retains events so several consumer groups can replay them.

## Transactional outbox
```mermaid
flowchart LR
  S[Order service] -->|one transaction| DB[(Orders + outbox)]
  DB --> Relay --> Bus[[Event log]]
  Bus --> Email
  Bus --> Inventory
  Bus -.->|after retries fail| DLQ[Dead letter queue]
```
Delivery is usually at least once, so consumers must be idempotent. Ordering is normally per partition: key by entity ID.

## Saga
```mermaid
sequenceDiagram
  Order->>Payment: charge
  Payment-->>Order: charged
  Order->>Stock: reserve
  Stock-->>Order: sold out
  Order->>Payment: refund
```
A saga replaces one distributed transaction with local steps plus compensations.

## Backpressure
If 1,000 jobs/s arrive and workers finish 800/s, the backlog grows by 200/s. A queue only buys time: scale, slow producers or drop low-value work.

## Stream windows
```mermaid
flowchart LR
  Events --> Log[[Partitioned log]] --> Agg[Window aggregator] --> Store[(Metrics)]
  Agg -.late events.-> Fix[Correction job]
```
Use event time for correct totals and a watermark to decide when a window closes.

**Use cases:** order processing uses a saga, ad-click counting uses windows, and image resizing uses a work queue.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Invoice emails | Queue with dead-letter queue | Delivery delay |
| Audit trail | Append-only log | Retention cost |
| Partner outage | Buffer, back off, replay | Backlog to manage |


## Dojo card
- **Mental model:** Delivery repeats.
- **Estimation rule:** Backlog growth = arrival rate - service rate.
- **Trade-off:** Decoupling vs delay.
- **Illustrative failure and fix:** Poison message blocked a partition. Dead-letter it and alert.
