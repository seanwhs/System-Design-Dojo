# Cost and capacity
Design includes the bill. Estimate compute, storage, network and third-party calls.

**Worked example:** 5,000 peak requests/s with servers tested at 800 each needs 7 at full load. At a 60% target, run 11, then allow for a zone failure.
```mermaid
flowchart LR
  Measure --> Model[Cost per request] --> Improve --> Verify --> Measure
```
| Lever | Trade-off |
|---|---|
| Cache | Staleness |
| Cold storage tiers | Slower retrieval |
| Spot capacity | Interruptions |
| Smaller model routing | Possible quality loss |

**Pitfall:** optimising a minor cost while cross-region transfer or log volume dominates.


## Dojo card
- **Mental model:** Cost per request.
- **Estimation rule:** Servers = peak / (capacity x target).
- **Trade-off:** Spend vs resilience.
- **Illustrative failure and fix:** Debug logs dominated the bill. Sample and expire.


## Sizing, objectives and failure
- **Size it:** monthly cost = instances x hourly price x 730, plus storage, transfer and API calls.
- **SLI and example SLO:** cost per 1,000 successful requests; stay within 10% of budget.
- **Failure to rehearse:** a logging loop doubles ingestion, so alert on daily spend.
- **When not to:** do not optimise before you can attribute spend.
