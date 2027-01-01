# Data

## Replication and sharding explained
**Replication** copies the same data to several machines, for failover and more read capacity. **Sharding** splits different data across machines, for more write and storage capacity.

**When:** first tune queries and indexes, then add replicas, and shard only when one primary cannot cope. Sharding makes joins, transactions and rebalancing harder.

**Story:** you change your profile name, refresh, and see the old one. The write reached the primary, but your read hit a lagging replica. Read your own recent changes from the primary.

<div class="deep">

### Deep dive: lost update
Two buyers read stock = 1 and both write 0, so one item is sold twice. Use `UPDATE item SET stock = stock - 1 WHERE id = ? AND stock > 0` and check that one row changed.
</div>

## Choosing a store
| Need | Fit | Example |
|---|---|---|
| Transactions, joins | Relational | Orders |
| Key lookup at scale | Key-value | Sessions |
| Flexible records | Document | Catalogue |
| Heavy append | Wide-column | Telemetry |
| Large files | Object store | Video |
| Similarity search | Vector index | RAG |

## Replication and sharding
```mermaid
flowchart TB
  W[Writes] --> Router
  Router -->|users A| P1[(Shard 1 primary)]
  Router -->|users B| P2[(Shard 2 primary)]
  P1 --> R1[(Replica)]
  P2 --> R2[(Replica)]
```
Asynchronous replicas can lag, so route read-your-own-writes to the primary. Choose a shard key with even load that matches common queries. Range keys suit scans but create hotspots; hashed keys spread load but scatter ranges.

## Consistency
During a network partition a system must give up either linearizability or availability (CAP). Otherwise it still trades latency against consistency. With N replicas, W + R > N makes read and write sets overlap, though that alone does not guarantee linearizability. Consensus protocols such as Raft need a majority: 5 nodes tolerate 2 failures.

## Indexes and storage engines
An index speeds reads and costs writes. In `(tenant_id, created_at)`, the leading column matters. B-trees suit mixed reads and updates; LSM trees favour heavy writes and pay through compaction.

## Isolation
Read committed still allows lost updates in read-then-write code. Use atomic updates, version checks or serializable transactions, and retry conflicts.

## CQRS and search
```mermaid
flowchart LR
  Cmd[Commands] --> W[(Write model)] --> CDC[Change capture] --> R[(Search or read model)] --> Q[Queries]
```
The read model lags, so show the user their own change from the write path.

## Online migration
Expand the schema, write both forms, backfill, verify, switch reads, then remove the old form.

**Use case:** a multi-tenant SaaS shares tables keyed by tenant and moves very large tenants to their own shard.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Bank transfer | One relational transaction | Harder to shard |
| Shopping cart | Key-value with expiry | Limited queries |
| Sensor history | Partition by device and time | Cross-device queries cost more |


## Dojo card
- **Mental model:** One owner of truth per field.
- **Estimation rule:** Bytes per row x rows x replicas, plus indexes.
- **Trade-off:** Consistency vs latency.
- **Illustrative failure and fix:** Replica lag hid a new order. Read own writes from primary.
