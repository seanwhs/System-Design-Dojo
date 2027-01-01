# Learning paths

> One path, finished, beats six paths skimmed.

| Path | Best for | Hours |
|---|---|---|
| Backend engineer | Service and API owners | 40 |
| SRE / platform | People who carry the pager | 40 |
| Data engineer | Pipeline and analytics builders | 35 |
| AI systems engineer | Engineers shipping LLM features | 35 |
| Security-conscious architect | Designers who answer threat models | 30 |
| Interview sprint (2 weeks) | An interview on the calendar | 20 |

Each path runs in order. Do the practice steps when the plan says, not at the end.

## Backend engineer
For engineers who own APIs, databases and the releases that change them.
1. [Foundations](#/foundations): the words and the dojo loop.
2. [Networking](#/networking): DNS, TLS and what a load balancer actually buys.
3. [Caching](#/caching): cache-aside, TTLs and the stampede trap.
4. [Storage](#/storage): choose a store by access pattern, not by habit.
5. [Idempotency](#/idempotency): make every retry harmless.
6. [Queueing](#/queueing): a queue buys time, it does not fix bugs.
7. [Migrations](#/migrations): expand and contract without downtime.
8. [Katas](#/katas): run the URL shortener and a checkout, 45 minutes each.
9. [Quiz](#/quiz): 20 questions, then reread every miss.
Exit check: you can take a request from API sketch to data model, with numbers and a rollback plan.

## SRE / platform
For people who get paged and own the platform others deploy onto.
1. [Foundations](#/foundations): the vocabulary of failure.
2. [Reliability](#/reliability): SLOs, error budgets and what to promise.
3. [Observability](#/observability): metrics, traces and the price of cardinality.
4. [Capacity](#/capacity): headroom and the arithmetic of scale.
5. [Resilience](#/resilience): breakers, shedding and graceful degradation.
6. [Geo](#/geo): regions, failover and the RPO you really have.
7. [Delivery](#/delivery): canaries, blue-green and one-step rollback.
8. Play the [on-call game](#/game) until you survive three shifts.
9. Read five entries in the [Casebook](#/casebook) and write the one-line lesson for each.
Exit check: you can write an SLO, a failure table and a drill that proves a rollback works.

## Data engineer
For people who move data: pipelines, lakes and streams.
1. [Foundations](#/foundations): shared words make shorter reviews.
2. [Pipelines](#/pipelines): batch thinking and incremental thinking.
3. [Streaming](#/streaming): logs, windows and watermarks.
4. [Data architecture](#/dataarch): bronze, silver, gold and who owns each.
5. [Storage](#/storage): columnar files, partitioning and compaction.
6. [Consistency](#/consistency): what a lagging replica does to a report.
7. [Workflows](#/workflows): retries, backfills and idempotent jobs.
8. [Katas](#/katas): design a clickstream pipeline with a freshness number.
9. [Quiz](#/quiz): 15 data-heavy questions, explained aloud.
Exit check: you can size a pipeline end to end and say where events are lost.

## AI systems engineer
For engineers putting language models into real products.
1. [GenAI](#/genai): retrieval beats retraining for fresh knowledge.
2. [Inference](#/inference): tokens, batching and the queue you cannot hide.
3. [Agents](#/agents): loops need step and spend limits.
4. [MCP](#/mcp): tools are untrusted input with permissions.
5. [Search](#/search): hybrid retrieval and measuring recall.
6. [Idempotency](#/idempotency): safe retries for agent actions.
7. [Observability](#/observability): evals and traces for prompts.
8. [Security](#/security): prompt injection and least-privilege tools.
9. One round of the [on-call game](#/game), then every LLM question in the [Quiz](#/quiz).
Exit check: you can cap the cost of one agent run and block one injection in code.

## Security-conscious architect
For designers who must answer "what does an attacker get here?"
1. [Security](#/security): threats, boundaries and trust.
2. [Auth](#/auth): sessions, tokens and rotation.
3. [Privacy](#/privacy): residency, retention and deletion.
4. [Multitenancy](#/multitenancy): the noisy or malicious neighbour.
5. [Security architecture](#/secarch): zero trust, envelopes and blast radius.
6. [Gateway](#/gateway): the edge is where strangers arrive.
7. Read the ransomware and supply-chain entries in the [Casebook](#/casebook).
8. [Katas](#/katas): threat model a payments flow in 45 minutes.
Exit check: you can draw a trust boundary and name what crosses it and how it is checked.

## Interview sprint (2 weeks)
For a design interview that is now on the calendar.
1. [Interview](#/interview): learn the 45-minute plan and the screening variant.
2. [Foundations](#/foundations) and [Scaling](#/scaling): numbers before boxes.
3. [Caching](#/caching), [Storage](#/storage) and [Queueing](#/queueing): the three you will always draw.
4. [Reference patterns](#/refarch): the named designs and their prices.
5. [Katas](#/katas): one timed problem a day, 45 minutes.
6. Survive three shifts in the [on-call game](#/game).
7. [Quiz](#/quiz): 20 a day and reread every miss.
8. The [Casebook](#/casebook): 10 incidents, one-line lessons, ready as examples.
9. [Interview](#/interview) again: a full 45-minute run, scoring 7 or more on all five axes.
Exit check: you can scope, size, sketch and stress a prompt in 45 minutes without notes.

## Dojo card
- **Mental model:** A path is a syllabus: ordered steps with practice between them.
- **Estimation rule:** Each path costs 20 to 40 hours, so 3 hours a week finishes one in about 10 weeks.
- **Trade-off:** Finishing one role path means delaying breadth in the others.
- **Illustrative failure and fix:** Skimming six paths teaches none; pick one, finish it, then start the next.
