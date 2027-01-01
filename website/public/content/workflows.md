# Workflows and sagas

> A workflow is a state machine you can crash and resume. Durable beats clever.

## Orchestration vs choreography
| | Orchestration | Choreography |
|---|---|---|
| Flow lives in | One central workflow | Event handlers everywhere |
| You can see the flow | Yes, in code | Only by tracing events |
| Adding a step | Edit the workflow | Add a subscriber |
| Failure handling | One place | Distributed across handlers |
| Coupling | To the orchestrator | Loose, but the flow is invisible |

[async](#/async) introduces the saga. Orchestration pays for an engine and a programming model; choreography pays for invisibility. Pick orchestration when you must answer "where is order 42 stuck" without a scavenger hunt.

<div class="deep">

### Deep dive: durable execution
The engine persists the state machine: each completed step is recorded with its result. After a crash the workflow resumes from the last record, so a three-day approval does not live in a thread. Steps retry on failure, and a timeout can run a step twice, so each step's effect needs an idempotency key, see [idempotency](#/idempotency). The engine may re-run code; effects must stay single.
</div>

## An order workflow with compensation
```mermaid
stateDiagram-v2
  [*] --> Placed
  Placed --> Charged: payment ok
  Placed --> Cancelled: payment declined
  Charged --> StockReserved
  StockReserved --> Shipped: carrier picked up
  StockReserved --> Refunded: stock never came
  Refunded --> [*]
  Cancelled --> [*]
  Shipped --> [*]
```

## Compensation ordering
Compensations run in reverse order, and only for steps that completed. Charge, reserve, ship, then a delivery failure: refund the charge and release the stock, never compensate a step that never ran. Store each step's compensation beside its definition, so a new step cannot ship without its undo. Distinguish transient failures, which retry, from permanent ones, which compensate.

## Humans, timers and SLA escalation
An approval step is a timer wearing a badge: wait for an event, or fire an escalation at 24 hours, remind at 48, cancel or auto-approve at 72. SLA ladders become workflow timers instead of cron jobs hunting stuck rows. Surface the wait to the customer, because an order in a hidden state for three days reads as fraud.

## Versioning mid-flight
Pin every running instance to the version that started it. Deploy v2 by running both: new instances use v2, mid-flight ones finish on v1, then retire v1 when the count reaches zero. Never mutate a state machine under running instances; their recorded state may not fit the new graph, and a resumed step can find itself somewhere v2 does not know.

## Testing workflows
Unit test each step, then test the graph with fake time, so a 48 hour timer fires in milliseconds. Crash-test on purpose: kill the worker after every step and check the resume path. Replay determinism catches the step that reads the clock or draws a random number, which will not replay the same way twice.

## Anti-patterns
- **Long transactions across services:** holding a database lock while waiting on a network call. Use local transactions plus compensation.
- **Hidden sequential chains:** A calls B calls C calls D. Latency adds and one failure strands all four. Model it as one workflow or share an event.
- **The engine as a queue:** millions of tiny independent jobs belong in a queue, see [queueing](#/queueing).
- **Retried compensations without idempotency:** refunds can double.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Order with payment and shipping | Orchestration with compensation | One engine to run |
| Multi-team onboarding | Choreography events | Flow visibility |
| KYC with manual review | Human step with escalation timers | Cases wait |
| Subscription renewals | Durable monthly timers | Engine storage grows |


## Dojo card
- **Mental model:** A workflow is a state machine that survives crashes.
- **Estimation rule:** Steps and waits, not threads, decide duration.
- **Trade-off:** Visible resumable flow vs running an engine.
- **Illustrative failure and fix:** A crash between charge and ship stranded orders. Persist step results and resume.
