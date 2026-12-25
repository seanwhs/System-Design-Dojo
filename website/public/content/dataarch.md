# Data architectures
A data architecture decides where data is produced, stored, changed and used, and who is responsible for it. **Operational** systems run the business. **Analytical** systems study it.

## Warehouse, lake and lakehouse
| Style | Holds | Strength | Risk |
|---|---|---|---|
| Warehouse | Modelled tables | Trusted reporting | Slow to add sources |
| Lake | Raw files | Cheap and flexible | Becomes a swamp |
| Lakehouse | Files with table features | One store for BI and ML | Needs table upkeep |

## Medallion layers
```mermaid
flowchart LR
  Src[Sources] --> Br[(Bronze: raw)] --> Si[(Silver: cleaned)] --> Go[(Gold: business ready)] --> BI
```
Keep raw data so later layers can be rebuilt. Example: remove duplicate orders in silver and compute daily revenue in gold.

## Lambda and Kappa
```mermaid
flowchart LR
  E[Events] --> Speed[Stream path] --> Serve[(Serving view)]
  E --> Batch[Batch path] --> Serve
```
**Lambda** runs both paths, so logic is written twice. **Kappa** keeps only the stream and replays the log to recompute.

## Data mesh and data fabric
**Mesh** is organisational: domain teams own data as products, with shared platform and rules. **Fabric** is a technical layer of metadata, catalogue and access across many stores. Mesh without clear owners is only scattered data.

## Operational patterns
Database per service, CQRS read models, change data capture and polyglot persistence each copy data. Name one owner of the truth for every field.

## Governance
Define contracts, lineage, quality checks, retention and deletion. **Use case:** a retailer streams stock changes for the website and batches finance reports overnight.


## Dojo card
- **Mental model:** Raw data lets you rebuild.
- **Estimation rule:** Daily bytes x retention days.
- **Trade-off:** Freshness vs complexity.
- **Illustrative failure and fix:** Two revenue figures. Assign an owner and definition.
