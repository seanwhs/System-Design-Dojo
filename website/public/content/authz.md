# Authorization at scale

> Authentication proves who you are once. Authorization decides what you may do on every request, and at scale the decision becomes its own system.

## AuthN vs authZ, one last time
[Authentication](#/auth) proves identity; authorization decides access, per request, per object. A valid token answers nothing about a specific resource, so the decision point matters more than the login: most authorization breaches are authenticated calls that skipped an object-level check on a guessed ID.

## RBAC and the role explosion
Role-based access control grants permissions to roles and roles to users: viewer, editor, admin. It fits stable job functions and audits well — list who holds admin, done. It breaks when conditions creep in: editor for project A, viewer except finance, admin for one region. Each condition becomes a new role, and five years on you have hundreds of roles, most without an owner, and one nobody dares delete because something unknown still depends on it. The smell is a new requirement that creates a new role instead of a new grant.

## ABAC and ReBAC
Attribute-based access control decides on attributes instead of role membership: attributes of the user (department, region, clearance), of the object (owner team, classification) and of the environment (time, network, request context). Rules read as sentences — readers see records of their own department — and cover fine conditions without new roles, at the cost of opacity: policies compose, and nobody can eyeball who can currently see what.

Relationship-based access control makes permissions data instead, walked at decision time. Google's Zanzibar model stores relation tuples:

| Tuple | Meaning |
|---|---|
| doc:readme#viewer@user:alice | Alice is a viewer of readme |
| doc:readme#parent@folder:guides | readme lives inside folder guides |
| folder:guides#viewer@user:bob | Bob is a viewer of the folder |

Rewrite rules say editors inherit viewer and rights flow down from parents, so Bob can view readme because the folder says so. A check API answers one question — does user:alice hold viewer on doc:readme — and sharing logic becomes data instead of code stamped into every service. SpiceDB and OpenFGA implement the same shape.

<div class="deep">

### Deep dive: serving checks at scale
The Zanzibar paper reports millions of checks per second with a p50 under 10 ms. The trick is decomposition: one check becomes small subproblems — expand a group, read one relation's tuples, recurse one hop — each cached independently. The hard part is not speed but staleness. A document copied from a source can be readable before the grant that allows reading it has propagated to the check service: the new enemy problem. Zanzibar returns a consistency token, a zookie, on every write, and checks on freshly written objects must be at least that fresh; old copies check against their own snapshot's token. Budget the latency around it: every uncached check is a network round trip, so hot paths cache decisions for seconds and accept that staleness, and only freshly written resources demand strict mode.
</div>

## Policy as code
OPA-style policy engines evaluate declarative rules against structured input, and the payoff is lifecycle: policies live in git, get unit tests and code review, ship through [delivery](#/delivery) like everything else, and one engine serves every service. The trap is the input contract: a policy is only right if the input it evaluates matches what production actually sends. Test policies against recorded real requests, and log the input on every deny so a wrong rule shows itself in the data instead of a support ticket.

## Where to enforce
| Layer | Checks | Example |
|---|---|---|
| Edge | Coarse | Tenant, route, token scope |
| Service | Fine | Roles, business policy rules |
| Object | Always | Owner of this specific record |

Enforce at all three even though it repeats work: the edge keeps load off services, the service enforces business rules, and only the object-level check stops an authenticated caller reading someone else's record by guessing an ID. Deny by default at every layer: a missing rule, a failed policy load and an unreachable permission service all mean no.

```mermaid
flowchart LR
  Req[Request with token] --> Edge[Edge: coarse scope]
  Edge --> Svc[Service: fine policy]
  Svc --> PDP{Policy decision}
  PDP -->|deny| D[403 and audit event]
  PDP -->|allow| Obj[Object-level check]
  Obj --> Rel[(Relation tuples)]
  Obj -->|allow| Data[(Resource)]
```

## Caching, invalidation and audit
Decision caches make latency sane and revocation slow: a 60 second TTL means a revoked admin still works for up to a minute. Tune per case — keep sensitive checks out of the cache, or key decisions on a permission epoch bumped whenever a user's roles change, so revocation is one bump. Never let correctness depend on the cache; it is an optimisation in front of a deny-by-default check.

Log every decision — who, what, allowed or denied, which policy version decided — to tamper-evident storage ([secarch](#/secarch)), and run access reviews on a schedule: owners confirm each grant, stale grants are removed by default, orphaned roles deleted. Reviews catch what code review cannot: the contractor whose account kept production admin for nine months after the project ended.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Drive-style document sharing | ReBAC with parent inheritance | Check latency on deep trees |
| Regional and time-of-day rules | ABAC attributes | Policy opacity |
| Internal admin tools | RBAC plus audit trail | Role sprawl over years |
| Many services, one policy | Central check API, local decision caches | New dependency on hot paths |


## Dojo card
- **Mental model:** Decide centrally, enforce locally, always at the object, deny by default.
- **Estimation rule:** Revocation delay equals decision cache TTL; a 60 second TTL means 60 seconds of stale admin.
- **Trade-off:** Cached check latency vs revocation speed and freshness.
- **Illustrative failure and fix:** Valid tokens read other users' records by guessing IDs. Object-level check on every read.
