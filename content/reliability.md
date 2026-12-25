# Reliability, security, operations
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
