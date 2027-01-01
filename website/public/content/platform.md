# Platforms and Kubernetes

> A platform team exists so that every product team does not rediscover deploys, TLS and autoscaling alone.

## Why a platform exists
A platform team builds golden paths: supported, documented routes for the things every team must do. The test is adoption, not mandate; if teams detour around the path, the path is wrong or the detour is cheaper. Count paved-road usage per quarter and retire paths nobody walks.
| Platform owns | Teams own |
|---|---|
| Cluster upgrades, node pools, quotas | Application manifests and probes |
| Ingress, certificates, network policy | Service dependencies and dashboards |
| Golden-path templates and CI | Configuration values and releases |
| Cost guardrails and policy | Capacity requests and their bills |

## Primitives mapped to jobs
| Primitive | Job | Watch for |
|---|---|---|
| Deployment | Rolling out replicas of a stateless pod | Update strategy and history |
| Service | Stable virtual IP and DNS for pods | Session affinity assumptions |
| Ingress | HTTP routing and TLS from outside | Conflicting path rules |
| ConfigMap and Secret | Config and credentials | Secrets in git or logs |
| HPA | Scaling replica count on load | Scaling on a lagging metric |
| StatefulSet | Stable names and volumes for stateful pods | Not for stateless work |

A request from outside flows through the routing chain, and each primitive answers one question on the way in.
```mermaid
flowchart LR
  Client --> Ing[Ingress] --> Svc[Service] --> P1[Pod one] & P2[Pod two]
```

## Requests and limits
A **request** is what scheduling reserves; a **limit** is the ceiling. Memory past its limit means the kernel kills the container, shown as OOMKilled with exit code 137. CPU past its limit means throttling, which appears as p99 latency while average CPU looks healthy. Set memory request equal to limit so the scheduler trusts memory, and drop CPU limits for latency-sensitive services so short bursts are allowed.

<div class="deep">

### Deep dive: the probe that lies
A readiness probe that only checks the process reports ready while the database pool is dead, so the pod takes traffic and returns 502s. A readiness probe that checks the database turns one database blip into a fleet-wide outage, because every pod goes unready at once and the Service empties. Probe what the pod itself owns, keep dependencies out of probes, and let circuit breakers handle dependencies.
</div>

## Probes
| Probe | Failure means | Typical check |
|---|---|---|
| Startup | Container never got healthy | Give slow boots time before liveness |
| Readiness | Pod removed from Service endpoints | Local health, config loaded |
| Liveness | Container restarted | Stuck states only, never dependencies |
The wrong probe is an outage generator: liveness checking a dependency restarts every pod during a dependency blip, a rolling avalanche with no bad deploy.

## Rolling updates
maxSurge is how many pods above the desired count may exist during a roll; maxUnavailable is how many may be down. Defaults of 25% and 25% mean a 4-replica Deployment rolls one pod at a time with 1 extra. With 2 replicas the same defaults round up to 1 surge and 1 unavailable, briefly halving capacity, so tune both for small fleets. Rolls only protect endpoints when readiness probes are correct.

## Nodes, pools and bin packing
Split nodes into pools per workload class: latency-sensitive, batch, spot. Bin packing follows requests, so requests set far above real use strand capacity; pods requesting 2 cores and using 0.3 waste about 85% of a pool. Run batch and stateless workers on spot with checkpointing, and keep stateful stores on on-demand nodes, because a spot eviction of a primary is an incident you chose.

## Service mesh costs
A mesh adds a sidecar proxy to every pod: two extra hops per call, about 1 to 3 ms of added latency, roughly 50 MB of memory per sidecar, and a control plane that can fail. The payoff is uniform mTLS, retries and telemetry without application code. Adopt it for a fleet-wide security requirement, not for one service that could use a library.

## Environments and promotion
Keep dev, staging and production the same shape at different sizes: same images, same manifest templates, different configuration. Promote artefacts, never rebuilds, so the binary tested in staging is byte-identical to the one in production. Gate promotion on staging checks and keep environments short-lived where possible, so parity does not drift into folklore. See [delivery](#/delivery) for release patterns and [reliability](#/reliability) for what happens when gates fail.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Nightly batch jobs | Spot pool with checkpointing | Interruptions to handle |
| Ten teams, one cluster | Namespaces, quotas, network policy | Noisy neighbours remain |
| Pods restart every 5 minutes | Fix the liveness probe and memory headroom | Not a code bug first |
| Fleet-wide mTLS mandate | Service mesh or gateway termination | Sidecar overhead |

## Dojo card
- **Mental model:** The platform is a product; golden paths are its features.
- **Estimation rule:** Wasted capacity = requests minus real use, summed over pods.
- **Trade-off:** Uniformity vs team autonomy.
- **Illustrative failure and fix:** Liveness probed a dependency and a blip restarted the fleet. Probe local state only.
