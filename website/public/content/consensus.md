# Consensus and coordination

> Consensus turns a shaky set of machines into one logical machine that agrees on an order of events.

## What Raft and Multi-Paxos promise
One agreed log of operations. Crash or partition up to a minority of nodes and the survivors still agree on that log. Three mechanics carry it:
- A **leader** per term proposes entries.
- **Log replication:** followers append the leader's entries.
- The **commit rule:** an entry is committed once a majority has stored it.

Every state machine that applies the same committed log ends in the same state. That is the whole trick, and it is why databases, lock services and coordination stores build on it.

```mermaid
stateDiagram-v2
  [*] --> Follower
  Follower --> Candidate: election timeout
  Candidate --> Leader: majority of votes
  Candidate --> Follower: sees a valid leader
  Leader --> Follower: sees a higher term
```

## Why majorities
Any two majorities share at least one node, so a decision recorded on one majority cannot be reversed by another formed later. That single overlap property is the whole safety argument.

| Nodes | Majority | Tolerates | Note |
|---|---|---|---|
| 3 | 2 | 1 | Small services |
| 5 | 3 | 2 | The production default |
| 7 | 4 | 3 | Rarely worth the extra cost |
| 4 | 3 | 1 | No better than 3, stay odd |

<div class="deep">

### Deep dive: the commit rule and deposed leaders
An entry the leader has only sent, not majority-copied, is not safe. A leader that loses power before it commits can have its entries overwritten by the next leader. This is why the commit rule counts stored replicas, not sent messages, and why a new leader commits a no-op entry first, to pin down the log before serving.
</div>

## Lease vs quorum reads
| Read path | How | Cost | Weak spot |
|---|---|---|---|
| Quorum read | Ask R replicas, take the newest | One round trip, needs a majority alive | Latency on every read |
| Lease read | Leader serves locally while its lease is valid | Local memory speed | Needs bounded clock drift |
| Read via log | Read an index into the log | Strong and simple | Adds a write per read |

Lease reads give linearizable reads with fault tolerance as long as the lease is shorter than the worst clock drift, and the leader stops serving before it can expire unnoticed. Quorum reads trust no clock, so they cost a round trip every time.

## Distributed locks
A lock is a lease with a token. A garbage collection pause can outlast the lease, and the paused holder wakes up sure it still owns the lock. The store must refuse writes carrying an expired or lower token, which is fencing. The diagram is in [distributed](#/distributed). Lease plus fencing is the minimum; a bare lease is a lock that opens itself.

## Clocks with bounded uncertainty
A time service can return an interval instead of a point: the truth is somewhere between earliest and latest. To be sure event A happened before event B, the writer waits out the uncertainty window, a few milliseconds in practice, as TrueTime-style designs do. Bounded uncertainty is what makes a lease safe and what lets a database order external events.

## When not to use consensus
| Situation | Use instead | Why |
|---|---|---|
| One writer to one database | The database you already run | It elects and replicates internally |
| Merging concurrent edits | CRDTs | No total order needed |
| Read-heavy catalogue | Eventual replicas | A quorum per read is a tax you need not pay |
| Configuration that rarely changes | A file and a deploy | Coordination overhead is not justified |

Consensus buys one agreed order. If nothing needs the order, you are paying for a property you do not use.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Service discovery registry | Small consensus cluster | One more cluster to run |
| Distributed scheduler | Leader per shard via lease | Lease expiry edge cases |
| Multi-master writes | Consensus per key range | Latency across regions |
| Sequencing billing events | Log with consensus | Throughput ceiling |


## Dojo card
- **Mental model:** One agreed log, one majority rule.
- **Estimation rule:** Majority = floor of n over 2, plus 1.
- **Trade-off:** Agreement and safety vs availability and latency.
- **Illustrative failure and fix:** Two leaders accepted writes during a partition. Majorities plus fencing tokens.
