# Storage and indexes
> Choose storage from the questions you will ask of the data.

## Pick a shape
| Store | Good at | Weak at |
|---|---|---|
| Relational | Transactions, joins | Very high write fan-in on one node |
| Key-value | Lookup by key | Ad hoc queries |
| Document | Self-contained records | Cross-document rules |
| Wide-column | Heavy writes by partition | Queries that ignore the partition key |
| Object storage | Large files | In-place edits |

## B-tree or LSM tree
A **B-tree** updates pages in place and gives predictable reads. An **LSM tree** buffers writes in memory, flushes sorted files and merges them later. Writes are cheap, but reads and background compaction cost more.

## Indexes
An index speeds reads and slows writes. In a composite index on (tenant, created_at), filtering by tenant then date works well. Filtering by date alone usually does not. Check the query plan instead of guessing.

## Worked example
2M uploads a day at 3 MB is 6 TB a day. Keep files in object storage and only their metadata in the database.

## Try it
List the three most frequent queries of a chat app, then choose its partition key.

## Dojo card
- **Mental model:** Access patterns pick the store.
- **Estimation rule:** Storage = writes × size × retention × copies.
- **Trade-off:** Read speed vs write cost.
- **Illustrative failure and fix:** A query scans millions of rows. Add an index that matches the filter.
