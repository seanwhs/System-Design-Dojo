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
| Agent in the loop: a model picks the tool call | What bounds each step, and who approves the risky ones? |
| Audit everywhere: 7-year retention | What does every write cost, and what stays queryable cheaply? |
| Offline first: flaky mobile networks | What queues on the device, and who resolves conflicting edits? |
| Zero downtime mandated during migration | How do two schemas coexist, and how do you verify the switch? |
| Peak 100x for 5 minutes | What is pre-provisioned, and what is shed or deferred? |
| One engineer on call | Which services can one person diagnose at 03:00? |

# Competing designs
| Kata | Option A | Option B | Do not pick B when |
|---|---|---|---|
| URL shortener | Cache in front of one database | Sharded key-value store | One database still has headroom |
| Chat | Store then push synchronously | Persist then fan out by log | Small groups and low volume |
| News feed | Read-time merge | Write-time fan-out | Followers are huge and rarely active |
| Ticket booking | Conditional row update | Per-event queue | Contention is low |
| Payments | Synchronous provider call | Outbox and worker | The user must have a final answer now |
| Document assistant | Keyword search | Hybrid retrieval and model | Exact lookup is enough |
| Video streaming | Fixed bitrate ladder for every title | Per-title encoding chosen on upload | The catalogue is small and mostly short clips |
| Matching engine | One ordered book per symbol in memory | A distributed transactional store | Fills must confirm within 100 microseconds |
| Ad serving | Retrieval at request time | Precomputed per-user candidate sets | Campaigns and budgets churn every minute |
| Email sending | One shared IP pool | Dedicated IPs per large sender | Most senders are small and cannot warm an IP |
| Social graph | Relational edges plus an adjacency cache | A graph database for traversals | Most queries are one or two hops at high rate |
| Multiplayer game | Server-authoritative simulation | Client simulation with server validation | Results feed ranked ladders or prizes |
| Game matchmaking | One global skill pool | Regional pools with latency buckets | The population is thin, so regional queues starve |
| Semantic cache | Exact prompts only | Near matches above a similarity threshold | A near miss is worse than a cache miss |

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

# Use case library II
Six katas in full depth, then 22 quick ones. Numbers are assumptions to practise with.

## 22. Video streaming (VOD)
**Scope:** upload, transcode, publish, play. **Targets:** playback starts in under 2 seconds, rebuffering under 1%.
**Numbers:** 1,000 uploads/hour at 2 GB is 2 TB/hour raw. 200M titles at 1 GB with 5 renditions each is 1 PB. 5M concurrent viewers at 2 Mbit/s is 10 Tbit/s of egress.
**API:** `POST /uploads` returns signed URLs; `GET /videos/{id}/manifest`; `GET /videos/{id}/segments/{n}`.
**Data:** `videos(id, owner, status, duration_s)`, `renditions(video_id, bitrate, path)`, `plays(video_id, user_id, position)`.
```mermaid
flowchart LR
  U[Uploader] --> O[(Raw objects)] --> Q[[Transcode jobs]] --> T[Transcoders] --> P[(Renditions)]
  V[Viewer] --> CDN --> M[Manifest service] --> P
  V --> E[(Play events)] --> Rec[Recommendations]
```
**Deep dive:** the bitrate ladder is chosen per title, not one size for all: a talking head needs fewer renditions than a football match. Segments of 2 to 6 seconds let the player switch quality mid-stream. See [delivery](#/delivery).
**Failures:** a transcoder dies, so jobs are leased and retried; only the manifest publish makes a title public.
**Trade-off:** more renditions play smoother but cost encoding CPU and storage.

## 23. Multiplayer game backend
**Scope:** sessions, state sync, matchmaking, persistence. **Targets:** input to display under 100 ms, 30 ticks/s, no double-claimed rewards.
**Numbers:** 2M concurrent players in 10-player matches is 200,000 live sessions; at 30 ticks/s that is 6M state updates/s.
**API:** WebSocket `join {matchId, token}`; clients send inputs at 30 Hz; the server sends snapshots at 20 Hz.
**Data:** match state lives in memory on the session host; `match_events(match_id, seq, tick, payload)` persists; `players(id, rating, rewards)`.
```mermaid
flowchart LR
  C[Clients] <--> GW[Session gateway] --> S[Match simulation]
  MM[Matchmaker] --> Pool[(Waiting pool)] --> S
  S --> Log[[Match event log]] --> Snap[(Snapshots)]
  Log --> AC[Anti-cheat replay] --> Rank[(Ratings)]
```
**Deep dive:** clients predict their own movement and reconcile against each authoritative snapshot, so 80 ms of delay feels instant. Clients send intent only; the server tick decides every hit, pickup and reward. See [realtime](#/realtime).
**Trade-off:** server authority blocks most cheating but costs a fleet of simulation machines.

## 24. Matching engine
**Scope:** accept orders, match by price-time priority, publish fills. **Targets:** decision under 100 microseconds, zero lost orders during market hours.
**Numbers:** 2B orders/day is 23,000/s average with 20x bursts at the open. At 500 B per event, the log is 1 TB/day.
**API:** `NEW ORDER {symbol, side, qty, price, clOrdId}`; fills and rejects come back with a sequence number per session.
**Data:** one in-memory book per symbol; append-only `events(seq, symbol, type, payload)`; snapshot at the close.
```mermaid
flowchart LR
  G[Member gateways] --> Seq[Validating sequencer] --> Book[Book per symbol]
  Book --> Log[[Append-only event log]]
  Log --> MD[Market data publisher]
  Log --> Snap[(End of day snapshot)]
```
**Deep dive:** one single-threaded book per symbol makes matching deterministic and replayable: a crash rebuilds the book by replaying the log to the last sequence number. See [consistency](#/consistency).
**Failures:** a member gateway disconnect must not reorder its orders, so the sequencer holds the session sequence.
**Trade-off:** single-threaded books are simple and ordered, but one hot symbol caps that core.

## 25. Ad serving and attribution
**Scope:** select ads, serve, count events, attribute conversions. **Targets:** decide within 100 ms at p99; daily spend within 5% of budget.
**Numbers:** 100,000 ad requests/s; 5M active ads narrowed to hundreds per user; 1B events/day is about 11,600/s.
**API:** `GET /serve?slot=1&userId=u`; `POST /events {impressionId, type}` with an idempotent impression ID.
**Data:** `campaigns(id, budget, targeting, cpm)`, `impressions(impression_id, campaign_id, user_id, ts)`, `conversions(click_id, value, ts)`.
```mermaid
flowchart LR
  R[Ad request] --> Ret[Candidate retrieval] --> Rank[Budget and CTR ranker] --> Res[Serve]
  Ret --> Cands[(Per-user candidates)]
  Res --> Ev[[Event stream]] --> Agg[Aggregator] --> Bill[(Budgets and attribution)]
```
**Failures:** clicks arrive late and duplicated, so aggregation is idempotent and reconciliation runs nightly against billing. See [pipelines](#/pipelines).
**Trade-off:** fresher candidate sets lift CTR but cost more precompute per user.

## 26. Email sending platform
**Scope:** templated sends, scheduling, suppression, bounce handling. **Targets:** transactional mail delivered in under 5 seconds, marketing within an hour.
**Numbers:** 40M emails/day is about 463/s; bounces and complaints add about 2% feedback events; the complaint rate must stay near 0.1%.
**API:** `POST /send {template, recipient, params}`, `POST /unsubscribe {address}`, inbound webhooks for bounce and complaint events.
**Data:** `messages(id, template, recipient, status)`, `suppression(address, reason, added_at)`.
```mermaid
flowchart LR
  API --> V[Checks and rendering] --> Q[[Queues per class]] --> W[Senders] --> Pool[IP pools] --> ISP[Receivers]
  ISP --> Hook[Feedback webhooks] --> Sup[(Suppression list)]
  W --> Log[(Delivery events)] --> Rep[Reputation dashboard]
```
**Failures:** one tenant's spam poisons a shared IP, so risky classes get isolated pools. New IPs warm over weeks or receivers reject them. See [security](#/security).
**Trade-off:** dedicated IPs protect large senders but starve small ones that cannot warm them.

## 27. Social graph service
**Scope:** follow, unfollow, friend lists, mutuals, degrees of separation. **Targets:** read p99 under 50 ms at 40,000 reads/s.
**Numbers:** 500M users with 300 edges on average is 150B edges; at 16 B per edge in memory that is 2.4 TB across the fleet. Writes are about 5,000/s.
**API:** `POST /follow {targetId}`, `GET /friends/{id}?cursor=`, `GET /mutuals/{a}/{b}`.
**Data:** `edges(owner, target, created_at)` partitioned by owner, plus the reverse list for followers.
```mermaid
flowchart LR
  FW[Follow writes] --> DB[(Edges partitioned by owner)] --> CDC[[Change feed]] --> Cache[(Adjacency cache)]
  Q[Reads] --> Cache
  Q --> Deep[Two-hop queries] --> DB
```
**Deep dive:** most questions are shallow: is A following B, list friends, count mutuals. Cache whole lists for ordinary accounts, page through celebrity lists, and keep the reverse index for follower counts.
**Failures:** a celebrity follow storm lands on one shard, so split large owners. See [partitioning](#/partitioning).
**Trade-off:** a graph database eases deep traversals, but shallow lookups at high rate favour cached lists.

## 28. Core banking ledger: accrual and batch
**Need:** nightly interest on 30M accounts; a 40-minute window means 12,500 accounts/s. **Design:** append-only entries plus a sharded accrual job that writes one dated row per account and resumes where it stopped. **Risk:** a rerun double-credits, so uniqueness on account and date, plus an end-of-run reconciliation.

## 29. Credit scoring
**Need:** score a loan application in under 2 seconds with reasons an auditor can read. **Design:** an online feature store feeding a versioned model that returns reason codes with the score. **Risk:** undocumented feature drift makes past decisions impossible to defend.

## 30. KYC identity verification
**Need:** verify 50,000 sign-ups a day against documents and watchlists. **Design:** risk-tier routing: auto-approve the clear majority, send the rest to human review with SLAs. **Risk:** a provider outage, so queue and fall back to bounded manual checks, never blanket approval.

## 31. Insurance claims pipeline
**Need:** move 500,000 claims a year through intake, assessment, payout and appeal. **Design:** a state machine per claim emitting events for letters, payments and fraud scoring. **Risk:** one stuck state blocks money, so every transition has a timeout and an owner.
```mermaid
stateDiagram-v2
  Intake --> Assessing
  Assessing --> Approved
  Assessing --> Rejected
  Approved --> Paid
  Paid --> Appealed
  Appealed --> Assessing
```

## 32. Telehealth consults
**Need:** 20,000 video consults a day with booking, calls and prescriptions. **Design:** scheduling service, WebRTC media with TURN fallback, e-prescriptions routed to pharmacy partners. **Risk:** a dropped call mid-consult, so rejoin links and clinical notes survive the session.

## 33. Pharmacy e-prescriptions
**Need:** 100,000 prescriptions a day flowing from prescriber to pharmacy, legally binding. **Design:** signed prescription messages through a national gateway with per-item status tracking. **Risk:** duplicate dispensing, so each item is consumable exactly once.

## 34. Hospital OR scheduling
**Need:** fill 40 operating theatres across 12 specialities with utilisation above 75%. **Design:** rule-based slot booking plus a weekly optimiser pass over the elective waiting list. **Risk:** emergencies reshape the day, so reserved emergency slots are re-planned around first.

## 35. Government tax filing
**Need:** 3M returns in the last 24 hours of the deadline, each receipted. **Design:** queue arrivals, validate against per-year rule packs, issue signed receipts idempotently. **Risk:** failure at 23:00 is national news, so shed everything except submission and receipt.

## 36. EV charging network
**Need:** 50,000 chargers start sessions even when the cloud is unreachable. **Design:** chargers cache tariffs and limits locally; sessions reconcile to the cloud on reconnect. **Risk:** offline abuse, so local caps bound energy and duration per session.

## 37. Fleet telematics
**Need:** 500,000 vehicles reporting every 30 seconds, about 17,000 messages/s. **Design:** ingest into a partitioned log by vehicle, downsample for dashboards, keep raw for 30 days. **Risk:** a firmware rollout storms the fleet, so stage it by cohort.

## 38. Parcel routing and last mile
**Need:** 100,000 driver routes rebuilt nightly, with 10% same-day changes. **Design:** a nightly optimiser sets the route; an event feed re-sequences stops for traffic and cancellations. **Risk:** a driver going offline redistributes stops, so reassignment runs in minutes.
```mermaid
flowchart LR
  Opt[Night optimiser] --> App[Driver app resequences]
  Ev[[Traffic and cancellations]] --> App
```

## 39. Warehouse picking
**Need:** 20,000 order lines an hour picked by 300 pickers. **Design:** a pick-task queue batches nearby picks per zone; each scan confirms one step. **Risk:** a stuck task blocks an aisle, so tasks are leased and reassignable.

## 40. Live streaming with chat
**Need:** 500,000 concurrent viewers and 80,000 chat messages/s at a final. **Design:** one fan-out channel per room with server-side throttling and slow mode. **Risk:** spam raids, so rate limits and filtering run before broadcast.
```mermaid
flowchart LR
  Msg[Chat messages] --> F[Throttle and filter] --> Room[[Room channel]] --> V[Viewers]
```

## 41. Podcast platform
**Need:** 100,000 episodes and 5M listens a day with feeds that update on publish. **Design:** RSS-style feeds per show, audio behind a CDN, play events into analytics. **Risk:** a long feed TTL hides new episodes, so purge caches on publish.

## 42. Photo library with face grouping
**Need:** group faces across 400M photos so users can name their people. **Design:** detect, embed and cluster offline, then link clusters to named people with confirmation. **Risk:** wrong groupings break trust and privacy, so clusters stay private and split easily.

## 43. Game matchmaking
**Need:** 200,000 queued players into fair 10-player matches within 90 seconds. **Design:** skill and latency buckets that widen with wait time. **Risk:** thin populations starve regional pools, so widen regions before widening skill bands.

## 44. Agent evaluation platform
**Need:** 200 scenario tests gate every model release, including tool use. **Design:** a versioned scenario set, sandboxed tool doubles, scored runs with recorded model and prompt versions. **Risk:** nondeterminism hides regressions, so compare score distributions, not single runs.

## 45. LLM fine-tune pipeline
**Need:** weekly fine-tunes on 2M labelled examples for under $15,000 a run. **Design:** deduplicated dataset builds, checkpointed training, eval gates before promotion. **Risk:** a silently changed dataset shifts behaviour, so datasets are versioned and hashed.

## 46. Semantic cache service
**Need:** cut LLM spend 30% on 5,000 requests/s of repeated questions. **Design:** embedding lookup with a similarity threshold, scoped by tenant and document version. **Risk:** a near match returns a wrong answer, so critical routes demand exact hits.

## 47. E-signature service
**Need:** 1M signed documents a month with proof of who signed which bytes. **Design:** hash the document version into an audit trail, sign with a certificate, timestamp every event. **Risk:** a tampered template, so templates are versioned and the hash binds the exact bytes.

## 48. Expense approvals
**Need:** 100,000 expense reports a month through policy checks and 3-day approval SLAs. **Design:** a rules engine pre-checks receipts; approvals route by amount and org chart. **Risk:** an approver on holiday stalls the chain, so delegation and reminders fire automatically.

## 49. Support desk with SLA
**Need:** 20,000 tickets a day with first response in 15 minutes for paid plans. **Design:** a router with per-plan deadlines that escalates before breach, over one customer timeline. **Risk:** a mid-flight plan downgrade changes the SLA, so capture the deadline at creation.

# Use case library III
Twelve more katas in full depth. Numbers are assumptions to practise with.

## 50. Distributed job scheduler
**Scope:** submit jobs with schedules, run each due instance exactly once, retry failures, record outcomes.
**Targets:** a job starts within 5 seconds of its due time and never runs twice.
**Numbers:** 2M scheduled jobs, 5,000 due per second at peak. A 30-second lease per batch lets one coordinator cover about 150,000 starts a minute.
**API:** `POST /jobs {cron, task, idempotencyKey}`, `GET /jobs/{id}/runs`, `POST /runs/{id}/heartbeat`.
**Data:** `jobs(id, cron, task, enabled)` and `runs(job_id, due_at, state, worker, lease_until)` with a unique index on job and due time.
```mermaid
flowchart LR
  Sub[Submitter] --> API --> DB[(Jobs and runs)]
  Poll[Shard pollers] --> DB --> Q[[Due runs]] --> W[Workers] --> HB[Heartbeats] --> DB
  W --> F[[Failed runs]] --> DB
```
**Deep dive:** shard jobs by hash and lease each shard to one poller, so claim contention stays local. The unique index on job and due time is what prevents double fires; worker discipline is not. See [scheduling](#/scheduling).
**Failures:** a worker dies mid-run, so its lease expires and another worker claims the run; tasks must be idempotent. Coordinator clock skew moves starts by seconds, so due times compare against one time source. See [time](#/time).
**Trade-off:** pushing work at due time has lower latency, but polling absorbs bursts and restarts without a push fabric.

## 51. Stadium seat booking
**Scope:** browse a seat map, hold seats, pay, release expired holds.
**Targets:** no seat sold twice, even at 2,000 bookings/s.
**Numbers:** 80,000 seats on sale to 2M queued fans, admission throttled to 2,000/s. The full seat state is 80 MB at 1 KB per seat.
**API:** `POST /holds {eventId, seatIds}`, `POST /orders {holdId, paymentKey}`, `DELETE /holds/{id}`.
**Data:** `seats(event_id, seat_id, status, hold_id, expires_at)` partitioned by event; one row per seat.
```mermaid
flowchart LR
  Crowd[Waiting room] --> Adm[Admission control] --> API --> DB[(Seats by event)]
  API --> Pay[Payment provider]
  API --> Map[(Seat map cache)]
```
**Deep dive:** contention is per seat, not per event: a conditional UPDATE that flips status from free to held admits thousands of buyers a second because rows never collide. The cached map only renders the page; the database row decides who wins. See [txns](#/txns).
**Failures:** payment may succeed after the hold expires, so the confirm step re-checks the row and refunds on loss. Expired holds release seats for resale within 10 minutes.
**Trade-off:** holds add friction for slow buyers, but overselling refunds cost more than every expired hold combined.

## 52. Collaborative document editor
**Scope:** concurrent typing, presence, version history, offline edits that merge cleanly.
**Targets:** a keystroke reaches peers in under 100 ms; concurrent edits merge without loss.
**Numbers:** 50,000 live documents, up to 20 editors on the largest. About 200 ops/s per document at 200 B per op, so the op log grows 4 KB/s worst case.
**API:** WebSocket `op {docId, clientSeq, type, pos, text}`; `GET /docs/{id}/ops?after=seq` to catch up.
**Data:** append-only `ops(doc_id, seq, op)`; `snapshots(doc_id, version, state)` every 500 ops.
```mermaid
flowchart LR
  A[Editor A] <--> GW[WebSocket gateway] --> Seq[Op sequencer] --> Log[(Op log)]
  Seq --> Cast[Broadcast to peers] --> B[Editor B]
  Log --> Snap[(Snapshot every 500 ops)]
```
**Deep dive:** one sequencer per document gives a total order; CRDT merge makes concurrent edits deterministic without asking the sequencer. Clients resume from their last seen seq, so a reconnect costs milliseconds, not a full resync. See [crdts](#/crdts).
**Failures:** a client offline for an hour replays ops from its last seq. Permission revoked mid-session drops the socket within 5 seconds and the server rejects any op that still arrives.
**Trade-off:** a CRDT merges offline edits for days but doubles the metadata carried per op.

## 53. Double-entry payments ledger
**Scope:** post transfers, hold funds, query balances, reconcile against banks.
**Targets:** every transaction sums to zero; a balance query returns in under 50 ms.
**Numbers:** 50M transactions/day is about 580/s, 6,000 at peak. At 100 B per entry and 4 entries per transfer, the ledger adds about 7 GB a year.
**API:** `POST /transfers {from, to, amount, key}`; `GET /accounts/{id}/balance`.
**Data:** append-only `entries(txn_id, account, direction, amount_cents, posted_at)`; `accounts(id, currency)`. Debits equal credits in every transaction.
```mermaid
flowchart LR
  Client --> API --> DB[(Append-only entries)]
  API --> Out[[Outbox]] --> Settle[Settlement worker] --> Bank[Bank rails]
  Rec[Reconciler] --> Bank
  Rec --> DB
```
**Deep dive:** balances are a projection over entries, rebuilt or materialised per account; correctness lives in the append-only entries, never in a mutable balance column. Idempotency keys make a repeated transfer post once. See [payments](#/payments).
**Failures:** a crash between the bank debit and the local posting is repaired by reconciliation, not by guessing. A duplicate webhook is deduplicated by key.
**Trade-off:** append-only entries are auditable and crash-safe, but balance queries need a projection to stay fast.

## 54. Feature-flag service
**Scope:** create flags, target by user or percentage, evaluate in-process, kill any flag instantly.
**Targets:** evaluation under 5 ms with no network hop; a change live fleet-wide in 10 seconds.
**Numbers:** 200 flags with 5,000 targeting rules; a compiled snapshot is 2 MB, so 100,000 processes hold copies at 20 GB total.
**API:** `PUT /flags/{key}`; evaluation normally runs inside the SDK, with `GET /flags/{key}/evaluate?user=u` as the fallback.
**Data:** `flags(key, state, rules, version)` and `audits(flag, actor, old_state, new_state)`.
```mermaid
flowchart LR
  Dev[Console] --> API --> DB[(Flags and audit)]
  API --> B[Snapshot builder] --> Sign[Version and sign]
  Sign --> Dist[Config distribution] --> SDK[SDKs in services]
```
**Deep dive:** evaluation runs in the SDK from a versioned snapshot, so the flag service being down never blocks a deploy or a rollout. The service only publishes snapshots and audits who changed what.
**Failures:** a bad rule locks every user out, so each flag carries a kill switch that forces it off without a deploy. A stale snapshot is bounded by the 10-second poll.
**Trade-off:** eventual propagation is fast and cheap; waiting for every process to confirm a change costs more than any rollout saves.

## 55. Central rate-limiter service
**Scope:** enforce quotas per key across the fleet, return decisions and headers, survive its own outage.
**Targets:** a decision in under 10 ms at p99; services keep serving if the limiter dies.
**Numbers:** 500,000 decisions/s across 20,000 client connections. 1M keys at 200 B is 200 MB, so the whole quota set fits in memory.
**API:** `POST /check {key, cost}` for exact checks; clients normally lease budget in bulk over gRPC.
**Data:** `quotas(key, window, limit, remaining)` in a replicated in-memory store.
```mermaid
flowchart LR
  Svc[Services] --> Stub[Leased budget stub] --> Core[(Quota core)]
  Core --> Rep[Replicas]
  Core --> Trim[Reconcile overspend]
```
**Deep dive:** an exact central check adds a network hop to every request, so clients lease a slice of quota and renew as it drains; the core stays the source of truth and trims overspend at reconciliation. See [ratelimit](#/ratelimit).
**Failures:** a core outage leaves clients on their leased budgets until expiry; payments fail closed, reads fail open. A hot key that burns budget early is bounded per client.
**Trade-off:** leased budgets admit short bursts past the global limit; exact checks are accurate and add latency to every call.

## 56. Live sports scoreboard
**Scope:** ingest match events, publish score and stats, handle corrections and replays.
**Targets:** provider event to viewer in under 2 seconds; 5M concurrent viewers of one final.
**Numbers:** 500 concurrent matches, 100 events per match. A full page push to 5M viewers is 10 GB, so clients receive sequence diffs of about 200 B instead.
**API:** WebSocket `subscribe {matchId}`; `GET /matches/{id}?v=seq` for state at a version; the provider posts `POST /events` with its own event ids.
**Data:** `match_events(match_id, seq, type, payload)`; latest state cached per match.
```mermaid
flowchart LR
  Src[Match provider] --> Ing[Ingest and validate] --> Log[[Event log]] --> St[State builder] --> Pub[Pub sub]
  Pub --> GW[Gateways] --> V[Viewers]
  GW --> Rp[Resume from seq] --> Log
```
**Deep dive:** viewers subscribe to diffs: the state builder emits one delta per seq, so a goal costs 200 B, not a page rebuild. Clients resuming from a seq replay missed deltas from the log. See [realtime](#/realtime).
**Failures:** a correction arrives after publication, so a new seq supersedes the state and clients re-render the affected rows. A provider outage holds the last state with a staleness badge rather than guessing.
**Trade-off:** push is instant but reconnect storms demand gateways that resume from a sequence number instead of resubscribing everyone.

## 57. Distributed cron
**Scope:** run schedules across many servers exactly once per due time, with handover on failure.
**Targets:** fire within 30 seconds of schedule; the loss of any node loses nothing.
**Numbers:** 100,000 schedules, 10,000 fires per minute at peak, which is about 170 enqueue operations/s.
**API:** `POST /schedules {cron, target}`; each fire enqueues one message carrying the schedule id and fire time.
**Data:** `schedules(id, cron, next_fire, owner)` with a time-bucketed index on next_fire.
```mermaid
flowchart LR
  API --> DB[(Schedules by next fire)]
  LB[Leader per minute bucket] --> DB --> Q[[Fire queue]] --> W[Executors] --> St[(Run status)]
  DB --> Bk[Backfill missed buckets] --> Q
```
**Deep dive:** bucket schedules by minute and elect one owner per bucket with a lease; fires deduplicate on schedule id plus fire time, so a leader that dies after firing but before recording still produces one run. See [scheduling](#/scheduling).
**Failures:** a leader dies mid-bucket, so the lease expires and a standby re-fires the bucket; executors deduplicate by key. Clock drift between nodes moves fires by seconds, which most schedules accept.
**Trade-off:** one scheduler is simple and exact; buckets buy survival and scale at the cost of handover logic.

## 58. Autocomplete and typeahead
**Scope:** suggest completions per prefix, rank by recent popularity, filter unsafe terms.
**Targets:** p99 under 50 ms; a trending term appears within 15 minutes.
**Numbers:** 40,000 suggest calls/s at peak. The index keeps the top 50 terms for each of 100M prefixes at about 300 B, which is 30 GB of memory across shards.
**API:** `GET /suggest?q=&user=u` returning 5 suggestions under 1 KB.
**Data:** `prefix_index(prefix, top_terms)` rebuilt from a rolling 7-day query log; a blocklist checked at serve time.
```mermaid
flowchart LR
  Log[[Query logs]] --> Agg[Seven day window] --> B[Index builder] --> Idx[(Prefix shards)]
  U[User] --> S[Suggest API] --> Idx
  BL[(Blocklist)] --> S
```
**Deep dive:** sharding by prefix hash spreads the read load evenly, and capping at 50 terms per prefix bounds the index no matter how many queries arrive. Edge caches per prefix absorb repeat typing. See [caching](#/caching).
**Failures:** a trend surfaces an unsafe term, so the blocklist applies at serve time within seconds, not at the next build. A shard failure serves partial suggestions rather than none.
**Trade-off:** a streaming index is fresh but costs pipeline infrastructure; a nightly rebuild costs a day of staleness.

## 59. Notification service
**Scope:** one API for email, SMS and push with preferences, deduplication, quiet hours and retries.
**Targets:** a one-time passcode delivers in under 10 seconds; marketing within an hour, never blocking the passcode.
**Numbers:** 30M notifications/day with 15% passcodes; one campaign bursts 2M emails, so queues are per urgency class, not one line.
**API:** `POST /notify {userId, template, channel, priority}` with an idempotency key; provider webhooks feed status back.
**Data:** `notifications(id, user, channel, state, attempts)` and `preferences(user, channel, enabled, quiet_hours)`.
```mermaid
flowchart LR
  App --> API[Notify API] --> Pref{Urgent?}
  Pref --> Q1[[OTP queue]] --> P1[OTP senders] --> Prov[Providers]
  Pref --> Q2[[Bulk queue]] --> P2[Bulk senders] --> Prov
```
**Deep dive:** urgency is a routing decision made before enqueueing, so a 2M-recipient campaign cannot delay a passcode. Preferences and deduplication run once at enqueue, not per provider retry. See [queueing](#/queueing).
**Failures:** a provider outage shifts traffic to the backup and drains later. Three hard bounces suppress the address until the user reconfirms.
**Trade-off:** per-class queues cost more infrastructure, but one shared queue makes a marketing blast the pager's problem.

## 60. Ad-click aggregator
**Scope:** count impressions and clicks per ad per minute, feed billing, archive raw events.
**Targets:** dashboards fresh within 1 minute; billing exact to the event.
**Numbers:** 3B events/day is about 35,000/s; at 500 B each that is 1.5 TB/day raw, while hourly aggregates are 0.1% of it.
**API:** `POST /events {impressionId, type, ts}` accepted idempotently; `GET /stats?ad=&window=`.
**Data:** raw events in object storage partitioned by hour; `clicks_hourly(ad_id, hour, count, spend_cents)` upserted by the aggregator.
```mermaid
flowchart LR
  Ev[[Click events]] --> Ing[Idempotent ingest] --> Log[[Partitioned log]] --> Win[Windowed aggregator] --> Agg[(Hourly aggregates)]
  Log --> Os[(Raw archive)] --> Reb[Nightly recompute] --> Agg
  Agg --> Bill[Billing]
```
**Deep dive:** late and duplicate clicks are the norm, not the exception: ingest is idempotent by impression id, windows close after a 15-minute grace, and billing recomputes nightly from raw. See [pipelines](#/pipelines).
**Failures:** a bot burst inflates counts, so per-ad anomaly checks gate billing before invoices post. A recompute rebuilds any hour from the raw archive.
**Trade-off:** fast approximate counts serve dashboards; exact recomputation serves invoices, and both read one raw log.

## 61. Multi-region secrets service
**Scope:** store, rotate and deliver secrets to services in every region, with grants and audit.
**Targets:** a fetch returns in under 50 ms in region; a change live everywhere within 60 seconds.
**Numbers:** 5,000 secrets and 20,000 services making 500,000 fetches/s, served almost entirely from local sidecar caches. A per-service bundle stays under 1 MB.
**API:** `GET /secrets/{name}` served by the local sidecar; `PUT /secrets/{name}` writes to the writer region only.
**Data:** `secrets(name, version, ciphertext, kms_key)` and `grants(secret, service, env)`.
```mermaid
flowchart LR
  W[Writer region] --> K[KMS envelope] --> L[(Versioned store)] --> Rep[Replication]
  Rep --> R1[Region A replicas] --> S1[Sidecar caches] --> A1[Services]
  Rep --> R2[Region B replicas] --> S2[Sidecar caches] --> A2[Services]
```
**Deep dive:** replication runs one way from the writer region and fetches are by version, so rotation is a publish, not a coordinated swap; revoked versions fail at fetch. See [secarch](#/secarch).
**Failures:** a leaked secret is revoked by publishing a new version; services holding it in memory rotate at their cache TTL or next restart, and the audit log shows every reader of the old version. See [mesh](#/mesh).
**Trade-off:** regional reads in under 50 ms mean accepting up to 60 seconds of cross-region staleness on rotation.
