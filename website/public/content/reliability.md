# Reliability, security, operations

## Failure explained
Distributed systems fail partially: one part is slow while others work. A slow dependency is often worse than a dead one, because callers keep waiting and run out of connections.

**Story:** a recommendation service slows from 50 ms to 10 s. Checkout waits for it, threads fill, and payments stop. With a 200 ms timeout and an empty-list fallback, shoppers can still pay.

<div class="deep">

### Deep dive: error budgets
A 99.9% success target over 1,000,000 requests allows 1,000 failures. If a release uses most of them, slow down and fix reliability.
</div>

- **Timeouts** on every network call.
- **Retries** only for safe or idempotent operations, with exponential backoff, jitter and a cap.
- **Bulkheads** so one dependency cannot take every thread.
- **Load shedding** to protect critical paths.

## Circuit breaker
```mermaid
stateDiagram-v2
  [*] --> Closed
  Closed --> Open: failures exceed threshold
  Open --> HalfOpen: cool-down ends
  HalfOpen --> Closed: probe succeeds
  HalfOpen --> Open: probe fails
```
## Observe
Set an SLI and SLO, then alert on error-budget burn. Track latency, traffic, errors and saturation. Propagate a trace ID.

## Secure and recover
Authenticate, then authorise every object access. Encrypt in transit and at rest, keep secrets in a vault, validate input. State RPO (data you may lose) and RTO (time to restore), and rehearse restores. Deploy by canary with a rollback path.

## Incident flow
```mermaid
flowchart LR
  Detect --> Triage --> Mitigate --> Recover --> Review[Blameless review] --> Actions
```
Mitigate before finding the root cause: roll back, shed load or switch a feature off.

## Retry amplification
Three layers that each make 3 attempts can turn one request into 27. Retry at one layer and set a retry budget.

## Degrade gracefully
| Failure | Fallback |
|---|---|
| Recommendations down | Popular items |
| Cache down | Limit database traffic |
| Payment provider slow | Mark pending |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Slow search | Timeout and cached popular items | Less relevant results |
| Bad release | Canary and automatic rollback | Slower rollout |
| Database loss | Restore backup and replay log | Restore time |


## Dojo card
- **Mental model:** Partial failure is normal.
- **Estimation rule:** Error budget = (1 - SLO) x requests.
- **Trade-off:** Safety vs speed.
- **Illustrative failure and fix:** Retries multiplied an outage. Set a retry budget.

## End-to-end drill: the impatient client
```mermaid
sequenceDiagram
  Client->>Gateway: POST order, key K, deadline 3 s
  Gateway->>Service: remaining deadline 2.8 s
  Service->>Provider: call with timeout 2 s
  Client--xGateway: user cancels
  Gateway-->>Service: cancellation
  Note over Service,Provider: the charge may already be running
  Client->>Gateway: retry with key K
  Gateway->>Service: return the recorded state
```
Pass deadlines down, stop unneeded work, retry with backoff and jitter, and never assume cancellation undid a side effect.
