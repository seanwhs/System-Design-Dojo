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
