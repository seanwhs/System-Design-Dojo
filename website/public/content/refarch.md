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

## More reference architectures

Twelve more patterns, same shape: decisions, what to watch, when to walk away.

## IoT telemetry platform
```mermaid
flowchart LR
  D[Devices] --> GW[Regional gateways] --> V[Validate and deduplicate] --> Log[[Partitioned log]]
  Log --> Hot[(Recent store)] --> Dash[Dashboards and alerts]
  Log --> Cold[(Object store)] --> Batch[Batch models]
```
**Key decisions:** per-device credentials; gateways validate and deduplicate at the edge; the log feeds both the hot path and batch. **Watch:** ingest lag, malformed readings, certificate rotation. **Do not use** when there are hundreds of devices and one database suffices.

## Multiplayer game session services
```mermaid
flowchart LR
  MM[Matchmaker] --> H[Session host per match] <--> C[Clients]
  H --> Log[[Match event log]] --> Snap[(Snapshots)]
  Log --> AC[Replay and anti-cheat] --> Rank[(Ratings)]
```
**Key decisions:** one authoritative host per session; clients send inputs only; the event log supports replays and dispute resolution. **Watch:** tick latency, host CPU, reconnect rate. **Do not use when** the game is turn-based and one request per move is enough.

## Live auction service
```mermaid
flowchart LR
  B[Bidders] <--> GW[Gateway] --> AU[Auction engine per lot] --> L[(Bid log)]
  L --> Closer[Closer per lot] --> W[(Winners)]
  GW --> N[Outbid notifications] --> B
```
**Key decisions:** the server clock closes lots; bids record arrival order; anti-snipe extends the window on late bids. **Watch:** clock skew, bid rate near close, payment completion. **Do not use when** fixed-price checkout covers the volume.

## Feature store and online inference
```mermaid
flowchart LR
  E[[Events]] --> T[Shared transforms] --> O[(Offline features)] --> Train[Training]
  T --> On[(Online store)] --> S[Lookup at request time] --> Model --> P[Prediction]
```
**Key decisions:** one transform definition for offline and online so training and serving agree; point-in-time joins stop leakage. **Watch:** feature freshness, training-serving skew, lookup p99. **Do not use** when a few features travel in the request payload.

## Log search platform
```mermaid
flowchart LR
  S[Services] --> C[Collectors] --> R[Route and redact] --> Q[[Buffer]] --> I[Indexers] --> Idx[(Index)] --> QY[Query nodes] --> U[Users]
  Q --> Os[(Object store)] --> I
```
**Key decisions:** redact at the collector; index the hot window only and keep the tail queryable from cheap storage; per-team quotas. **Watch:** dropped lines, index bytes per GB of logs, query fan-out cost. **Do not use** when grep over a day of files is enough.

## Event-sourced commerce with CQRS projections
```mermaid
flowchart LR
  Cmd[Commands] --> V[Validate against the log] --> L[[Event log]] --> P[Projection workers] --> R[(Read models)] --> Q[Queries]
```
**Key decisions:** the log is the only truth; projections are rebuildable; money still moves in a conventional ledger beside the log. **Watch:** projection lag, event schema evolution, rebuild time. **Do not use** for simple CRUD that one transaction covers.

## Active-active multi-region API
```mermaid
flowchart LR
  U[Users] --> Edge[Global edge] --> R1[Region 1] --> D1[(Local data)]
  Edge --> R2[Region 2] --> D2[(Local data)]
  D1 <--> Sync[Conflict-free sync] <--> D2
```
**Key decisions:** each region owns a slice of writes; conflicts merge by deterministic rules; one region still fences global resources. **Watch:** cross-region lag, conflict rate, runbooks that assume a single writer. **Do not use** when one region already meets latency targets.

## Payment orchestration with retries and fallbacks
```mermaid
flowchart LR
  O[Order] --> Orch[Orchestrator] --> Rt{Route} --> P1[Primary provider]
  Rt --> P2[Backup provider]
  P1 --> H[Webhooks] --> Rec[Reconciliation]
  Orch --> Led[(Idempotent ledger)]
```
**Key decisions:** one idempotency key per intent across providers; a timeout means unknown, so query before retry; routes are scored on approval rate, latency and cost. **Fallbacks:** the backup provider, then manual review above a value threshold. **Watch:** approval rate per route, orphaned pending charges. **Do not use** when one provider already meets your targets.

## Streaming media with DRM
```mermaid
flowchart LR
  A[Assets] --> Pack[Packager] --> CDN --> P[Player]
  Pack --> K[(Key store)]
  Lic[Licence service] --> P
  P --> E[(Play events)] --> Enf[Enforcement]
```
**Key decisions:** segments are encrypted with per-title keys; licences are short-lived and bound to the device; downloads carry their own expiry. **Watch:** licence latency, playback failures, credential sharing signals. **Do not use** for user-generated clips where a watermark would do.

## Email pipeline with reputation protection
```mermaid
flowchart LR
  Req[Send requests] --> V[Suppression and template checks] --> Q[[Queues per class]] --> W[Senders] --> Pool[IP pools] --> ISP[Receivers]
  ISP --> Hook[Bounce and complaint webhooks] --> Sup[(Suppression list)]
  W --> M[(Reputation metrics)] --> Alarm[Alerts]
```
**Key decisions:** transactional and bulk traffic never share a queue or an IP; suppression is checked before rendering; new IPs warm over weeks. **Watch:** complaint rate per IP, bounce ratio, queue age per class. **Do not use when** volume is small enough for a managed provider.

## Audit log pipeline with immutable storage
```mermaid
flowchart LR
  S[Services] --> Sign[Sign each event] --> Log[[Append-only log]] --> W[Writer] --> Im[(Write-once store)]
  Im --> QY[Query and export] --> Rep[Compliance reports]
```
**Key decisions:** events are hash-chained so tampering is detectable; retention is enforced by the storage tier, not by delete jobs; queries run on copies. **Watch:** chain verification failures, cost per event, export time. **Do not use** for ordinary application logs that rotate freely.

## Vector search platform for semantic recommendations
```mermaid
flowchart LR
  It[Items] --> Em[Embed] --> Idx[(Vector index)] --> ANN[Nearest neighbours] --> Mix[Merge with filters] --> API
  Ev[[User events]] --> UEm[User embedding] --> ANN
```
**Key decisions:** embeddings are versioned with the model that produced them; hybrid search blends vectors with business filters; a labelled recall set gates index changes. **Watch:** recall at k, index build time, p99 at catalogue size. **Do not use when** a sorted column already ranks well.

## Notification fan-out service
```mermaid
flowchart LR
  Ev[[Events]] --> D[Dedupe and preference check] --> R{Priority}
  R --> Q1[[OTP queue]] --> S1[OTP senders] --> Pr[Providers]
  R --> Q2[[Bulk queue]] --> S2[Bulk senders] --> Pr
```
**Key decisions:** passcodes and bulk mail never share a queue, so a 2M-recipient campaign cannot delay a 10-second passcode; deduplication and preferences run once at enqueue, not per provider retry. **Watch:** queue age per class, bounce rate, provider latency. **Do not use** when a provider's own batching already covers a few hundred messages a day.

## Seat-booking inventory system
```mermaid
flowchart LR
  Q[Waiting room] --> A[Admission control] --> API --> DB[(Seat rows by event)]
  API --> HC[(Seat map cache)]
  API --> P[Payment provider]
```
**Key decisions:** one conditional row update per seat, so 80,000 seats still admit 2,000 bookings/s because rows never collide; holds expire after 10 minutes and the cached map only renders while the row decides. **Watch:** hold expiry rate, payments landing after expiry, admission queue depth. **Do not use** when seats are general admission and a counter with a decrement covers it.

## Distributed scheduler platform
```mermaid
flowchart LR
  UI[Submit API] --> DB[(Jobs and runs)]
  LB[Leader per minute bucket] --> DB
  LB --> Q[[Fire queue]] --> W[Workers] --> HB[Heartbeats] --> DB
```
**Key decisions:** one-minute buckets each leased to one leader; a unique index on job and due time makes double fires impossible; workers heartbeat or lose the run to another worker. **Watch:** lease handover time, runs started late, heartbeat gaps. **Do not use** when one server's crontab already covers the fleet.

## Personalised recommendation service
```mermaid
flowchart LR
  Ev[[User events]] --> Emb[Embedding updates] --> VI[(Vector index)]
  Req[Request] --> F[Candidate filters] --> ANN[Nearest neighbours] --> VI
  ANN --> RR[Reranker] --> API
```
**Key decisions:** retrieve about 500 candidates from the index and rerank to the top 20 within an 80 ms budget; embeddings carry the model version, and cold users fall back to popularity. **Watch:** recall at k on a labelled set, rerank p99, index build lag. **Do not use** when a trending list satisfies most sessions.

## API deprecation dual-run
```mermaid
flowchart LR
  C1[Old clients] --> GW[Gateway] --> V1[v1 service]
  C2[New clients] --> GW --> V2[v2 service]
  V1 --> D[Diff and usage job] --> M[(Divergence dashboard)]
  V2 --> D
```
**Key decisions:** both versions share one core so fixes land once; shadow-diff responses for 30 days before freezing v1, and the gateway reports v1 usage per client so the decommission date is real. **Watch:** per-client v1 share, response divergence, latency difference between versions. **Do not use** when fewer than five callers remain and a spreadsheet already tracks them.

## Collaborative editor sync backend
```mermaid
flowchart LR
  C[Clients] <--> G[WebSocket gateway] --> S[Session sequencer] --> L[(Op log)]
  L --> P[Snapshotter] --> Snap[(Snapshots)]
  L --> M[Presence broadcast] --> C
```
**Key decisions:** one sequencer per document keeps a total order; snapshots every 500 ops bound reconnect replay to milliseconds, and CRDT merge makes concurrent edits deterministic. **Watch:** op log growth per document, reconnect rate, merge latency. **Do not use** when documents have one editor at a time.
