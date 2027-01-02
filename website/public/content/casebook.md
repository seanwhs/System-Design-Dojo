# Casebook
## Why designs evolve
| Before | Pressure | After | New cost |
|---|---|---|---|
| Poll the table | Delay and database load | Outbox with change capture | Relay to run, duplicates |
| One database | Read saturation | Read replicas | Replica lag |
| Read replicas | Write saturation | Shards | Cross-shard queries |
| Synchronous email | Slow checkout | Queue and worker | Delayed delivery |
| Prompt with all documents | Cost and limits | Retrieval | Index freshness |
| One config for all sites | A bad value reaches everything | Validated staged rollout | Slower shipping |
| One data centre per region | Fire and power loss | A second site with live copies | Cross-site latency |
| Backups beside the data | Shared fate | Copies in a separate zone | Egress cost |
| Retry on any failure | Retry storms | Backoff, budgets, breakers | Tail latency |
| Fill cache on miss | Stampede at expiry | Coalesced rebuilds | A short stale window |
| One-stop migration | Locks for hours | Expand and contract | Two release cycles |
| One provider for an industry | Concentration risk | Contracts, alternates, drills | Integration cost |
| No manual fallback | Ransomware stops the business | A documented degraded mode | Training and drills |

## Tiered drills (45 minutes)
10 minutes scope, 20 core design, 15 deep dive.
| Belt | Task | Artefacts |
|---|---|---|
| White | URL shortener | API and data model |
| Green | Chat | Partition key and backpressure plan |
| Black | Payments in two regions | Failure table, RPO and RTO, decision record |
| Blue | Multi-tenant RAG platform | Threat model, per-tenant limits, degradation plan |
| Brown | Global config pipeline | Staging plan, rollback drill, blast radius table |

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

## Fastly, June 2021
**What happened:** A valid customer setting change surfaced an unknown software bug, and 85% of the network started returning errors. Disabling the service globally restored most of it in under an hour.
**Lesson:** On a shared platform, one tenant's config can break every tenant.
**Discuss:** How fast can your provider disable a global setting?
**Source:** [Fastly summary](https://www.fastly.com/blog/summary-of-june-8-outage)

## Telegram, January 2021
**What happened:** A major power outage at a data centre in Singapore knocked Telegram offline for several hours across parts of Asia.
**Lesson:** A region served by one building is one power cut away from downtime.
**Discuss:** Which of your regions has no second site?
**Source:** [Straits Times report](https://www.straitstimes.com/tech/power-outage-in-singapore-data-centre-knocks-messaging-app-telegram-offline)

## OVHcloud, March 2021
**What happened:** A fire destroyed the SBG2 data centre in Strasbourg, and some customers lost data and backups kept in the same building. A court later ordered OVHcloud to pay damages for lost backup data.
**Lesson:** A backup in the same building as the data is not a backup.
**Discuss:** What single physical event could destroy your original and your copy together?
**Source:** [Data Center Dynamics report](https://www.datacenterdynamics.com/en/news/ovhcloud-ordered-to-pay-250k-to-two-customers-who-lost-data-in-strasbourg-data-center-fire)

## AWS us-east-1, December 2021
**What happened:** An automated capacity activity caused a connection surge that congested the internal network hosting IAM, monitoring and EC2 APIs, and a years-old backoff bug kept clients retrying. Full recovery took over 7 hours.
**Lesson:** Retry logic without real backoff turns a small event into a storm.
**Discuss:** What happens in your system when one dependency slows by 2 seconds?
**Source:** [AWS summary](https://aws.amazon.com/message/12721)

## Cloudflare, June 2022
**What happened:** A maintenance change disabled 19 data centres, only 4% of sites but about half of all traffic, because the busiest sites carried the load. A workflow bug slowed the fix.
**Lesson:** Count maintenance blast radius in traffic, not in sites.
**Discuss:** Do you rehearse maintenance with a rollback that works?
**Source:** [Cloudflare postmortem](https://blog.cloudflare.com/cloudflare-outage-on-june-21-2022)

## Atlassian, April 2022
**What happened:** A maintenance script matched too broadly and deleted about 400 customer sites, along with the metadata needed to restore them. Some customers waited up to 10 weeks.
**Lesson:** Destructive automation needs a dry run, and restore time is part of the design.
**Discuss:** How long would a full restore of your biggest tenant actually take?
**Source:** [Atlassian post-incident review](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage)

## Change Healthcare, February 2024
**What happened:** Ransomware encrypted systems at the largest US medical claims clearinghouse, halting claims across the industry for weeks and costing billions to recover.
**Lesson:** An industry served by one intermediary has a single point of failure.
**Discuss:** If your platform vanished today, which industries stop with you?
**Source:** [American Hospital Association briefing](https://www.aha.org/change-healthcare-cyberattack-underscores-urgent-need-strengthen-cyber-preparedness-individual-health-care-organizations-and)

## CDK Global, June 2024
**What happened:** Ransomware forced CDK to take its dealer platform offline, and about 15,000 North American dealerships ran on paper for nearly two weeks.
**Lesson:** Recovery plans need a degraded manual mode, not just a faster restore.
**Discuss:** What is your paper-and-pencil procedure when the platform is off?
**Source:** [Reuters explainer](https://www.reuters.com/technology/cybersecurity/blacksuit-hacker-behind-cdk-global-attack-hitting-us-car-dealers-2024-06-27)

## Google Cloud, June 2025
**What happened:** A policy change with blank fields replicated worldwide in seconds and crashed the service that checks API quotas, failing most Google Cloud APIs for about 3 hours. A restart stampede then slowed recovery.
**Lesson:** Globally shared policy data must fail open, and restarts need backoff.
**Discuss:** If your central policy service dies, do your APIs keep working?
**Source:** [Google Cloud incident report](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)

## Cloudflare, February 2026
**What happened:** A change to IP address management withdrew about 1,100 customer IP prefixes from the internet via BGP, taking 25% of BYOIP customers offline for over 6 hours.
**Lesson:** Deletion changes need a dry run and a tested one-step rollback.
**Discuss:** Which automated change could remove your service from the internet?
**Source:** [Cloudflare postmortem](https://blog.cloudflare.com/cloudflare-outage-february-20-2026)

## AWS Kinesis, November 2020
**What happened:** A capacity increase pushed the us-east-1 front-end fleet past an operating-system thread limit. Automated recovery restarted servers into the same broken state, and every AWS service built on Kinesis, including CloudWatch and Cognito, degraded with it.
**Lesson:** A shared dependency needs its own headroom, and automated recovery must not repeat the action that broke the fleet.
**Discuss:** What does your system do if its metrics and logs pipeline is the thing that is down?
**Source:** [AWS post-event summary](https://aws.amazon.com/message/11201)

## Azure West US 2, May 2026
**What happened:** Lightning caused voltage swings that locked out cooling systems across datacentres in two availability zones, and rising heat forced infrastructure offline. The region ran impaired for over 22 hours, the longest major cloud incident of the year.
**Lesson:** Two availability zones sharing one weather event and one utility feed are one zone wearing two names.
**Discuss:** Do your availability zones really fail independently, or do they share power, cooling or network paths?
**Source:** [Azure post-incident review GHRP-84G](https://azure.status.microsoft/en-us/status/history/?trackingid=GHRP-84G)

## Cloudflare 1.1.1.1, January 2026
**What happened:** A memory optimisation in the DNS cache reordered CNAME records in answers, breaking resolution for clients that assumed the documented order. A change that saved memory broke a correctness assumption held by code Cloudflare did not control.
**Lesson:** Any externally visible order, format or timing is an interface; changing it is a breaking change.
**Discuss:** Which of your undocumented behaviours has another team quietly started to depend on?
**Source:** [Cloudflare postmortem](https://blog.cloudflare.com/cname-a-record-order-dns-standards)
