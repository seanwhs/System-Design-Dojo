# Consistency models

> A consistency model is a promise about what a read may return. Promise the weakest one users will not notice.

## The ladder
[data](#/data) gives the one-paragraph version. Here is the working depth. Stronger promises cost more latency and availability. Weaker ones scale further and push merging onto you.

| Model | Promise | Typical cost |
|---|---|---|
| Linearizability | Every read sees the latest completed write, as if there were one copy | A quorum or leader round trip per operation |
| Sequential | Every node applies the same order, which may not match real time | One writer or a shared log |
| Causal | Effects appear after their causes | Version vectors and metadata |
| Read-your-writes | Your own recent writes show in your next reads | Session routing |
| Eventual | Replicas converge once writes stop | Conflicts surface later |

```mermaid
flowchart TB
  LIN[Linearizability] --> SEQ[Sequential]
  SEQ --> CAU[Causal]
  CAU --> RYW[Read your writes]
  RYW --> EV[Eventual]
```

<div class="deep">

### Deep dive: what the strong end costs
Linearizability serialises every operation through one agreed point, so a partition forces a choice: refuse operations or break the promise. That is CAP in one sentence, and it is why most products live one rung lower, promising read-your-writes, which a session can deliver without global agreement. Reach the top rung only where money is counted.
</div>

## Quorum arithmetic
With N copies, a write needs W acknowledgements and a read needs R. When W + R > N the two sets overlap, so every read touches at least one replica that took the write.

| Setting on N = 3 | Effect |
|---|---|
| W = 1, R = 1 | Fast, but a read can hit a stale replica |
| W = 2, R = 2 | Reads and writes survive one node down |
| W = 3, R = 1 | Reads stay fast, writes stop when any node is down |

## Conflicts and siblings
Two coordinators accept different writes to one key. The store cannot order concurrent writes, so it keeps both as siblings and hands both to the reader. Carts merge by union, so a partition costs no worse than a doubled item. A balance column does not merge cleanly, which is why money takes an ordered path instead. Beware newest-wins by clock: a coordinator 50 ms fast can make its older value carry a newer timestamp and silently discard the genuinely newer write.

## Session guarantees users notice
Users do not complain about replicas. They complain when their own change disappears. The four that matter:
- **Read-your-writes:** your writes show in your next reads.
- **Monotonic reads:** your reads never move backwards in time.
- **Monotonic writes:** your writes reach every copy in the order you made them.
- **Write-follows-reads:** a write lands after whatever you just read.

Sticky routing delivers read-your-writes cheaply: hash the user or session to one replica, so their short-term reads go where their writes went. The price is uneven load and a cold rehash when that replica dies. Alternatives: carry a session token naming the last version seen, or read the primary for a few seconds after each write.

## Choosing by feature
| Feature | Model | Why |
|---|---|---|
| Shopping cart | Eventual with siblings | Merges cleanly and keeps writing during a partition |
| Social timeline | Eventual | Seconds of staleness are invisible |
| Bank balance | One ordered log | Money must not merge or drift |
| Stock counter | Linearizable or an atomic update | Two buyers must not oversell one item |
| Session store | Read-your-writes | Users must see their own login |

How copies move is [replication](#/replication). How one agreed order is produced is [consensus](#/consensus).

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Product ratings | Eventual counters | The display drifts briefly |
| Collaborative document | CRDT merge | Merge logic is complex |
| Leaderboard | Eventual with periodic aggregation | Rank lags behind reality |
| Password change | Linearizable write path | Slower writes |


## Dojo card
- **Mental model:** Promise the weakest consistency users will not notice.
- **Estimation rule:** W + R > N makes read and write quorums overlap.
- **Trade-off:** Freshness and order vs latency and availability.
- **Illustrative failure and fix:** Users missed their own writes. Sticky route the session to a replica that took them.
