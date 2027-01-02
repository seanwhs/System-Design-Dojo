# Rate limiting and backpressure

> A limit turns overload into a clean refusal. Without one, overload becomes a queue that everyone waits in.

## Why limit
Fairness: one tenant at 40,000 requests per second against a service sized for 10,000 does not share the load — every other tenant times out. Protection: a retry storm or a broken client loop turns one bug into an outage. Cost: per-request bills such as AI inference or egress are linear in traffic, and a quota is the spend control, see [multitenancy](#/multitenancy).

## Algorithms
| Algorithm | Memory | Bursts | Output shape | Notes |
|---|---|---|---|---|
| Token bucket | O(1) per client | Allowed up to bucket size | Averaged to refill rate | The default for APIs |
| Sliding window log | O(requests in window) | None | Exact | Exact but expensive |
| Sliding window counter | O(1) per client | Mostly smoothed | Within a few percent | Weighted two-bucket approximation |
| Leaky bucket queue | Queue depth | Absorbed | Constant outflow | Smooths, adds latency |

Token bucket: refill r tokens per second, hold at most b, take one per request. A client idle for b over r seconds may burst b requests, then settles to r. The sliding window counter splits time into buckets and weights the overlap with the previous bucket, trading a small error under skewed traffic for one counter per client. Leaky bucket drains at a fixed rate and is the choice when the downstream cannot take bursts, see [queueing](#/queueing) for the queue behind it.

<div class="deep">

### Deep dive: global counters at scale
Per-instance limits multiply silently: 20 pods each allowing 1,000 requests per second admit 20,000. A central Redis counter is correct but costs a round trip per request — about 0.5 to 2 ms, and one store answering 50,000 decisions per second becomes the new bottleneck, see [scaling](#/scaling). Production designs approximate instead: each instance leases a slice of the quota and refetches every 100 to 500 ms, or syncs token buckets in the background and accepts brief overshoot after a rebalance. The overshoot is bounded and far cheaper than a round trip per request. Whatever you pick, measure admitted-versus-allowed per pod; the ratio exposes silent multiplication before the database does.
</div>

## Where to enforce
| Layer | Limit | Typical |
|---|---|---|
| Edge | Floods and DDoS | Connection and packet rates |
| Gateway | Per client or per API key | Requests per second |
| Service | Per tenant per endpoint | Fine-grained budgets |
| Database | Connections and statement time | The last line |

Enforce at every layer: the edge catches floods, the gateway catches abusive clients, the service catches a tenant the gateway quota does not model, and connection caps catch what everything above leaked, see [gateway](#/gateway) and [edge](#/edge).

```mermaid
flowchart LR
  C[clients] --> E[edge drops floods]
  E --> G[gateway per client quota]
  G --> S[service per tenant budget]
  S --> D[database connection cap]
  G -->|over quota| R[429 with Retry-After]
```

## Quotas for multi-tenancy
Fair share gives every tenant the same rate; paid tiers sell headroom; burst credits let a tenant averaging 100 requests per second spend a 5,000-request credit balance in one minute. Publish the average and the burst together, meter per tenant, and make remaining quota visible in the product before the first 429 lands. A tenant pinned at zero for a week is a sales conversation, not an error log entry.

## 429, load shedding and backpressure
A rejection must be legible: HTTP 429 with Retry-After in seconds, a machine-readable quota body, and the request id. Clients that cannot tell how long to wait will simply hammer you again, see [reliability](#/reliability) for the retry side of that bargain.

Under genuine overload, shed by priority class: interactive traffic survives, batch jobs and prefetches are refused first, and the shed decision is explicit in code rather than implicit in timeout luck. Backpressure goes upstream too — a consumer that stops acknowledging makes the broker hold messages, and credit-based protocols make producers wait for grants instead of sending into the void. Graceful degradation is the last resort, done deliberately: serve cached responses, drop a feature, keep the core path.

## Numbers to remember
| Quantity | Value | Note |
|---|---|---|
| Central decision round trip | 0.5–2 ms | What exact global counting costs |
| Leased quota sync interval | 100–500 ms | The overshoot window |
| 429 with Retry-After | Always | Without it, clients retry blind |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Public API tiers | Token bucket per API key | Quota design work |
| Background workers | Concurrency caps per queue | Throughput ceiling |
| Expensive LLM calls | Per-tenant spend quotas | Metering infrastructure |
| Database protection | Pool caps plus statement timeouts | Queued requests still wait |


## Dojo card
- **Mental model:** A limiter converts overload from a queue everyone waits in to a refusal the caller can act on.
- **Estimation rule:** Per-instance limits multiply by pod count — 20 pods at 1,000 requests per second each admit 20,000.
- **Trade-off:** Exact global counting vs a round trip on every request.
- **Illustrative failure and fix:** Every pod allowed 1,000 requests per second and the database died at 20,000. Share counters with leased slices synced every 250 ms.
