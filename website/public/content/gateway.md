# API gateways

> The gateway is the front door. Put the chores every request shares there, and nothing else.

## What belongs at the gateway
```mermaid
flowchart LR
  C[Client] --> G[Gateway]
  G --> T[TLS termination]
  T --> A[Authn and rate limits]
  A --> R[Routing]
  R --> S1[Orders]
  R --> S2[Users]
  R --> S3[Search]
```
The shared chores: TLS termination, authentication, per-client and per-tenant rate limits, routing and version routing, request shaping such as trimming oversized bodies, and caching of public GETs. One place, one audit, one policy engine, see [security](#/security).

What does not belong: business rules. Discount logic, eligibility and pricing live in services, or every change to them needs a gateway deploy, and the gateway team becomes a queue for everyone else's features.

<div class="deep">

### Deep dive: blast radius
Everything passes the gateway, so it is the highest-value thing to break. A bad routing table or a memory leak takes down every API at once, not one. Run at least two instances behind a load balancer, canary configuration changes, and keep the routing table small enough to review in one pull request. Config size is blast radius.
</div>

## North-south vs east-west
| Traffic | Tool | Owns |
|---|---|---|
| Client to cluster, north-south | Gateway | TLS, authn, quotas, routing, shaping |
| Service to service, east-west | Service mesh | mTLS, retries, telemetry per hop |

A small fleet can cover east-west with libraries and honest error handling. A mesh earns its cost when dozens of services need uniform mTLS and traffic policy, see [reliability](#/reliability) for retries and timeouts.

## BFF per client
One backend for frontend per client shape: web, mobile, partner. Mobile gets one round trip carrying exactly its fields instead of four calls and dead bytes; the partner API gets stable contracts while internals churn. Each BFF belongs to the team behind its client, which keeps the feedback loop short, see [architecture](#/architecture).

## Canary and weighted routing
The gateway is the natural canary point because all traffic already passes it. Route 5% to the new version, compare error rate and latency, then step up: 5, 25, 100. Header rules let staff opt in before customers, and weighted rules make a percentage rollout a config change, see [delivery](#/delivery).

## Caching and tenant context
Cache public GET responses with a short TTL keyed by path and the headers that matter. Never let one user's authorised response be served to another: vary on the user or skip the cache. Catalogue pages cache well, dashboards do not.

Resolve the tenant from hostname or token once at the gateway, inject it as a header, and rate limit per tenant, see [multitenancy](#/multitenancy). Services then read one consistent context instead of re-parsing tokens, and per-tenant limits are enforced in one place.

## Federation and when it is overkill
A federated GraphQL router composes one graph over many services: each service owns its fields, the router stitches and fans out. It replaces hand-written aggregation in the BFF, at the cost of resolver fan-out you must watch like any N+1 query.

Three services, one team, no external consumers: a gateway adds a hop, a failure point and an artefact to operate for little gain. Add one when cross-cutting rules start duplicating across teams, or when the number and shape of clients multiply.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Public API with quotas | Gateway with per-key limits | Gateway capacity |
| Legacy and new behind one domain | Path-based routing at the gateway | Routing table drift |
| Mobile on poor networks | BFF that aggregates calls | One more service |
| Per-customer throttling | Tenant-aware rate limits at entry | Fairness tuning |


## Dojo card
- **Mental model:** Shared chores at the door, business rules inside.
- **Estimation rule:** One extra hop, about 1 to 2 ms, in front of every call.
- **Trade-off:** One policy point vs one failure point.
- **Illustrative failure and fix:** One bad config deploy downed all APIs. Two instances, canary the config, keep it reviewable.
