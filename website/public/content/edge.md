# Edge and clients

> The edge is where your users already are, and the client is the only cache you do not operate.

## What runs at the edge
CDN workers and edge functions run your code within a few tens of milliseconds of users. They do well at header-based routing, auth token checks, rewrites, cookie decisions, A/B assignment and small personalised fragments. They do poorly at anything needing a database round trip per request, long CPU work, or large shared state.

<div class="deep">

### Deep dive: the edge has no memory
Edge functions are cheap because they start fast, and they start fast because they keep almost nothing between invocations. Durable state at the edge means a replicated store with strong consistency questions, which is a distributed systems project, not a feature. Treat the edge as a stateless front door: decide, rewrite, route, then hand off to a region that owns the data.
</div>

## Client cache layers
| Layer | Controlled by | Typical lifetime |
|---|---|---|
| Browser HTTP cache | Cache-Control headers | Minutes to days |
| Service worker | Your JavaScript | App-defined, can serve offline |
| App data cache | Application code | Session or longer |
| CDN | Your TTL rules | Minutes to hours |
Order matters: a service worker can serve responses the CDN has already replaced, so version your URLs or make the worker network-first for anything fresh.

## Offline-first and optimistic UI
An optimistic UI writes locally, renders success immediately, and reconciles with the server later.
```mermaid
sequenceDiagram
  participant LS as Local store
  App->>LS: write now and flag pending
  LS-->>UI: render at once
  App->>API: sync later with idempotency key
  API-->>App: accepted as version 41
  App->>LS: clear pending flag
  Note over App,API: on conflict keep both copies
```
Conflicts need a product decision, not just code: merge additive changes, or keep the server copy and the local copy and let the user choose. Silent last-write-wins deletes someone's work.

## Sync engines
A sync engine keeps a client copy converging with the server: the client pushes an operation log with idempotency keys and pulls changes from a cursor. Push must survive duplication and reordering, and pull must be resumable, so the cursor is the contract. Sync engines turn offline support from per-feature hacks into one mechanism, at the cost of modelling your data as changes rather than requests.

## Push paths
Mobile push travels from your provider to APNs or FCM to the device, and neither guarantees delivery, so critical flows need a pull fallback. Mind the mechanics: tokens rotate and must be pruned when the platform reports them dead, topic broadcasts are throttled, and collapse keys replace older unread messages so five notifications become one. Platforms return 429 with retry advice when you exceed quotas; a re-engagement campaign to 2 million users needs a paced send, not a burst.

## Retry storms and jitter
When your API returns 500s, every client that saw the failure retries, and thousands of simultaneous reconnects arrive as one wave: a 60-second timeout means a million clients can hit the same minute together. Fixes live in the client contract:
- **Exponential backoff:** 1, 2, 4, 8 seconds, capped.
- **Jitter:** add randomness of about plus or minus 20%, so waves spread out.
- **Backoff as an API contract:** return Retry-After and honour it in your SDKs.
Without jitter, a recovering service is killed by its own clients, which is why [resilience](#/resilience) treats the retry budget as a shared resource.

## Config and A/B at the edge
Deliver feature flags and experiments as small versioned JSON, cached hard and invalidated on change. Evaluate assignment at the edge so the same user sees the same variant regardless of region, and log the assignment with the request so results are attributable. Keep the payload small: a 50 KB config fetched on every app start costs more than the feature it gates. See [gateway](#/gateway) for the server side of the same boundary.

## Graceful degradation
Design the client for the degraded day: show stale cached content with a timestamp, queue writes locally, hide features that need the dead dependency, and say what is stale. A news app serving yesterday's front page with a "last updated" note beats a spinner during an outage.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Auth check per request | Edge function verifies the token | Key distribution needed |
| Chat app offline sends | Local queue with idempotency keys | Conflict resolution |
| Breaking news spike | CDN-first with short TTLs | Freshness lag |
| Million-device reconnect | Backoff, jitter, Retry-After | Slower full recovery |
| Experiment rollout | Edge assignment plus cached config | Attribution needs logging |

## Dojo card
- **Mental model:** The client is a cache you do not operate.
- **Estimation rule:** Reconnect wave = clients timing out together.
- **Trade-off:** Local speed vs reconciliation complexity.
- **Illustrative failure and fix:** Recovery was killed by simultaneous retries. Back off with jitter and honour Retry-After.
