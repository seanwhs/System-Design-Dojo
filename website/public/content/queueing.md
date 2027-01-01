# Queues in depth

> A queue buys time. The arithmetic decides how much time it bought.

## Delivery semantics precisely
| Semantics | What happens | What you must build |
|---|---|---|
| At most once | Send once, never retry | Accept real loss |
| At least once | Retry until acknowledged | Idempotent consumers |
| Exactly once effects | Repeats still happen, effects land once | Idempotency keys or transactional consumption |

At-least-once is what brokers actually deliver, because an ack can always be lost after the work is done. See [idempotency](#/idempotency) for the record-the-key pattern.

<div class="deep">

### Deep dive: exactly-once delivery is a myth
The effect and the acknowledgement live on different machines, and the message between them can be lost. So either the work repeats, or a finished message is redelivered. Transactional consumption narrows the window by committing the effect and the offset together; it does not abolish the window. Design effects that survive repeats: same message id, same result.
</div>

## Ordering
Ordering is per partition: messages sharing a key land on one partition and are processed in order there. Key by entity id, so all events for account 42 stay ordered, and unrelated accounts run in parallel.

Global ordering costs one partition, which caps throughput at what a single machine can take, often 10 to 50 MB/s, and puts every key in the same failure domain. Buy global order only when the whole stream genuinely shares one history.

## Consumer scaling and partition count
```mermaid
flowchart LR
  P --> Q1[[Partition 1]] & Q2[[Partition 2]] & Q3[[Partition 3]]
  Q1 --> C1[Consumer]
  Q2 --> C1
  Q3 --> C2[Consumer]
  C3[Consumer] -.->|no partition left| I[idles]
```
A partition is assigned to exactly one consumer in a group. With 12 partitions, consumer 13 does nothing, no matter how bored it looks. Plan partitions at or above your maximum consumer count, because raising partitions later is a migration.

## Lag maths
Backlog grows at arrival rate minus service rate. Drain time is backlog divided by that difference, and Little's law sizes the wait: messages waiting = arrival rate × time in system. At 10,000 messages per second and a 30 second target wait, more than 300,000 waiting breaches the promise.

### Worked example: draining 10M messages
A bug floods 10,000,000 messages before you stop the producer. Workers process 20,000 per second.
- Producer paused: drain = 10,000,000 / 20,000 = 500 seconds, about 8 minutes.
- Producer still sending 15,000 per second: drain = 10,000,000 / 5,000 = 2,000 seconds, about 33 minutes.

Pause the producer first. Every second it runs adds 15,000 more messages to dig out.

## Poison messages and replay
After 5 failed attempts, park the message on a dead letter queue with the error attached, alert, and move on. A poison message left in place blocks the head of its partition. Keep the payload so replay is possible.

Replay needs retention. A log holding 7 days at 10,000 messages per second and 1 KB each is about 6 TB, so check disk before you promise a week of rewind. Replay by resetting offsets to a timestamp and rebuilding consumer state from scratch.

## Fairness and change data capture
Split urgent and bulk work into two queues instead of priorities inside one queue, or the bulk lane starves under load. Between tenants, enforce per-tenant quotas or weighted fair queuing, or one noisy tenant eats the fleet, see [multitenancy](#/multitenancy).

Change data capture turns the database's own log into a queue: every row change flows as an ordered event keyed by primary key. Consumers build search indexes and read models without a second write path, see [data](#/data) for CQRS and [async](#/async) for the outbox that starts the stream.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Video transcoding | Work queue, scale on lag | Cost per job |
| Order events fan-out | Log with consumer groups | Retention storage |
| Slow partner API | Rate-limited consumer with buffer | Delivery delay |
| Nightly exports | Scheduled queue with a priority lane | Waiting behind spikes |


## Dojo card
- **Mental model:** Delivery repeats, effects must not.
- **Estimation rule:** Drain time = backlog / (service rate - arrival rate).
- **Trade-off:** Decoupling vs staleness and a lag to manage.
- **Illustrative failure and fix:** One bad message blocked a partition for hours. Dead-letter after 5 attempts and alert.
