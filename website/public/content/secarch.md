# Security architectures
Security architecture places controls so that one failure does not expose everything.

## Defence in depth
```mermaid
flowchart LR
  Net --> Edge[Edge filter] --> ID[Identity] --> App[Authorisation] --> Data[(Encrypted data)]
  App --> Audit[(Audit log)]
```
## Zero trust
Network location grants no trust. Verify each request using identity, device and context, and give least privilege.
```mermaid
sequenceDiagram
  User->>Proxy: request and identity
  Proxy->>Policy: allowed for this device and resource?
  Policy-->>Proxy: allow
  Proxy->>Service: forward over mutual TLS
```
## Access models
| Model | Decides by | Fits |
|---|---|---|
| RBAC | Role | Stable job functions |
| ABAC | Attributes and context | Fine conditions |
| ReBAC | Relationships | Shared documents |

## Segmentation, keys and secrets
Separate public, application and data zones and deny by default. In **envelope encryption**, a data key encrypts records and a managed master key protects the data key. Prefer short-lived credentials.

## Multi-tenant isolation
Shared tables are cheap but depend on every query filtering by tenant. Separate databases isolate more and cost more. Test cross-tenant access.

## Supply chain and response
Pin dependencies, scan them, protect the build and sign artefacts. Keep tamper-resistant logs and rehearse containment.

**Use case:** a clinic system gives doctors access to their own patients, records emergency overrides and reviews them.
**Method:** draw data flows, mark trust boundaries, then check spoofing, tampering, repudiation, disclosure, denial of service and elevation of privilege (STRIDE).


## Dojo card
- **Mental model:** Assume one control fails.
- **Estimation rule:** Blast radius = what one credential reaches.
- **Trade-off:** Friction vs exposure.
- **Illustrative failure and fix:** Shared admin key leaked. Use short-lived scoped identity.
