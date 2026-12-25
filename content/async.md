# Messaging and events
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
