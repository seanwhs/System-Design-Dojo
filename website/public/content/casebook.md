# Casebook
## Why designs evolve
| Before | Pressure | After | New cost |
|---|---|---|---|
| Poll the table | Delay and database load | Outbox with change capture | Relay to run, duplicates |
| One database | Read saturation | Read replicas | Replica lag |
| Read replicas | Write saturation | Shards | Cross-shard queries |
| Synchronous email | Slow checkout | Queue and worker | Delayed delivery |
| Prompt with all documents | Cost and limits | Retrieval | Index freshness |

## Tiered drills (45 minutes)
10 minutes scope, 20 core design, 15 deep dive.
| Belt | Task | Artefacts |
|---|---|---|
| White | URL shortener | API and data model |
| Green | Chat | Partition key and backpressure plan |
| Black | Payments in two regions | Failure table, RPO and RTO, decision record |

## Case: multi-region RAG
```mermaid
flowchart LR
  Src[Regional documents] --> P[Regional pipeline] --> I[(Regional index)]
  U[User] --> G[Home-region gateway] --> I --> M[Regional model]
  G --> C[(Cost and audit)]
```
Keep documents, vectors, prompts and logs in the permitted region. Failover must not cross that boundary, so degrade to "unavailable" if necessary. Track freshness and cost per region.

## Case: live telemetry
```mermaid
flowchart LR
  Dev[Devices] --> Edge --> Log[[Partitioned log]] --> Win[Windows] --> TS[(Time series)] --> Alerts
  Log --> Raw[(Object store)]
```
50,000 events/s x 500 B = 25 MB/s, about 2.2 TB a day before replication. Partition by device, buffer at the edge, sample detail under overload but never drop alarms. Canary the collector.

## Common traps
Designing before scoping. Adding parts without a number. Calling a queue "exactly once". Forgetting who operates it.
