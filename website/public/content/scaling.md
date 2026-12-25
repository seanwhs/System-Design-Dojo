# Scaling and caching

## Caching explained
**What:** a fast copy of data kept close to whoever needs it.
**Why:** it cuts latency and protects the database.
**When:** reads repeat and slightly old data is acceptable. Avoid it for decisions that need the latest value, such as the final stock check.
**How:** look in the cache, fall back to the source, store the result with an expiry.

**Worked example:** at 4,000 reads/s and a 95% hit ratio, the database sees 200 reads/s. At 80% it sees 800. A small drop in hit ratio quadruples database load.

> **Pitfall:** treating the cache as the only copy. Caches evict and restart.

<div class="deep">

### Deep dive: the invalidation race
A reader misses and loads the old value. A writer then updates the database and deletes the cache key. The slow reader finally stores the old value. Bound the damage with a TTL, or store a version and reject older writes.
</div>

**Vertical** scaling is simple but capped. **Horizontal** scaling needs stateless services: keep sessions in a shared store or signed tokens.

## Load balancing
L4 routes connections cheaply; L7 routes by path or header. Round robin suits equal requests; least-connections suits uneven ones. Health checks remove bad nodes.

## Cache-aside
```mermaid
sequenceDiagram
  App->>Cache: get key
  Cache-->>App: miss
  App->>DB: query
  DB-->>App: row
  App->>Cache: set key with TTL
```
| Pattern | Gain | Risk |
|---|---|---|
| Cache-aside | Only hot data cached | Stale entries |
| Write-through | Fresh reads | Slower writes |
| Write-behind | Fast writes | Loss on crash |

**Stampede**: a hot key expires and everyone hits the database. Coalesce requests and jitter TTLs. **Hot keys**: replicate them or add a local cache.

## Rate limiting
A token bucket refills at a fixed rate and permits bursts up to its capacity. Return HTTP 429 with Retry-After.

## Consistent hashing
```mermaid
flowchart LR
  K[Key hash] --> Ring((Ring)) --> N1[Next node clockwise]
  N1 --> N2[Replica node]
```
Virtual nodes even out load and let larger machines take more.

## Content delivery
Version static filenames and cache them for a long time. Keep personalised responses private. An origin shield reduces repeated misses.

## Autoscaling
Scale web tiers on concurrency or latency and workers on queue age. New instances take time to start, so keep headroom.

## Multiple regions
```mermaid
flowchart TB
  DNS[Global routing] --> A[Region A: app + primary]
  DNS --> B[Region B: app + standby]
  A -->|async replication| B
```
Active-passive is simpler but can lose recent writes. Active-active lowers latency but needs conflict handling.

**Use case:** a flash sale serves product pages from the CDN, queues buyers and keeps stock checks authoritative.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Viral article | Edge cache with short TTL | Brief staleness |
| Login abuse | Token bucket per account and address | Some real users slowed |
| Nightly report load | Read replica or warehouse | Data lags |


## Dojo card
- **Mental model:** Move the bottleneck, then measure.
- **Estimation rule:** DB reads = reads x miss ratio.
- **Trade-off:** Speed vs freshness.
- **Illustrative failure and fix:** Hot key expired and stampeded the database. Coalesce and jitter.
