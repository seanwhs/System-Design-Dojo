# Replication and failover

> Copies keep you available when a machine dies. How fast the copy moves decides what you lose.

## Sync, async and semi-sync
| Mode | Commit returns when | Loss window | You pay |
|---|---|---|---|
| Synchronous | Every required replica holds the write | Nothing committed | A replica failure stops writes |
| Asynchronous | The primary alone | Everything not yet shipped | Stale reads |
| Semi-sync | One replica has acknowledged | The in-flight window | A stalled replica stalls commits |

Asynchronous is the default for read replicas, because full sync adds a round trip to every commit and turns any replica hiccup into a write outage. Pick per dataset: semi-sync for the ledger, async for the catalogue.

<div class="deep">

### Deep dive: RPO under async replication
RPO is the loss window at the moment of failure. A replica 2 seconds behind a primary that dies loses up to 2 seconds of commits, about 10,000 writes at 5,000 per second. Budget it: alert when cross-region lag passes the budget, because peak traffic on an ordinary Tuesday can already breach it.
</div>

## Lag is a user-visible bug
The report: the write succeeded, the very next read shows nothing. The write hit the primary, the read hit a lagging replica. The same bug appears as a missing order, an old avatar, a login that fails one page later.

Monitor lag directly: seconds or bytes behind the primary, per replica. Alert at your lag budget and stop routing reads to any replica beyond it. Read-your-own-writes traffic goes to the primary or a caught-up copy, as [data](#/data) describes.

## Failover
```mermaid
sequenceDiagram
  Primary->>Replica: streams changes
  Primary->>Primary: crashes
  Monitor->>Replica: health checks fail
  Monitor->>Replica: promote and set epoch 2
  Clients->>Replica: writes resume
  Primary->>Replica: returns and is refused, stale epoch
```
Automatic failover needs agreement on who leads, which is a consensus problem, see [consensus](#/consensus). Manual failover is slower and audited: an operator confirms the primary is really gone, which avoids promoting a node that was merely partitioned.

## Split brain and fencing
An old primary that returns and cannot see the new leader still accepts writes, so two leaders run at once. Fencing ends it: the store refuses writes carrying a stale epoch, and the old leader steps down when it sees a higher one. The token diagram is in [distributed](#/distributed).

## Quorum reconfiguration
Grow 3 to 5 nodes one member at a time, so every intermediate membership keeps a majority: 3 of 3, then 3 of 4, then 3 of 5. Never swap two members in one step, or a partition can leave two groups that each believe they are the majority and each accept writes.

## Multi-region postures
| Posture | Writes | On region loss | Fits |
|---|---|---|---|
| One writer region | One region owns writes, copies async | Lose the unshipped window | Most products |
| Active-active | Every region writes | Conflicts to merge | Collaborative editing, global profiles |
| Home region per key | Each key has one owner region | Only that region's keys stall | User data keyed by owner |

Active-active buys latency and survivability at the price of conflict handling, see [consistency](#/consistency) for siblings. Home regions give local writes with no merge logic; moving a user is the hard part. Regional posture choices sit alongside [geo](#/geo).

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Reporting queries | Dedicated async replica | Staleness and cost |
| Write-heavy ledger | Semi-sync to one in-region replica | Slightly slower commits |
| Global read traffic | Replicas per region | Cross-region lag |
| Planned migration | Ship lag to zero, repoint, unfreeze | A short write freeze |


## Dojo card
- **Mental model:** Your RPO is the lag you happened to have when things broke.
- **Estimation rule:** Lost writes = write rate × lag seconds.
- **Trade-off:** Sync durability vs async latency.
- **Illustrative failure and fix:** The old primary came back and took writes. Fence by epoch and refuse stale ones.
