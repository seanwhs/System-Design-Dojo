# Search and data pipelines
## Search
An inverted index maps each word to the documents containing it. Ranking weighs matches, then business signals.
```mermaid
flowchart LR
  DB[(Source)] --> CDC[Change capture] --> Log[[Log]]
  Log --> Indexer --> IDX[(Search index)]
  Log --> ETL[Transform] --> WH[(Warehouse)]
  WH --> BI[Dashboards]
  User --> Query[Query service] --> IDX
```
| Processing | Freshness | Example |
|---|---|---|
| Batch | Hours | Monthly billing |
| Micro-batch | Minutes | Sales dashboard |
| Stream | Seconds | Fraud signals |

**Rules:** keep raw events so you can rebuild, version schemas, and check row counts and totals.
**Use case:** product search updates within seconds, while checkout reads price and stock from the source database.
**Pitfall:** treating the index as the system of record.


## Dojo card
- **Mental model:** Derived data is rebuildable.
- **Estimation rule:** Replay time = events / processing rate.
- **Trade-off:** Latency vs cost.
- **Illustrative failure and fix:** Schema change broke the indexer. Enforce compatibility.


## Sizing, objectives and failure
- **Size it:** replaying 1 billion events at 50,000/s takes about 5.6 hours.
- **SLI and example SLO:** event-to-index lag under 30 s for 99%.
- **Failure to rehearse:** a bad record blocks a partition, so quarantine and replay it.
- **When not to:** do not add streaming when a nightly batch meets the need.
