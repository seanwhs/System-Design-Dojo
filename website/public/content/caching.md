# Caching in depth
> A cache trades freshness for speed. Decide how stale is acceptable before adding one.

## Four patterns
| Pattern | How it works | Watch for |
|---|---|---|
| Cache-aside | The app reads the cache, then the database, then fills the cache | Stale data after writes |
| Read-through | The cache loads misses itself | Cold start |
| Write-through | Write cache and database together | Slower writes |
| Write-behind | Write cache now, database later | Loss if the cache dies |

```mermaid
flowchart LR
  App -->|1 get| C[(Cache)]
  App -->|2 on miss| DB[(Database)]
  App -->|3 fill with TTL| C
```

## When it goes wrong
- **Stampede:** a popular key expires and every request rebuilds it. Let one request refill while the others wait, or refresh early.
- **Synchronised expiry:** add random jitter to TTLs.
- **Missing keys:** cache "not found" briefly, or repeated lookups reach the database.
- **Hot key:** keep a small local copy in each app server.

## Worked example
At 20,000 reads/s and a 95% hit ratio, the database sees 1,000 reads/s. At 90% it sees 2,000. Plan for the cache being empty too.

## Try it
A price changes but shoppers see the old one for ten minutes. Which would you change: the TTL, the write path, or what you promise at checkout?

## Dojo card
- **Mental model:** A cache is a disposable copy.
- **Estimation rule:** Database reads = reads × miss ratio.
- **Trade-off:** Speed vs freshness.
- **Illustrative failure and fix:** Cache restart swamps the database. Shed load and warm gradually.
