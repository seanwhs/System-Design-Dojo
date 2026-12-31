# Reference architectures
## Event-driven billing
```mermaid
flowchart LR
  Product -->|usage events| Log[[Log]] --> Meter[Deduplicate and aggregate] --> U[(Usage)]
  U --> Rate[Rating: price version] --> Inv[Invoice service] --> L[(Ledger + outbox)]
  L --> Pay[Payment worker] --> Provider
  Provider --> Hook[Webhooks] --> L
  L --> Rec[Reconciliation]
```
**Key decisions:** every event has a unique ID; late events go to an adjustment; invoices record the price version and are never edited, only credited. **Watch:** unbilled event age and reconciliation differences. **Do not use** for a fixed monthly fee that a provider can bill alone.

## RAG and inference gateway
```mermaid
flowchart LR
  User --> GW[Auth and quota] --> Guard[Input checks] --> Cache{Safe cache hit?}
  Cache -->|yes| User
  Cache -->|no| Ret[Permission-filtered retrieval] --> Route[Model router] --> Out[Output checks] --> User
  Route --> Meter[(Tokens and cost)]
```
**Key decisions:** scope cache keys by tenant, permissions, document version and model; a merely similar question can need a different answer, so test semantic caching carefully. **Fallbacks:** smaller model, or search results only. **Watch:** first-token time, groundedness and cost per answer.

## Web and mobile commerce
```mermaid
flowchart LR
  U[Client] --> CDN --> G[API gateway] --> S[Order service] --> DB[(Orders + outbox)] --> Q[[Events]] --> W[Fulfilment and email]
```
**Key decisions:** one owner for orders; cache the catalogue, never the final stock check. **Watch:** checkout success, oldest outbox row. **Do not use when** a modular monolith serves a small team better.

## Real-time collaboration
```mermaid
flowchart LR
  C[Clients] <--> G[WebSocket gateway] --> D[Document session owner] --> L[(Operation log)] --> S[(Snapshots)]
```
**Key decisions:** one sequencer per document; OT or CRDT for concurrent edits; clients resume from a version. **Watch:** reconnect rate, edit propagation delay. **Do not use when** periodic saving is enough.

## Media upload and streaming
```mermaid
flowchart LR
  U[Uploader] --> O[(Raw objects)] --> Q[[Jobs]] --> T[Transcoders] --> P[(Segments)] --> CDN --> V[Viewer]
```
**Key decisions:** upload directly with signed URLs; idempotent jobs; publish only when ready. **Watch:** job age, rebuffering, egress cost. **Do not use when** files are small and rarely viewed.

## Change data capture to analytics
```mermaid
flowchart LR
  A[Services] --> DB[(Operational DB)] --> CDC[Change capture] --> Log[[Log]] --> B[(Raw)] --> T[Clean and model] --> M[(Metrics)]
```
**Key decisions:** schema contracts; replayable raw data; deletion propagates downstream. **Watch:** freshness, rejected records. **Do not use when** a nightly export meets the need.

## Multi-tenant SaaS
```mermaid
flowchart LR
  U[User] --> I[Identity] --> G[Gateway with tenant context] --> S[Services] --> P[(Pooled data)]
  S --> X[(Dedicated tenant data)]
```
**Key decisions:** derive the tenant from the token, not the request body; quotas per tenant. **Watch:** cross-tenant tests, noisy neighbours. **Do not use when** there is only one customer.

## Saga-based order workflow
```mermaid
flowchart LR
  O[Orchestrator] --> I[Reserve stock] --> P[Take payment] --> S[Arrange shipping]
  P -. fails .-> R[Release stock]
```
**Key decisions:** persist each step; every action and compensation is idempotent. **Watch:** stuck workflows, compensation failures. **Do not use when** one local database transaction is possible.

## Observability pipeline
```mermaid
flowchart LR
  A[Services] --> C[Collectors] --> Q[[Buffer]] --> M[(Metrics)]
  Q --> L[(Logs)]
  Q --> T[(Traces)]
  M --> Al[Alerts]
```
**Key decisions:** redact at the collector; sample traces; limit label cardinality. **Watch:** dropped telemetry, cost per service. **Do not use when** a managed default already covers it.

## Governed AI agent
```mermaid
flowchart LR
  U[User] --> A[Agent runtime] --> P{Policy engine} --> T[Scoped tools]
  P --> H[Human approval] --> T
  A --> L[(Trace and audit)]
```
**Key decisions:** policy lives outside the model; short-lived user-scoped credentials; step and spend limits. **Watch:** blocked actions, approvals, cost per task. **Do not use when** the steps are fixed.
