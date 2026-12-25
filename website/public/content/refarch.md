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
