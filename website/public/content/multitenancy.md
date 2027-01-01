# Multi-tenant platforms

> One platform, many customers, and every bug is now someone else's outage too.

## The isolation spectrum
| Model | Isolation | Cost per tenant | Fits |
|---|---|---|---|
| Pooled tables plus tenant_id | Queries only | Lowest | Thousands of small tenants |
| Schema per tenant | Namespace | Medium | Hundreds, per-tenant migrations |
| Database per tenant | Storage and failure domain | Higher | Regulated or large tenants |
| Dedicated cells | Whole stack | Highest | Enterprise and government |
Pool by default and upgrade demanding tenants. A pooled cluster serving 10,000 tenants costs cents each; database-per-tenant at 5 dollars a month is 50,000 dollars a month for the same crowd.

<div class="deep">

### Deep dive: one missing WHERE tenant_id = ?
The classic breach is a query that forgot the tenant filter: an ORM default scope removed in a refactor, an admin script, a hand-written report. Suddenly every row of the table is reachable. Defences come in layers: row-level security in the database as a second net, the tenant in every index and every test, review for anything hand-written against tenant tables, and an alert when one query returns rows from more than one tenant.
</div>

## Partition keys must name the tenant
In a pooled store the partition or shard key includes the tenant: `tenant:8842:user:317`. This keeps a tenant's rows together for scans and stops one huge tenant from thinning every partition. The reverse problem is real too: one giant tenant whose partition outgrows the rest needs sub-partitioning by entity ID inside the tenant. Omitting the tenant from the key is how cross-tenant scans and cache collisions begin.

## Noisy neighbours
One tenant importing 2 million rows can starve 9,999 quiet ones.
| Control | Mechanism | Number to watch |
|---|---|---|
| Rate limits | Tokens per tenant per endpoint | Rejections per tenant |
| Quotas | Caps on rows, storage, jobs | Tenants at 90% of quota |
| Connection pinning | Reserved pools per tenant class | Pool exhaustion |
| Bulkhead scheduling | Separate queues for heavy work | Queue depth |
Publish the limits in the contract and enforce them at the [gateway](#/gateway), so one tenant's midnight cron job produces a 429, not an incident.

## Caching per tenant
Never share cache keys across tenants: `user:317` must be `tenant:8842:user:317`, or tenant A's data is served to tenant B. Scope invalidation to the tenant prefix and set TTLs per tenant class. A cache shared evenly by 10,000 tenants has a low hit ratio because keys spread thin; caching only the top 100 active tenants often serves most hits at a fraction of the memory.

## Per-tenant encryption
With envelope encryption each tenant holds a data key, and a master key wraps the data keys, so records are encrypted with their own tenant's key. Offboarding becomes crypto-shredding: destroy that tenant's key and every copy, including backups, becomes unreadable ciphertext. Rotation re-wraps keys instead of rewriting rows. See [privacy](#/privacy) for erasure more widely.

## The tenant lifecycle
```mermaid
stateDiagram-v2
  [*] --> Provisioning
  Provisioning --> Active
  Active --> Suspended: unpaid or abuse hold
  Suspended --> Active
  Suspended --> Offboarding
  Active --> Offboarding
  Offboarding --> [*]
```
Provisioning is a workflow, not a ticket: create the tenant record, keys, quotas and audit settings in one idempotent operation. Offboarding exports the data, waits out the agreed retention, then deletes rows and destroys keys. A tenant you cannot fully delete is a compliance incident waiting for a date.

## Enterprise tiers
Enterprise buyers ask in a predictable order: SSO with SAML or OIDC, SCIM user provisioning, exportable audit logs, data residency in named regions, IP allowlists, then contractual uptime. Build these as platform features, not forks: residency is a regional cell chosen at provisioning, and audit is an append-only stream every action already writes.

## Metering and chargeback
Bill on measured usage: emit one usage event per billable call, aggregate into hourly or daily buckets, and price from those tables. 1 million calls an hour is only about 280 metering events per second, small next to the product itself. Keep the raw events so a disputed invoice can be replayed line by line.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| 20,000 free tenants | Pooled tables with quotas | Weakest isolation |
| Hospital customer | Database per tenant plus residency | Highest running cost |
| One tenant is 40% of traffic | Dedicated cell or pinned pools | Uneven economics |
| Per-tenant theming | Config cached under a tenant key | Cache memory grows |
| Enterprise audit demand | Append-only audit stream with export | Retention cost |

## Dojo card
- **Mental model:** Isolation is a dial, not a switch.
- **Estimation rule:** Shared cost per tenant = platform cost / tenant count.
- **Trade-off:** Density vs blast radius.
- **Illustrative failure and fix:** A report leaked rows across tenants. Add row-level security and tenant-scoped tests.
