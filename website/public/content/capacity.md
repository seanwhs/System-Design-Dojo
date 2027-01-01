# Capacity planning

> Capacity is a forecast you keep honest with a calendar, not a number you set once.

## From estimate to forecast
An estimate sizes today; a forecast sizes the next quarters. Build it from three parts: the base load, the growth curve and named events. Add seasonality from last year's logs, such as a 3x December for retail, and marketing events, where a launch can bring 10x for a weekend. Keep the loop running, because a forecast ages in months.

```mermaid
flowchart LR
  Measure --> Forecast --> Provision --> Test[Load test] --> Measure
```

<div class="deep">

### Deep dive: growth compounds silently
15% a month feels gentle because each step is small. It is 1.15 to the power 12, about 5.4x in a year, so a cluster at 40% utilisation today is at 100% in about five months. Put the growth line and the provisioned-capacity line on one chart: the crossing date is your procurement deadline, and it arrives earlier than anyone budgets for.
</div>

## Headroom policy
Pick a target maximum utilisation per tier and alert when load crosses it.
| Tier | Target max | Why |
|---|---|---|
| Stateless CPU | 60% | Absorb peaks and a zone loss |
| Memory | 70% | Leave room for spikes and GC |
| Database connections | 70% | Connections are the usual limit |
| Disk | 60% and 6 months free | Compaction and growth need space |
At a 60% target, two spare units in five absorb a 66% traffic surge or one lost zone.

## Saturation signals per tier
Each tier saturates differently, and the first signal to hit is the one that hurts.
| Tier | First signals | Action |
|---|---|---|
| App servers | CPU p95, request queue depth | Autoscale or add instances |
| Database | Replication lag, connections, IOPS | Replicas, move reads to cache |
| Cache | Evictions, falling hit ratio | More nodes, review TTLs |
| Queues | Oldest message age | Scale consumers |
| Storage | IOPS vs provisioned, disk used | Tier or partition data |
Alert on the signal, not the server count: a 40-node fleet at 90% CPU is more urgent than one node at 95%.

## Load testing
- **Shadow traffic:** mirror real production requests to a candidate fleet; it reads but does not write, so results are honest and safe.
- **Synthetic peak:** replay recorded traffic at 2 to 5 times peak with realistic think times.
- **Staging limits:** staging databases and caches are smaller, so treat its absolute numbers with suspicion and compare ratios.
Load test before the growth, not during the outage: a test two weeks before a launch is a plan, and a test during it is theatre.

## Levers and lead times
| Lever | Acts in | Notes |
|---|---|---|
| Autoscaling | Seconds to minutes | Stateless only |
| Cache nodes | Minutes | Adds memory, watch hit ratio |
| Read replicas | Hours to days | Plus catch-up time |
| Bigger database tier | Hours to days, sometimes a failover | Plan a window |
| New region or cell | Weeks | Full build and data transfer |
| Sharding | Months | A migration project |
Buy slow levers ahead of the crossing date and let fast levers absorb the noise.

## Unit economics and buying models
Track cost per 1,000 successful requests and per tenant, then rightsizing becomes arithmetic: 40 servers at 30% CPU costing 2,000 dollars a month can likely run as 20 servers at 60% with the same headroom target. Size to p95, not the mean, or peaks go unserved; do not size everything to p99.9 or fleets bloat. Committed-use terms buy 30 to 60% discounts for 1 to 3 years, so commit on the steady baseline, roughly what runs at 3am, and leave peaks on demand. Spot is 60 to 90% off and can vanish with 30 seconds of notice: use it for stateless workers and checkpointed batch, never for the primary database. See [cost](#/cost) for the full bill view.

## Worked sizing: 50M requests a day
| Step | Number |
|---|---|
| Average | 50M / 86,400, about 580 requests per second |
| Peak | 5x average, about 2,900 per second |
| App servers | 2,900 / 300 per server at 70% target, about 14, so 21 across 3 zones to survive zone loss |
| Cache | 90% hit ratio, so about 290 misses per second reach the database |
| Database | About 290 reads per second and 145 writes per second |
| Storage | 2.5M writes a day at 2 KB, about 5 GB a day |
| Egress | 50M responses at 20 KB, about 1 TB a day |
The arithmetic is the easy part; the value is that each row names the lever that changes it.

## The capacity review
Run a monthly review: forecast versus actual per tier, the crossing date for each resource, and the status of slow levers. Update the forecast after every launch and every marketing commitment, and re-run the load test whenever the architecture changes. See [reliability](#/reliability) for the failure view of the same numbers.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Launch on Monday | Synthetic peak test, fast levers armed | On-call load |
| 3x December every year | Pre-provision from last year plus growth | Paying early |
| Database nearing its ceiling | Move large tenants or shard first | A migration project |
| Logs growing 2x a quarter | Retention and sampling in the forecast | Less history |

## Dojo card
- **Mental model:** Forecast the crossing date, then buy lead time.
- **Estimation rule:** Peak = average x 5 until you know better.
- **Trade-off:** Headroom cost vs incident risk.
- **Illustrative failure and fix:** 15% monthly growth hit the database ceiling in month five. Review capacity monthly and commit early.
