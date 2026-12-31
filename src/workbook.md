---
title: Dojo Workbook
---
For every drill write: scope, numbers, API, data, diagram, failures, trade-off.

# Drills
1. **Estimate:** 5M users upload two 2 MB photos a day. Find daily storage.
2. **Caching:** design invalidation for a price change.
3. **Data:** pick a shard key for a chat service and name its hotspot.
4. **Messaging:** make an email consumer safe against duplicates.
5. **Reliability:** set an SLO and fallback for search.
6. **GenAI:** write five tests for a support assistant.

# Answer notes
1. 20 TB a day before replicas and thumbnails.
2. Update the database, then invalidate. Keep a TTL and check the price at checkout.
3. Conversation ID. Very large groups are the hotspot.
4. Record a unique message ID and pass an idempotency key to the provider.
5. Example: 99.9% succeed within 500 ms. Fall back to cached popular results.
6. Cover a known answer, no answer, forbidden document, injection and stale policy.

# More drills
7. Choose an API style for partners and justify it.
8. Explain how fencing stops a stale leader.
9. Plan one strangler migration step.
10. Write an SLO and one alert for checkout.
11. List three threats to a file-sharing app and their defences.
12. Cost a service with 2,000 peak requests/s.

# Current topics
13. A service gets 20 requests/s lasting 6 s. How many are in flight?
14. Name two controls for an agent that can issue refunds.
15. Three tiers in series are each 99.9% available. What is the total?

Answers: 13. 120. 14. Approval above a limit and idempotency keys. 15. About 99.7%, if failures are independent.

# Capacity worksheet
| Quantity | Your value | Working |
|---|---|---|
| Daily requests | | |
| Average and peak QPS | | |
| Storage per year | | |
| Servers at target load | | |
| Monthly cost | | |
| RPO and RTO | | |

# Casebook and use case drills
1. Pick a real incident. Draw the failure chain and add two safeguards.
2. Pick a use case. Hide the design, solve it in 30 minutes, then compare.
3. Adapt a reference architecture to 10x load and name what changes first.
