# Migrations and compatibility

> Every schema change is a deployment to your data, and data does not roll back.

## Expand, then contract
You cannot change a schema and every reader in one atomic step, so split the change into phases. **Expand** adds the new shape beside the old. **Migrate** fills and verifies it. **Contract** removes the old shape only when nothing reads it.

```sql
ALTER TABLE users ADD COLUMN email_norm TEXT;         -- expand
UPDATE users SET email_norm = lower(email)             -- backfill
WHERE id BETWEEN 1 AND 10000 AND email_norm IS NULL;
-- cut over: reads use email_norm, writes set both columns
ALTER TABLE users DROP COLUMN email;                   -- contract, weeks later
```

```mermaid
stateDiagram-v2
  [*] --> Expand
  Expand --> Backfill
  Backfill --> CutOver
  CutOver --> Contract
  Contract --> [*]
```
Each phase ships separately. The contract deploy is the reward for patience, not part of the main change.

## Dual writes
Writing the old store and the new store from application code takes two commits. It is convenient for a week and dangerous forever, because the two paths drift apart on exactly the days you are busiest.

<div class="deep">

### Deep dive: why dual writes diverge
A crash, timeout or partial failure between the two commits leaves one side missing a record, and nothing fails, so the gap grows silently. A transactional outbox or change data capture gives one commit, so the second copy is derived from a log rather than asserted by the application. See [async](#/async) for the outbox pattern.
</div>

## Backfill at scale
A backfill of 200 million rows at 5,000 rows per second takes about 11 hours; at 50,000 per second about 1.1 hours. Run it as batched, throttled, resumable jobs:
- **Batched:** 5,000 to 50,000 rows per transaction, so locks stay short.
- **Throttled:** cap rows per second and pause when replica lag passes 10 seconds.
- **Resumable:** record the last processed ID, so a crash continues instead of restarting.
Backfills share I/O, connections and replication bandwidth with live traffic, which is why the throttle matters more than the speed.

## Cut-over and rollback gates
Cut over when the evidence clears every gate, and keep the old path able to take traffic back.
| Gate | Example threshold |
|---|---|
| Parity check | Sampled checksums match on 1% of rows |
| Error rate | New path errors under 0.1% for 24 hours |
| Performance | p99 no worse than 110% of the old path |
| Backfill complete | 100% of rows, zero NULLs |
Rollback should be a flag flip, not a database restore. Once the contract step has shipped, going back is a new migration.

## Versioning the contract
| Scheme | Looks like | Watch for |
|---|---|---|
| URL path | /v2/orders | Easiest to route and cache |
| Header | API-Version: 2 | One stable URL, harder to debug |
| Additive fields | New optional JSON keys | Only safe for compatible changes |
Announce deprecations with a date, return a deprecation header, and retire old versions only when logs show zero traffic for 30 days. The dangerous consumers are the ones you cannot see: scripts, spreadsheets, partner integrations and mobile builds stuck in app store queues for months.

## Event schemas and compatibility
Producers and consumers deploy on independent schedules, so enforce compatibility in a schema registry rather than in code review.
| Mode | Allows | Protects |
|---|---|---|
| Backward | Delete fields, add optional ones | Old consumers reading new messages |
| Forward | Add fields | New consumers reading old messages |
| Full | Both | Everything else |
For a Kafka-style log, backward compatibility matters most, because old consumers keep reading as new messages arrive. A registry rejects an incompatible producer before the message lands. See [dataarch](#/dataarch) for how derived views get rebuilt.

## Flags and stranglers
Feature flags are migration scaffolding: wrap each read path and write path, so cut-over and rollback are config changes rehearsed in production first. In a strangler migration, route by capability to the new service while the monolith keeps the rest. Each extracted service must own its tables; a shared database turns six services back into one distributed monolith with network latency.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Renaming a column | Add new, dual write, drop old | Two deploys and a backfill |
| Moving tables to a new database | Dual writes, backfill, cut reads then writes | Divergence risk |
| Breaking API change | New version plus a 90-day window | Two versions to maintain |
| Changing event payloads | Registry with backward compatibility | Consumers tolerate unknown fields |

## Dojo card
- **Mental model:** Expand, migrate, contract.
- **Estimation rule:** Backfill time = rows / safe rows per second.
- **Trade-off:** Migration safety vs how long you carry two shapes.
- **Illustrative failure and fix:** Dual writes lost events during deploys. Move to an outbox and derived copies.
