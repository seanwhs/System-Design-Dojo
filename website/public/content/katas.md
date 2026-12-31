# Use cases
Each kata: scope, numbers, contract, design, failures, trade-off. Numbers are assumptions to practise with. Try it yourself before reading on.

## 1. URL shortener
**Scope:** create, redirect, expire, count clicks. **Targets:** redirect p99 under 100 ms, 99.99% available.
**Numbers:** 100M links/month ≈ 40 writes/s; at 100:1, 4,000 reads/s. Five years at 500 B each ≈ 3 TB.
**API:** `POST /links {url, expiresAt}` and `GET /{code}`.
**Data:** `links(code PK, url, owner, created_at, expires_at)`.
```mermaid
flowchart LR
  U[User] --> E[Edge] --> API --> C[(Cache)]
  C -.miss.-> DB[(Links by code)]
  API --> Gen[ID range allocator]
  API --> Q[[Click log]] --> Agg[Aggregator] --> OLAP[(Analytics)]
```
**Deep dive:** each API node leases a block of IDs, so creation needs no global lock. Sequential codes are guessable; use random codes with a uniqueness check if links are sensitive.
**Failures:** if analytics stops, redirects continue. Cache loss needs request coalescing. Screen destinations for abuse.

## 2. Chat
**Scope:** one-to-one and group messages, history, offline delivery.
**Numbers:** 10M daily users × 40 = 400M messages/day ≈ 4,600/s, 23,000 at 5x. At 300 B, 120 GB/day. 1M open sockets at 50,000 each needs 20 gateways plus spare.
**API:** WebSocket `send {conversationId, clientMsgId, body}`; `GET /conversations/{id}/messages?after=seq`.
**Data:** `messages(conversation_id, seq, sender, body)`, partitioned by conversation.
```mermaid
flowchart LR
  A[Sender] <--> G1[Gateway] --> S[Chat service]
  S --> DB[(Messages)]
  S --> P[(Presence registry)]
  S --> Bus[[Fan-out]] --> G2[Gateway] <--> B[Recipient]
  Bus --> Push[Push notifications]
```
```mermaid
sequenceDiagram
  Client->>Server: send with clientMsgId
  Server->>Store: insert unless duplicate
  Server-->>Client: ack with seq
  Note over Client,Server: connection drops
  Client->>Server: fetch after last seq
  Server-->>Client: missed messages
```
**Failures:** a gateway crash causes a reconnect storm, so add jitter. **Trade-off:** per-conversation order is affordable; global order is not needed.

## 3. News feed
**Scope:** post, follow, read a ranked feed. Seconds of staleness are acceptable.
**Numbers:** 20M posts/day ≈ 230/s. At 200 followers on average, 4B feed inserts/day ≈ 46,000/s.
**API:** `POST /posts`, `GET /feed?cursor=`.
**Data:** `posts(id, author, body)`, `follows(follower, followee)`, `feed(user, score, post_id)`.
```mermaid
flowchart TB
  Author --> PostSvc[Post service] --> Posts[(Posts)]
  PostSvc --> Q[[New post events]] --> Fan[Fan-out workers]
  Fan --> Graph[(Follow graph)]
  Fan --> Feed[(Feed cache)]
  Reader --> FeedSvc[Feed service]
  FeedSvc --> Feed & Posts
  FeedSvc --> Rank[Ranker]
```
**Deep dive:** push for ordinary authors, pull for very large ones. Skip inactive followers and build their feed on demand. Cursors avoid duplicates that offsets cause.
**Failures:** if ranking times out, serve newest first. Check blocks and deletions at read time.

## 4. Ticket booking
**Scope:** browse, hold, pay. **Invariant:** one seat, one owner.
**Numbers:** 500,000 people want 20,000 seats. Admit about 500/s to the booking path.
**API:** `POST /holds {seatId}`, `POST /orders {holdId}` with an idempotency key.
**Data:** `seats(event, seat, status, holder, expires_at)`.
```sql
UPDATE seats SET status='held', holder=:user, expires_at=:t
WHERE event=:e AND seat=:s
  AND (status='free' OR (status='held' AND expires_at < now()));
```
One affected row means the hold succeeded.
```mermaid
flowchart LR
  Crowd --> WR[Waiting room] --> API[Booking API] --> DB[(Seat database)]
  API --> Pay[Payment provider]
  API --> Map[(Cached seat map)]
```
**Failures:** payment may succeed after the hold expires. Confirm conditionally, and refund if the seat has gone. The cached map may be stale; the database decides.

## 5. Payments and ledger
**Scope:** charge, refund, reconcile. Correctness outranks latency.
**Numbers:** 1M payments/day ≈ 12/s, 120 at 10x.
**Data:** append-only `entries(txn_id, account, amount)`; entries of each transaction sum to zero.
```mermaid
sequenceDiagram
  Client->>API: pay with key K
  API->>DB: record K as pending
  API->>Provider: charge with key K
  Provider--xAPI: timeout
  Reconciler->>Provider: query status of K
  Provider-->>Reconciler: succeeded
  Reconciler->>DB: mark paid and post entries
```
**Failures:** a timeout means **unknown**, never failed. Verify webhook signatures and deduplicate them. Reconcile daily against provider reports. **Trade-off:** tokenise cards at the provider to shrink compliance scope.

## 6. Enterprise document assistant
**Scope:** answer from internal documents with citations, respecting permissions.
**Numbers:** 1M documents × 10 chunks = 10M vectors; at 1,024 float32 dimensions, about 40 GB before index overhead. 50,000 questions/day at 4,000 input and 500 output tokens = 200M input and 25M output tokens/day.
**Data:** `chunks(id, doc_id, version, acl, text, vector)`.
```mermaid
flowchart TB
  Src[Sources] --> CDC[Change feed] --> Parse --> Embed --> Idx[(Vector and keyword index)]
  User --> API --> Auth[Resolve groups]
  Auth --> Search[Hybrid search with ACL filter] --> Idx
  Search --> Rerank --> Model --> Check[Citation check] --> User
  API --> Log[(Audit and feedback)]
```
**Failures:** deletions and permission changes must reach the index quickly. If nothing relevant is found, say so. If the model is down, return search results.
**Evaluate:** keep a labelled question set and block releases that lower recall or groundedness.

## Sparring questions
- Which design breaks first at 10 times the load?
- Which data can you afford to lose?
- How would you run each in two regions?

# More use cases
## 7. Ride hailing
**Need:** match riders with nearby drivers. **Design:** latest positions in a geospatial index by region; one trip state machine. **Risk:** two riders matched to one driver, so claim the driver atomically.
```mermaid
stateDiagram-v2
  Requested --> Matched
  Matched --> OnTrip
  OnTrip --> Paid
  Requested --> Cancelled
```
## 8. Collaborative editor
**Need:** many people type at once. **Design:** WebSockets, operation log, snapshots, and CRDT or operational transformation to merge. **Risk:** offline edits and permission removal.
## 9. Cloud file sync
**Need:** sync large files. **Design:** split into hashed chunks, upload only missing ones, keep metadata transactional. **Risk:** concurrent edits, so keep both as a conflict copy.
```mermaid
flowchart LR
  Device --> Meta[Metadata API] --> DB[(Versions)]
  Device --> Blob[(Chunk store)]
  Meta --> Notify --> Other[Other devices]
```
## 10. Notification platform
**Need:** email, SMS and push with preferences. **Design:** queue per channel and priority. **Risk:** a marketing blast delaying one-time passcodes, so isolate urgent traffic.
## 11. Web crawler
**Need:** fetch billions of pages politely. **Design:** URL frontier partitioned by host, fetchers, parser, duplicate detection. **Risk:** crawler traps and overloading a site.
## 12. Leaderboard
**Need:** live ranks. **Design:** sorted set for scores, durable event log for rebuilding. **Risk:** cheating, so validate scores on the server.
## 13. Distributed job scheduler
**Need:** run jobs on time. **Design:** due-job index, workers claim with a lease. **Risk:** double execution, so make jobs idempotent.
## 14. Fraud detection
**Need:** decide during checkout. **Design:** streaming features plus rules and a model. **Risk:** model outage, so define a fallback by transaction value.
```mermaid
flowchart LR
  Txn --> Score --> Decision{Allow, review, block}
  Stream[[Events]] --> Features[(Features)] --> Score
```
## 15. Food delivery
**Need:** order, cook, dispatch. **Design:** saga across order, restaurant and payment. **Risk:** restaurant rejects after payment, so refund.
## 16. Metrics platform
**Need:** ingest millions of points. **Design:** buffered ingestion, time-series storage, downsampling. **Risk:** high-cardinality labels.
## 17. Online exam
**Need:** 50,000 start together. **Design:** pre-publish encrypted papers, autosave answers idempotently. **Risk:** clock cheating, so the server owns the deadline.
## 18. Recommendation system
**Need:** personalised items. **Design:** generate candidates offline and online, then rank and filter. **Risk:** new users, so fall back to popular items.
## 19. Retail analytics platform
**Need:** live stock and nightly finance. **Design:** change capture into a log, medallion layers, stream view for stock. **Risk:** two definitions of revenue, so assign an owner.
## 20. Zero-trust staff portal
**Need:** remote access without a trusted network. **Design:** identity-aware proxy, device checks, short sessions. **Risk:** identity outage, so keep an audited emergency account.
## 21. Plug-in invoicing
**Need:** rules per country. **Design:** microkernel with versioned plug-ins. **Risk:** one faulty plug-in, so isolate and test it.

# Constraint mutations
Redo any kata after applying one change, and say what breaks first.
| Mutation | Ask yourself |
|---|---|
| 10x read spike | What is cached, and what is shed? |
| Writes in two regions | Who resolves conflicts? |
| p99 under 100 ms | Which hops can go? |
| Data must stay in one country | Where do backups and logs live? |
| Half the budget | Which guarantee do you relax? |

# Competing designs
| Kata | Option A | Option B | Do not pick B when |
|---|---|---|---|
| URL shortener | Cache in front of one database | Sharded key-value store | One database still has headroom |
| Chat | Store then push synchronously | Persist then fan out by log | Small groups and low volume |
| News feed | Read-time merge | Write-time fan-out | Followers are huge and rarely active |
| Ticket booking | Conditional row update | Per-event queue | Contention is low |
| Payments | Synchronous provider call | Outbox and worker | The user must have a final answer now |
| Document assistant | Keyword search | Hybrid retrieval and model | Exact lookup is enough |

## Design self-check
Did you cover poison messages, hot partitions, schema evolution, idempotency, access control, restore testing and a cost ceiling? Score one point each, out of 7.

## Chat assistant service
**Scope:** streamed replies, history, per-user quotas. **Numbers (assumed):** 20 requests/s, 6 s each, so about 120 in flight.
**Design:** gateway with token limits, cache-aware router, model replicas, history store keyed by conversation.
**Failures:** replica loss mid-stream (retry as a new generation), overload (bounded queue, then reject).
**Trade-off:** long history improves answers but costs tokens and latency. See [LLM serving](#/inference).

## Multi-region checkout
**Scope:** orders survive a region loss. **Targets (assumed):** RTO 5 minutes, RPO near zero for payments.
**Design:** one writer region, standby with replication, idempotency keys, reconciliation against the payment provider.
**Failures:** split brain (fence the old writer), lagging replica (check before promoting).
**Trade-off:** synchronous replication protects orders but slows every write. See [recovery](#/resilience).

## Video on demand
**Scope:** upload, transcode, play. **Numbers (assumed):** 1,000 uploads an hour at 1 GB is 1 TB an hour of raw video.
**Design:** signed uploads, job queue, several bitrates, CDN.
**Failures:** a transcoder dies, so jobs are leased and retried.
**Trade-off:** more renditions play better but cost more storage.

## API rate limiter
**Scope:** limit each key, return 429. **Numbers (assumed):** 100,000 checks/s; 1M keys at 100 B is about 100 MB.
**Design:** token bucket updated atomically in a shared store.
**Failures:** store outage: choose fail open or closed per route.
**Trade-off:** exact global limits add latency.

## Search autocomplete
**Scope:** top suggestions per prefix. **Numbers (assumed):** 10M searches a day at 5 calls each is about 580/s average.
**Design:** precomputed prefix index served from memory, rebuilt from logs.
**Failures:** unsafe or stale suggestions need a fast blocklist.
**Trade-off:** freshness against build cost.

## Flash sale
**Scope:** sell 10,000 items without overselling. **Numbers (assumed):** 500,000 people arrive together.
**Design:** waiting room, atomic stock reservation with expiry, then payment.
**Failures:** abandoned carts release stock; retries reuse one key.
**Trade-off:** fairness queue adds waiting.

## Ad click aggregation
**Scope:** count clicks per ad per minute. **Numbers (assumed):** 1B clicks a day is about 11,600/s average.
**Design:** partitioned log, windowed stream job, raw archive for recompute.
**Failures:** late and duplicate events.
**Trade-off:** quick estimates against reconciled billing figures.

## Digital wallet
**Scope:** transfer money and show balances. **Numbers (assumed):** 5M transfers a day is about 58/s average.
**Design:** double-entry ledger, one transaction per transfer, idempotency key.
**Failures:** a timeout leaves the outcome unknown, so query by key.
**Trade-off:** strict consistency limits cross-shard scale.

## Device firmware rollout
**Scope:** update devices safely. **Numbers (assumed):** 2M devices at 50 MB is 100 TB per release.
**Design:** signed images on a CDN, staged cohorts, automatic halt.
**Failures:** a bad image: keep the previous slot to roll back.
**Trade-off:** slow rollout against slow security fixes.

## Calendar reminders
**Scope:** notify at the chosen time. **Numbers (assumed):** 10M reminders spread over one minute is about 167,000/s.
**Design:** time-bucketed store, sharded schedulers, delivery queue.
**Failures:** scheduler crash: lease buckets and deduplicate sends.
**Trade-off:** precision against cost at popular times.

## Webhook delivery
**Scope:** push events to customer endpoints. **Numbers (assumed):** 50M a day is about 580/s average.
**Design:** per-customer queues, signed payloads, backoff, dead letters.
**Failures:** one slow customer must not block others.
**Trade-off:** ordering reduces parallelism.

## Nearby places search
**Scope:** find places around a point. **Numbers (assumed):** 10M places at 1 KB is about 10 GB.
**Design:** geohash or spatial index, filter then rank, replicate by region.
**Failures:** dense cells are hotspots, so split them.
**Trade-off:** index freshness against write cost.
