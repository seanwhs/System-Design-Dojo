# API design and versioning

> An API is a contract with strangers who cannot be recompiled. Compatibility is the design work.

## Resources and status codes
Model nouns as plural resources and keep nesting shallow: /orders, /orders/42/items. Verbs live in HTTP, not in paths. Status codes carry meaning, or clients cannot react to them:

| Code | Means | When |
|---|---|---|
| 201 | Created | Return the new resource and its Location |
| 409 | Conflict | Concurrent edit or duplicate creation |
| 422 | Unprocessable | Validation failed, syntax was fine |
| 429 | Too many requests | With Retry-After, see [ratelimit](#/ratelimit) |
| 503 | Unavailable | Overload, optionally with Retry-After |

A 200 that carries an error object is a lie: every client's error path, monitoring and retry logic keys off the status line. Say what happened, see [gateway](#/gateway) for where these get enforced in transit.

## Pagination: cursor vs offset
| | Offset | Cursor |
|---|---|---|
| Page 10,000 at 100 rows | Walks 1,000,000 rows to return 100 | Index seek, reads 100 |
| Rows inserted meanwhile | Pages shift, rows repeat or vanish | Stable |
| Deep links and bookmarks | Fragile | Encodes position |
| Implementation | LIMIT and OFFSET | WHERE key is greater than last ORDER BY key |

At scale cursor wins everywhere except small admin tables, because offset cost grows linearly with depth while cursor cost stays flat. Cursor pagination needs a stable, unique, ordered key — created_at plus id as tiebreaker — and an opaque cursor token rather than exposed row ids, see [storage](#/storage) for the index it leans on.

## Writes: PUT, PATCH and bulk
PUT replaces a resource wholesale and is naturally idempotent: the tenth call has the same effect as the first. PATCH sends a delta and is not automatically idempotent — a patch that appends repeats its effect on every retry, so prefer set-to-value patches, and give POST an idempotency key, see [idempotency](#/idempotency).

Bulk endpoints take a capped batch — 500 items is a common ceiling — and return per-item results with individual statuses, because a batch that fails atomically on one bad item moves the retry burden onto every client. Two shapes cover most needs: a dedicated batch endpoint, or one request per item behind the scenes with a job id to poll.

## gRPC and GraphQL fits
| | REST | gRPC | GraphQL |
|---|---|---|---|
| Transport | HTTP, JSON | HTTP/2, protobuf | HTTP, one endpoint |
| Response shape | Fixed resources | Fixed RPCs | Client picks fields |
| Overfetch | Common | Rare | Rare |
| Browser calls | Native | Needs a proxy | Native |
| Caching | HTTP caches work | Manual | Mostly manual |
| Fits | Public APIs | Internal east-west traffic | Aggregating many sources |

gRPC for service-to-service traffic with generated stubs and streaming; GraphQL where several teams need to slice one graph without N bespoke endpoints; REST for the public surface, because every tool already speaks it, see [networking](#/networking) and [mesh](#/mesh).

<div class="deep">

### Deep dive: versioning and compatibility
The rules that keep clients alive: never rename a field, never change a field's type, never reuse a field name with a new meaning — old clients still send the old semantics and new servers will trust garbage. Add fields, add endpoints, keep old ones returning the old shapes.

Version only when you cannot stay additive. URL versioning, /v2/orders, is coarse but visible and cache-friendly; header versioning keeps URLs clean and hides the variant from caches and humans; additive-only with no version is the best outcome if you can hold the discipline. Deprecate with dates: announce, add a Sunset header per RFC 8594, dual-run both versions, and log per-client old-version traffic until the stragglers list is empty, then return 410 from the old routes.

```mermaid
flowchart LR
  V2[v2 launched] --> Dual[dual run v1 and v2]
  Dual --> Sunset[v1 responses add Sunset header]
  Sunset --> Log[log per client v1 traffic]
  Log --> Stragglers[chase the stragglers]
  Stragglers --> Off[v1 routes return 410]
```
</div>

## Envelopes and error bodies
One envelope everywhere: data, meta, and an error object carrying a stable machine-readable code, a human message, structured details, and a request id that appears in your logs. RFC 9457 problem details is a good default shape, because tooling already recognises it. The request id in the error body is what turns a support ticket into a five-minute lookup, see [observability](#/observability).

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Mobile clients on poor networks | Cursor pagination plus compression | Server-side query complexity |
| Partner integrations | Long deprecation window with Sunset | Two versions to run |
| Live dashboards | Streaming instead of polling | New failure modes |
| Third-party webhooks | Signed POST with idempotency keys | Replay handling |


## Dojo card
- **Mental model:** Every field you ship is a promise you maintain for years.
- **Estimation rule:** Offset page n reads n times the page size; a cursor page reads exactly one page.
- **Trade-off:** Clean evolving design vs client compatibility.
- **Illustrative failure and fix:** A field was renamed and 40 shipped mobile clients broke. Additive-only changes, and a Sunset window for anything breaking.
