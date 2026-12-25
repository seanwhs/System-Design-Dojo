# Real-time systems
| Method | Direction | Good for |
|---|---|---|
| Polling | Client asks | Rare updates |
| Server-sent events | Server to client | Feeds, token streaming |
| WebSocket | Both ways | Chat, games |
| WebRTC | Peer media | Voice and video |

## Ride tracking use case
```mermaid
flowchart LR
  Driver -->|location every few seconds| GW[Gateway] --> Geo[(Geo index)]
  GW --> Log[[Location log]]
  Match[Matcher] --> Geo
  Match --> Push[Push channel] --> Rider
```
**Numbers:** 100,000 drivers sending every 4 s is 25,000 updates per second. Keep only the latest position in the fast store.
**Presence:** expire entries without a heartbeat.
**Pitfall:** every client reconnecting at once. Use backoff with jitter and resume from the last sequence number.


## Dojo card
- **Mental model:** Connections are state.
- **Estimation rule:** Gateways = connections / capacity, plus spare.
- **Trade-off:** Instant vs efficient.
- **Illustrative failure and fix:** Reconnect storm. Backoff with jitter.


## Sizing, objectives and failure
- **Size it:** 200,000 connections x 30 KB is about 6 GB before application state.
- **SLI and example SLO:** messages delivered within 1 s; 99%.
- **Failure to rehearse:** a gateway dies and clients resume from their last sequence.
- **When not to:** do not use WebSockets for data that changes hourly.
