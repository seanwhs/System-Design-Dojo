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
