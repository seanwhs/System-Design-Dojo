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
