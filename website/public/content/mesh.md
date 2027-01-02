# Service mesh and internal traffic

> A mesh moves retries, mTLS and telemetry out of every codebase and into a proxy fleet — and charges two extra hops for the privilege.

## The problem it solves
Every service reimplements the same plumbing: retries with backoff, timeouts, TLS, metrics, trace headers. Twelve teams write twelve versions, and the fleet's real behavior is whatever the worst version does. A library centralises the fix per language; a mesh centralises it per fleet, across every language at once, and the policy applies to services that were deployed before anyone agreed on the library.

The cost shows up quietly: one service times out at 30 seconds, its caller retries without jitter, and a slow database becomes a fleet-wide retry storm. The mesh exists so that fix is written once, in one place, and lands everywhere on the next deploy.

## The sidecar pattern
Each pod gets a proxy beside the app container. The app sends traffic to localhost; the sidecar forwards it over the network, wrapped in mutual TLS. Identity comes from certificates issued per workload and rotated without restarts, so a workload's certificate is its name, and policy can say frontend may call payments and nothing else — enforced in the proxy before the request reaches the application, see [auth](#/auth) and [security](#/security).

```mermaid
flowchart LR
  subgraph PodA[Pod A]
    AppA[App container] -->|localhost| SA[Sidecar proxy]
  end
  subgraph PodB[Pod B]
    SB[Sidecar proxy] -->|localhost| AppB[App container]
  end
  SA -->|mutual TLS over network| SB
```

## What it buys, what it costs
| You get | You pay |
|---|---|
| Canary traffic splitting without code | 1 to 3 ms added latency per hop pair |
| Retries and outlier ejection, fleet-wide | About 50 MB of memory per sidecar |
| mTLS everywhere with no code changes | A proxy fleet and control plane to run |
| Uniform metrics, logs and traces | Config complexity that can misroute |
| Zone failover without DNS surgery | Startup cost on every pod |
| Default deny between workloads | Onboarding and trust setup |

The costs are why adoption is a decision, not a default: two extra hops per call, memory on every pod, and a control plane that is itself a service you operate, see [platform](#/platform).

<div class="deep">

### Deep dive: retries and outlier ejection in the proxy
Retries in a mesh are fleet policy, which makes them dangerous at fleet scale: a thousand callers each retrying three times turn one slow dependency into a tenfold traffic spike. Constrain them: cap retries with a budget, for example extra attempts no more than 10% of baseline load, with exponential backoff and jitter, and never retry non-idempotent calls unless the protocol makes replay safe. Outlier ejection complements retries: when a pod returns a run of consecutive errors, the proxy ejects it from load balancing for an interval, with a cap on the ejected fraction so one bad deploy cannot eject the whole pool. Tune both from telemetry, not defaults, see [observability](#/observability).
</div>

## Ambient and sidecar-less meshes
Newer designs drop the per-pod sidecar: a node-level proxy handles mTLS for every pod on the node, and optional waypoint proxies attach only where layer-7 policy is needed. The win is less per-pod overhead and upgrades that do not restart application pods; the cost is newer machinery with fewer battle scars. The trade shape does not change: something still runs the proxy, and someone still debugs it.

Sidecar upgrades are the classic pain: thousands of proxies to roll, each restart touching its own pod. Ambient moves that cost to node-level components, upgraded like node agents rather than like the fleet.

## When to skip a mesh
Under a dozen services, one language, a simple topology: a good RPC library plus a gateway at the edge does the job for a fraction of the operating cost, see [gateway](#/gateway). A mesh earns its keep with hundreds of services, many languages, a compliance mandate for mTLS everywhere, or a history of teams shipping broken retry logic. Adopt for a fleet-wide requirement, never for one service that could use a library.

## Numbers to remember
| Number | Meaning |
|---|---|
| 1 to 3 ms | Added latency per hop pair |
| About 50 MB | Memory per sidecar, every pod |
| Two | Extra hops per call |
| About 10% | Retry budget cap over baseline load |
| 30 seconds | Typical outlier ejection base window |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Compliance demands mTLS | Mesh with workload certificates | Sidecar overhead |
| Canary deploys across 200 services | Mesh traffic splitting | Config sprawl |
| One team, five services | RPC library and edge gateway | No fleet-wide policy |
| Legacy services, no code changes | Sidecar absorbs TLS and retries | Harder debugging |
| Multi-cluster federation | Mesh trust domains and DNS | Certificate trust setup |
| Gradual zero-trust rollout | Default deny policy per namespace | Onboarding effort |


## Dojo card
- **Mental model:** Reliability and security plumbing moves from application code to infrastructure.
- **Estimation rule:** 1 to 3 ms and about 50 MB per sidecar, times every pod.
- **Trade-off:** Fleet-wide uniformity vs per-hop latency and operating cost.
- **Illustrative failure and fix:** The mesh retried non-idempotent POSTs into triple orders. Retry budgets and idempotency-aware policy.
