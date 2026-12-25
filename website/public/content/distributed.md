# Distributed systems
Networks delay and drop messages, clocks disagree and processes pause. A caller that times out cannot know whether the work happened.

## Leader election and fencing
```mermaid
sequenceDiagram
  A->>Lock: acquire
  Lock-->>A: token 33
  Note over A: long pause, lease expires
  B->>Lock: acquire
  Lock-->>B: token 34
  B->>Store: write with 34
  A->>Store: write with 33
  Store-->>A: rejected as stale
```
A lease alone is not enough. The store must check the fencing token.

| Tool | Solves | Use case |
|---|---|---|
| Quorum | Overlapping reads and writes | Replicated key-value store |
| Consensus | One agreed log | Configuration, leader election |
| Logical clocks | Order of causes and effects | Conflict detection |
| CRDT | Merging concurrent edits | Collaborative editing |

**Pitfall:** using wall-clock time to decide which write wins can silently discard newer data.


## Dojo card
- **Mental model:** A timeout means unknown.
- **Estimation rule:** Majority = floor(n/2)+1.
- **Trade-off:** Availability vs agreement.
- **Illustrative failure and fix:** Stale leader overwrote data. Use fencing tokens.
