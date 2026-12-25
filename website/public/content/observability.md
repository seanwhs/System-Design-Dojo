# Observability
**Metrics** show that something changed, **traces** show where, and **logs** explain why.
```mermaid
flowchart LR
  App -->|metrics, logs, traces| Col[Collector]
  Col --> M[(Metrics)] --> Alert[Alerts]
  Col --> L[(Logs)]
  Col --> T[(Traces)]
```
| Signal | Question |
|---|---|
| Latency | Are users waiting? |
| Traffic | How much demand? |
| Errors | What fails? |
| Saturation | What is nearly full? |

**Worked SLO:** 99.9% over 30 days allows about 43 minutes of total outage.
**Good alerts** reflect user pain, name an owner and link to a runbook. OpenTelemetry is an open standard for instrumentation.
**Pitfall:** user IDs as metric labels create huge numbers of time series. Never log passwords or tokens.


## Dojo card
- **Mental model:** Alert on user pain.
- **Estimation rule:** Series = product of label values.
- **Trade-off:** Detail vs cost.
- **Illustrative failure and fix:** User ID label overloaded metrics. Remove it.


## Sizing, objectives and failure
- **Size it:** 1,000 requests/s x 1 KB of logs is about 86 GB a day.
- **SLI and example SLO:** share of telemetry visible within 60 s; 99%.
- **Failure to rehearse:** the collector stops, so watch the watcher from outside.
- **When not to:** do not trace every request at high volume without sampling.
