# Architecture styles
| Style | Choose when | Cost |
|---|---|---|
| Modular monolith | Small team, changing domain | Deploys together |
| Microservices | Teams need independent release | Network failures, operations |
| Event-driven | Many reactions to one fact | Harder tracing |
| Serverless | Spiky, short tasks | Cold starts, platform limits |

## Strangler migration
```mermaid
flowchart LR
  Client --> Router
  Router -->|most routes| Old[Monolith]
  Router -->|billing| New[Billing service] --> DB[(Billing data)]
  Old --> ODB[(Old data)]
```
Move one capability at a time, with its data. Compare results before switching writes.

**Boundaries:** split by business capability, not by technical layer. A service owns its data.
**Use case:** an online shop starts as one application with catalogue, order and payment modules, then extracts payments for isolation.
**Pitfall:** services that must always deploy together form a distributed monolith.
