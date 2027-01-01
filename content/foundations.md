# Foundations

> System design is choosing parts and connecting them so a product keeps its promises as load grows and things break.

## Start here: the words
- **Latency** is how long one request takes. **Throughput** is how many you finish per second. A system can have high throughput and still feel slow.
- **Availability** asks "does it answer?" **Durability** asks "is saved data still there?"
- **Stateless** servers keep nothing between requests, so any copy can serve any user.

Think of a restaurant. More waiters raise throughput, but one slow oven still limits the kitchen. Find the oven before hiring waiters.

<div class="deep">

### Deep dive: why the tail matters
If a page calls 20 services and each is slow 1% of the time, independently, then about 18% of pages hit at least one slow call (1 − 0.99^20). Fan-out turns a rare delay into a common one.
</div>

## The dojo loop
1. **Scope**: users, core actions, what is out.
2. **Quantify**: traffic, storage, latency, availability.
3. **Contract**: APIs and data model.
4. **Draw** the simplest design that works.
5. **Break it**: find the bottleneck and failure modes.
6. **Evolve** and record the trade-off.

## Estimation
Average QPS = daily requests / 86,400. Plan peak at 2–5x average. Example: 10M users × 20 reads = 200M/day ≈ 2,300 QPS, about 11,500 at 5x. At 1 KB per write and 1M writes/day, storage grows about 1 GB/day before replicas and indexes.

## Latency and availability
Memory is around 100 ns, an SSD random read around 100 µs, a cross-continent round trip around 100 ms or more. 99.9% allows about 8.8 hours of downtime a year; 99.99% about 53 minutes. Dependencies in series multiply: 99.9% × 99.9% ≈ 99.8%. Watch p95 and p99, not only the mean.

## A baseline architecture
```mermaid
flowchart LR
  U[Client] --> CDN --> LB[Load balancer]
  LB --> S1[App] & S2[App]
  S1 & S2 --> C[(Cache)]
  S1 & S2 --> DB[(Primary DB)]
  DB --> R[(Read replica)]
```

## Little's law
Items in flight = arrival rate × time in system. At 2,000 requests/s and 0.2 s each, 400 are in flight, which sizes thread and connection pools.

## API design
Name resources, paginate with cursors, version breaking changes and return clear errors. Use REST for public resources, gRPC for typed internal calls, and server-sent events or WebSockets for streaming.

## Recording a decision
| Field | Example |
|---|---|
| Context | Feed reads dominate |
| Decision | Precompute feeds |
| Cost | Extra storage and lag |
| Revisit when | Fan-out lag passes the target |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Photo app, 2M uploads/day at 3 MB | Object storage, about 6 TB/day | Storage dominates cost |
| Exam results released at noon | Pre-generate and serve from CDN | Corrections need purging |
| Internal tool for 200 staff | One app, one database | Less elasticity |


## Dojo card
- **Mental model:** Constraints pick the design.
- **Estimation rule:** QPS = daily requests / 86,400.
- **Trade-off:** Simplicity vs headroom.
- **Illustrative failure and fix:** Sized for average, fell over at lunch peak. Size for peak and load test.
