# Security
Start with a threat model: what is valuable, who might attack, and where trust changes.
```mermaid
sequenceDiagram
  User->>App: open
  App->>Identity: redirect with PKCE challenge
  Identity-->>App: one-time code
  App->>Identity: code and verifier
  Identity-->>App: tokens
  App->>API: access token
  API->>API: check token and object permission
```
| Threat | Defence |
|---|---|
| Stolen password | Multi-factor or passkeys |
| SQL injection | Parameterised queries |
| Cross-site scripting | Output encoding, content security policy |
| Reading another user's record | Per-object authorisation |
| Leaked secret | Vault and rotation |
| Flooding | Edge filtering and rate limits |

**Use case:** in a multi-tenant app, take the tenant from the verified identity, never from a request field alone.
**Pitfall:** hiding a button is not access control.


## Dojo card
- **Mental model:** Authorise every object.
- **Estimation rule:** Guess time = keyspace / attempt rate.
- **Trade-off:** Usability vs assurance.
- **Illustrative failure and fix:** Changed ID exposed records. Check ownership.
