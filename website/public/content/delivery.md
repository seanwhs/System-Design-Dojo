# Cloud and delivery
```mermaid
flowchart LR
  Commit --> CI[Test and build] --> Artifact[(Immutable image)] --> Staging --> Canary --> Prod
  Canary -.bad metrics.-> Rollback
```
| Release | Benefit | Cost |
|---|---|---|
| Rolling | Little extra capacity | Mixed versions |
| Blue-green | Fast switch back | Double capacity |
| Canary | Small blast radius | Needs good metrics |
| Feature flag | Release apart from deploy | Flag clean-up |

**Containers** package the app, an orchestrator keeps the wanted number running, and **infrastructure as code** makes changes reviewable.
**Readiness** says "send traffic". **Liveness** says "restart me".
**Pitfall:** a code rollback does not undo a destructive database migration.


## Dojo card
- **Mental model:** Small reversible changes.
- **Estimation rule:** Canary exposure = traffic share x duration.
- **Trade-off:** Speed vs confidence.
- **Illustrative failure and fix:** Migration blocked rollback. Expand, then contract.


## Sizing, objectives and failure
- **Size it:** 20 instances replaced 2 at a time, 3 minutes a batch, takes 30 minutes.
- **SLI and example SLO:** change failure rate below an agreed 15%.
- **Failure to rehearse:** a canary passes on low traffic but fails at peak.
- **When not to:** skip canaries when there is too little traffic to judge; use staged checks.
