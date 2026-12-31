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

# Real incidents
Short summaries for discussion. Read the operator’s own report before relying on details.

## Cloudflare, November 2025
**What happened:** A database permission change made a bot-management feature file grow past what the proxy software expected, causing widespread 5xx errors for hours. An attack was first suspected.
**Lesson:** Check the size and shape of generated config before shipping it everywhere.
**Discuss:** Which file in your system is pushed globally without validation?
**Source:** [Cloudflare postmortem](https://blog.cloudflare.com/18-november-2025-outage/)

## GitHub, October 2018
**What happened:** A 43-second network break led to database primaries moving across the country, with writes on both sides. Service was degraded for over 24 hours.
**Lesson:** Automated failover must respect what the application can tolerate.
**Discuss:** Which would you protect first: availability or consistency?
**Source:** [GitHub analysis](https://github.blog/2018/10/30/oct21-post-incident-analysis/)

## AWS us-east-1, October 2025
**What happened:** A race condition in DynamoDB DNS automation left the regional endpoint with an empty record, and dependent services failed in turn.
**Lesson:** Map hidden dependencies, and give automation a safe manual override.
**Discuss:** What in your design still needs one region?
**Source:** [InfoQ analysis](https://www.infoq.com/news/2025/11/aws-disruption-cloud)

## GitLab, January 2017
**What happened:** An engineer removed data from the wrong database server, and several backup methods turned out not to work. Some data was lost.
**Lesson:** A backup counts only after a restore succeeds.
**Discuss:** When did you last restore one?

## AWS S3, February 2017
**What happened:** A mistyped command removed more servers than intended, forcing key subsystems to restart.
**Lesson:** Tools should limit how much one command can remove.
**Discuss:** Which of your commands lacks a guard rail?

## Cloudflare, July 2019
**What happened:** A firewall rule with a costly regular expression was deployed globally and exhausted CPU.
**Lesson:** Stage configuration changes like code.
**Discuss:** Can you roll back a rule in one step?

## Facebook, October 2021
**What happened:** A backbone configuration change disconnected data centres and withdrew DNS routes, also hampering internal recovery tools.
**Lesson:** Keep recovery access independent of the system it repairs.
**Discuss:** How do you get in when your network is gone?

## Knight Capital, 2012
**What happened:** A deployment missed one server, where old code was reactivated and sent erroneous orders, costing hundreds of millions of dollars.
**Lesson:** Verify every node, remove dead code and have a kill switch.
**Discuss:** Who may stop your system, and how fast?

## CrowdStrike, July 2024
**What happened:** A faulty content update crashed millions of Windows machines, many needing manual recovery.
**Lesson:** Data updates to privileged software need validation and staged rollout.
**Discuss:** Which vendor can change your production without your approval?
