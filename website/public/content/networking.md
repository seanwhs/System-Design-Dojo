# Networking and APIs
A request resolves a name (DNS), opens a connection (TCP or QUIC), secures it (TLS), then speaks HTTP. Each step adds delay, so reuse connections.
```mermaid
sequenceDiagram
  Browser->>DNS: where is shop.example?
  DNS-->>Browser: IP address
  Browser->>Edge: connect and TLS
  Edge->>API: GET /products
  API-->>Edge: 200 JSON
  Edge-->>Browser: response
```
| Style | Good for | Watch out |
|---|---|---|
| REST | Public, cacheable resources | Over-fetching |
| gRPC | Typed internal calls, streams | Browser support needs a proxy |
| GraphQL | Varied client views | Expensive queries |
| Webhooks | Notifying other systems | Retries and signatures |

**API gateway:** one entry point for authentication, quotas and routing. Keep business rules out of it.
**Example:** `GET /orders?after=abc&limit=20` with a cursor stays stable while new orders arrive.
**Pitfall:** `GET` must not change data, because clients and crawlers may repeat it.


## Dojo card
- **Mental model:** Every hop adds delay and can fail.
- **Estimation rule:** Round trips x distance sets the latency floor.
- **Trade-off:** Chatty flexibility vs fewer calls.
- **Illustrative failure and fix:** New connection per request exhausted ports. Pool connections.
