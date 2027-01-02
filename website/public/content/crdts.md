# Collaboration and CRDTs

> Concurrent edits are normal traffic, not exceptions. A CRDT is a type whose merge survives them without coordination.

## The last-writer-wins trap
Two users type into the same sentence. Each replica timestamps its keystrokes, sync happens later, and LWW keeps one insert while dropping the other — no error, no trace, just a character that vanished. Against typing bursts and a 200 ms sync round trip, concurrent inserts are routine; two people editing one paragraph in a meeting generate them by the minute. Cell-level LWW is tolerable for one editable cell. Character-level LWW eats documents, see [consistency](#/consistency) for the general conflict story.

## OT vs CRDTs
| | Operational transformation | CRDTs |
|---|---|---|
| Authority | Central server orders and transforms ops | Any replica merges any state |
| Offline | Hard, the server must be reachable | Native, merge on reconnect |
| Correctness | A transform table that is easy to get wrong | Merge guarantees in the type |
| Complexity | Per operation pair | State size and GC |
| Known users | Early Google Docs, ShareDB | Yjs, Automerge |

OT transforms each operation against every concurrent one, and the transform function is notoriously hard to prove correct — the classic pitfalls show up only under specific operation interleavings. CRDTs move the guarantee into the data type: merge is correct by construction, paid for in metadata per edit.

## Building blocks
| Type | Merge rule | Use |
|---|---|---|
| G-counter | Sum of per-replica counters | Counting with no decrements |
| PN-counter | Two G-counters, plus and minus | Votes, balances |
| LWW-register | Highest timestamp with causal context | Single-value fields |
| MV-register | Keep all concurrent values | Surfaces conflicts honestly |
| OR-set | Add wins over concurrent remove | Tags, memberships |
| RGA sequence | Insert anchored to left origin, tombstones | Text and ordered lists |

The sequence CRDT is the hard one. Each element carries a unique id, its left neighbour's id, and its content. Concurrent inserts after the same element keep a deterministic order everywhere, and a delete leaves a tombstone rather than breaking the anchors around it, see [realtime](#/realtime) for the transport and [distributed](#/distributed) for replication.

```mermaid
sequenceDiagram
  participant A as replica A
  participant B as replica B
  A->>B: insert x anchored at n1
  B->>A: insert y anchored at n1
  B->>B: merge sees x and y
  A->>A: merge sees x and y
  Note over A,B: same order at both replicas
```

<div class="deep">

### Deep dive: why the merge works
Merge must be commutative — a merged with b equals b merged with a; associative — grouping does not matter, so batches merge in any arrival order; and idempotent — merging a state with itself changes nothing, so sync retries are harmless. Those three properties make states a join semilattice: any order of merging the same edits ends in the same state, with no leader and no consensus, see [consensus](#/consensus) for what coordination would otherwise cost.

The catch is what plain LWW hides. A register compared by wall clock is commutative but breaks causality — a stale offline write can beat a newer one. Comparing the full version vector, the causal context, restores order for causally related writes; only truly concurrent writes still need a policy, and that policy should surface, not silently drop.
</div>

## Presence and element identity
Presence — cursors, selections, who is online — is ephemeral awareness, not document state. Broadcast it, expire it within seconds, and never write it into the log, or one participant's stale cursor becomes a merge problem.

Element identity must be assigned at creation, typically replica id plus a counter, and never derived from index. Indexes shift under concurrent inserts; an element referenced by index can point at a stranger after a merge, while an id-anchored element survives every interleaving, see [time](#/time) for how clocks fit into the tiebreaks.

## Persistence and sync
Store the operation log per document, snapshot merged state periodically, and track per-replica version vectors so a replica asks only for what it has not seen. Sync runs state-based over batched deltas rather than one message per keystroke, see [storage](#/storage) for the log underneath.

Tombstone GC is the subtle part: a tombstone may be dropped only once every replica has observed it, which the version vectors tell you. GC earlier and a late-arriving replica resurrects deleted text. Set the GC threshold from the slowest replica you serve, not the average one.

## When a version check beats a CRDT
Single-owner documents, config files, and fields only one writer touches at a time do not need merge machinery. Optimistic concurrency with If-Match and an ETag, or a version column with compare-and-swap, detects the conflict and lets a human choose — honest and cheap. A CRDT pays for itself when edits are concurrent, granular, and worth merging automatically: shared notes, whiteboards, collaborative budgets. Not when last write wins is what the users meant, see [cqrs](#/cqrs) for the event-log cousin of this design.

## Numbers to remember
| Quantity | Value | Note |
|---|---|---|
| Metadata per text edit | roughly 10–30 bytes per character | Illustrative, varies by library |
| Presence expiry | 5–30 seconds | Ephemeral, never persisted |
| Tombstone GC threshold | Slowest replica's watermark | Earlier means resurrection |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Offline-first mobile notes | Local-first CRDT document | Metadata overhead |
| Multiplayer canvas | Sequence CRDT plus presence | Complexity |
| Shared shopping carts | OR-set merge | Add-wins surprises |
| Shared config files | ETag compare-and-swap | Manual conflict UX |


## Dojo card
- **Mental model:** Merge must be commutative, associative and idempotent; then edit order does not matter.
- **Estimation rule:** Budget 10–30 bytes of metadata per character edit, so a heavily edited 100 KB document carries megabytes — snapshot and GC.
- **Trade-off:** Automatic convergence vs metadata size and GC discipline.
- **Illustrative failure and fix:** An offline replica's stale write beat a newer edit under wall-clock LWW. Compare causal context, not clocks.
