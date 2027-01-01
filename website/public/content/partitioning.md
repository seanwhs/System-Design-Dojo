# Partitioning and sharding in depth

> Sharding trades one hard problem for many small ones. The partition key decides which ones you get.

## Choosing a partition key
[data](#/data) covers the basics in one paragraph; this page is the working depth. Two rules pick the key. High cardinality: millions of distinct values, so load spreads. Access-pattern alignment: every hot query names the key, so it hits one partition instead of all of them.

tenant_id trips both rules in one: it spreads fine until one customer is 30% of your traffic, and then their tenant is the hotspot. user_id spreads better; a single celebrity user is a rarer and cheaper problem, see the next section.

## Range, hash or directory
| Strategy | How | Good at | Cost |
|---|---|---|---|
| Range | Contiguous key ranges per partition | Range scans and time windows | Edges get hot, rebalancing splits ranges |
| Hash | Hash the key, own the hash space | Even spread | Range queries scatter |
| Directory | A lookup service maps key to partition | Freedom to move anything | An extra hop, and the directory itself matters |

<div class="deep">

### Deep dive: the tomorrow bucket
Partition by date alone and every write of the current day lands on one partition, so that shard burns while thirty others idle, and it must also absorb the midnight spike that starts the next day. Instead partition by entity and time together, such as a hash of sensor inside a day range, or pre-split each day into fixed sub-ranges. A partition must never be the thing everyone writes to right now.
</div>

## Hotspots and skew
A celebrity key takes millions of hits a minute. Split it: write key_1 through key_16 with random suffixes, read all of them, and sum or union on the fly. Track per-partition requests and bytes, and alert when one partition holds more than twice the mean share, or when one key takes more than 1% of its partition. Skew arrives slowly and leaves suddenly.

## Secondary indexes
| Kind | Lives where | Serves | Cost |
|---|---|---|---|
| Local | Inside each partition | Queries that already name the partition key | Nothing extra |
| Global | Its own partitions | Queries that omit the partition key | Write fan-out on every matching row |

Partition orders by user and finding orders for user 42 is one partition. Finding orders of product 7 needs a global index on product, whose every write now touches two partitions and whose failure modes are doubled too.

## Scatter-gather
```mermaid
flowchart LR
  Q[Query without the key] --> R1[(P1)] & R2[(P2)] & R3[(P3)]
  R1 & R2 & R3 --> M[Wait for slowest then merge]
```
A query without the partition key fans out to all N partitions and waits for the slowest. At 32 partitions and 20 ms each, one straggler at 200 ms sets your p99, and every such query does 32 partitions of work. Keep scatter-gather off hot paths, or bound it: fewer partitions, partial results, or a read model built ahead of time, see [data](#/data) on CQRS.

## Resharding
| Strategy | Move cost when growing | Note |
|---|---|---|
| Mod N | Nearly every key remaps | Fine only for fixed small fleets |
| Fixed virtual buckets | A few of 4,096 buckets | Simple and predictable |
| Consistent hashing | About 1/N of keys | Standard for caches, see [scaling](#/scaling) |

### Online reshard playbook
1. Stand up the new layout and dual-write: every write lands in old and new.
2. Backfill history while dual-write keeps the tail fresh.
3. Verify counts and sampled checksums per partition.
4. Switch reads to the new layout behind a flag and watch errors and latency.
5. Stop writing the old layout and keep it read-only for a rollback window.
6. Drop the old layout.

Only the last step is hard to reverse, and the flag turns a bad switch into a flag flip instead of a rollback.

## Key choices for six workloads
| Workload | Partition key | Trade-off |
|---|---|---|
| User profiles | Hash of user id | Even load, no range scans |
| Chat messages | Hash of conversation id, then time | One hot chat stays local |
| Sensor telemetry | Hash of device inside day ranges | Time queries need the device too |
| Multi-tenant SaaS | Tenant id, large tenants isolated | Tenant growth needs planning |
| Shopping carts | Hash of user id | One partition per active cart |
| Product catalogue | Hash of sku | Lookups fast, category scans scatter |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Leaderboard by score | Range partition by score | The middle of the range runs hot |
| Global timeline reads | Partition by user, fan out at read | Scatter cost on every read |
| Orders archive | Range by month | Old partitions move to cold storage |
| Cross-shard transactions | Keep one entity per shard | Multi-entity joins cost more |


## Dojo card
- **Mental model:** The partition key is the product decision; the rest is plumbing.
- **Estimation rule:** Scatter-gather costs N partitions of work and the slowest partition of latency.
- **Trade-off:** Even load vs range queries.
- **Illustrative failure and fix:** Today's partition burned at midnight. Pre-split days and hash within them.
