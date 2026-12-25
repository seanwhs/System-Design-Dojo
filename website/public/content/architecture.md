# Architecture styles
An architecture style is a set of rules about where code lives, who owns data and how parts talk. It decides which changes are cheap and which are painful. There is no best style, only a fit for your team, domain and load. Real systems mix several.

Ask four questions first. How many teams must release independently? Which parts need to scale or fail separately? How fresh and consistent must data be? Who will operate this at 3 a.m.?

## Layered
Code is stacked into presentation, business logic and data access, and calls go downward. It is familiar and quick to start. Its weakness is that one feature touches every layer, and business rules leak into controllers or SQL. **Use** for straightforward record-keeping applications, such as a clinic's appointment system. **Avoid** when rules are rich and change often.

## Hexagonal (ports and adapters)
The business core defines **ports**, interfaces for what it needs. **Adapters** implement them for a database, web framework or payment provider. Dependencies point inward, so the core can be tested without any infrastructure.
```mermaid
flowchart LR
  Web[Web adapter] --> P1[Input port] --> Core((Domain core)) --> P2[Output port]
  DB[(Database adapter)] -.implements.-> P2
```
**Example:** a lending rule engine is tested with an in-memory repository. **Cost:** more interfaces and mapping, which is waste for a simple form.

## Modular monolith
One deployable unit with strict internal modules. Each module has a public interface and owns its tables. You keep local transactions, simple debugging and one pipeline, while preparing clean seams. **Failure mode:** modules reading each other's tables, after which the boundaries exist only on diagrams. Enforce them with build rules.

## Microservices
Independently deployable services, each owning one business capability and its data.
```mermaid
flowchart LR
  Client --> GW[Gateway]
  GW --> Cat[Catalogue] --> C[(DB)]
  GW --> Ord[Orders] --> O[(DB)]
  Ord -->|sync| Pay[Payments]
  Ord -->|events| Bus[[Event log]] --> Ship[Shipping]
```
**Gain:** teams release and scale separately, and faults can be contained. **Price:** network failure, eventual consistency, tracing, versioned contracts and many pipelines. A long chain of synchronous calls multiplies latency and unavailability. **Use** when several teams are blocking one another. **Avoid** for a small team still discovering the domain.

## Event-driven
Producers announce facts such as `OrderPlaced` and do not know who listens. Adding loyalty points means adding a consumer, not changing checkout. A **broker** topology lets consumers react on their own. A **mediator** or orchestrator directs the steps, which is easier to follow for long workflows. Plan for duplicates, reordering, schema evolution and a way to replay.

## CQRS and event sourcing
**CQRS** separates the model that changes data from the models that read it. **Event sourcing** stores every change as an event and derives current state. They are independent ideas.
```mermaid
flowchart LR
  Command --> Agg[Aggregate] --> ES[(Event store)]
  ES --> Proj[Projector] --> View[(Read view)] --> Query
```
**Use** for ledgers and audit-heavy domains. **Cost:** rebuilding views, changing old event shapes and deleting personal data all need design.

## Serverless
Functions run on demand and the platform handles servers. It suits spiky, short jobs such as resizing uploads. Watch cold starts, execution limits, database connection exhaustion and cost at steady high load.

## Pipe and filter
Data flows through independent steps: decode, validate, enrich, store. Steps can be tested and scaled separately. Video processing is a natural fit. Passing large data between steps can be expensive.

## Cell-based
Run many complete copies of the stack, each serving a subset of customers.
```mermaid
flowchart TB
  R[Thin router] --> A[Cell A: apps + data]
  R --> B[Cell B: apps + data]
```
A bad release or noisy customer affects one cell. The router and cross-cell reporting become the hard parts.

## Backend for frontend
Give web and mobile their own thin API layer that shapes data for each. It reduces chatty clients, but duplicated business rules will drift.

## The four big styles in detail
### Modular monolith
**How a request flows:** one process receives it, the owning module handles it, and other modules are called through their public interfaces in memory.
```mermaid
flowchart LR
  Req --> App
  subgraph App[One deployment]
    Orders --> Catalogue
    Orders --> Billing
  end
  Orders --> O[(orders schema)]
  Billing --> B[(billing schema)]
```
**Use it** for a new product or one to three teams. **Operate it** with identical copies behind a load balancer. **"Deploys together"** means a small billing fix releases the whole application, so you need fast tests and feature flags. **Warning sign:** release queues form between teams.

### Microservices
**How a request flows:** a gateway routes to a service, which may call others or publish events. Each call needs a timeout, identity and trace ID.
**Use it** when teams need independent release and parts have very different load. **Operate it** with service discovery, automated pipelines, central telemetry and an owner per service. **Data:** no shared tables. Use APIs, events and sagas. **Example:** a streaming company scales video playback separately from billing. **Warning sign:** one feature needs five coordinated releases.

### Event-driven
**How it flows:** a service commits a change and an outbox record, a relay publishes the fact, and consumers act independently.
```mermaid
flowchart LR
  Order[Orders] --> Bus[[OrderPlaced]]
  Bus --> Email
  Bus --> Loyalty
  Bus --> Warehouse
```
**"Harder tracing"** happens because nobody calls the consumers directly. Carry a correlation ID and keep a catalogue of who consumes what. **Use it** for many reactions to one fact. **Avoid it** when the user needs an immediate answer. **Warning sign:** events that are really commands, such as `SendEmailNow`.

### Serverless
**How it flows:** an upload or HTTP call triggers a function, which stores state elsewhere and stops.
```mermaid
flowchart LR
  Upload --> Store[(Object store)] --> Fn[Resize function] --> Out[(Thumbnails)]
  Fn -.failures.-> DLQ[Dead letter queue]
```
**"Spiky, short tasks"** benefit because idle time costs little. Make handlers idempotent, cap concurrency to protect databases and watch platform lock-in.

## Client-server and n-tier
Clients ask and servers answer. Tiers separate presentation, application and data onto different machines, which allows each to be secured and scaled. A typical web shop is three-tier.

## Service-oriented architecture
Larger business services are reused across an enterprise, often through an integration bus. It suits joining many existing systems. A bus stuffed with business rules becomes a bottleneck.

## Microkernel (plug-in)
A small core offers extension points and plug-ins add features. Code editors and tax engines with per-country rules fit. The plug-in contract is hard to change, and third-party plug-ins need sandboxing.

## Peer-to-peer
Nodes both consume and provide. File distribution and some calls use it. Discovery, churn and trust are the problems.

## Space-based
Processing units keep working data in a replicated in-memory grid and persist asynchronously. It suits extreme spikes such as ticket sales. Conflicts and recovery are difficult.

## Sidecar and service mesh
A helper process beside each service handles encryption, retries and telemetry. A mesh manages those helpers centrally. It gives consistency but adds latency and another system to run.

## Comparing them
| Style | Operational effort | Independent scaling | Consistency |
|---|---|---|---|
| Modular monolith | Low | Limited | Easy |
| Microservices | High | Strong | Harder |
| Event-driven | Medium to high | Strong | Eventual |
| Serverless | Platform-managed | Per function | Depends on store |

## Worked decision
A five-person team builds food delivery. Start with a modular monolith: ordering, menu, payment and dispatch modules. Publish events through an outbox. When driver location traffic dwarfs everything else, extract dispatch. Record the reason and the measurement that triggered it.


## Dojo card
- **Mental model:** Boundaries follow change and teams.
- **Estimation rule:** Serial availability multiplies.
- **Trade-off:** Independence vs operations.
- **Illustrative failure and fix:** Services released in lockstep. Version contracts or merge them.
