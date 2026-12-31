# Tutorials
## 1. Size and design a URL shortener
Assume 100M new links a month and 100 reads per write.
1. Writes: 100M / 2.6M seconds ≈ 40 per second. Reads ≈ 4,000 per second.
2. Five years is 6 billion links. At 500 bytes each, about 3 TB before replicas.
3. Seven base62 characters give about 3.5 trillion codes.
4. API: `POST /links` returns a code, `GET /{code}` redirects.
5. Use 302 if you need every click, 301 if browser caching matters more.

**Check yourself:** what happens if the cache is emptied at peak?

## 2. Make a payment call safe
```python
def charge(key, amount):
    with db.transaction():
        if not db.insert_if_absent("requests", key, status="pending"):
            return db.get("requests", key)
        db.insert("outbox", type="ChargeRequested", key=key, amount=amount)
    return {"status": "pending"}
```
This is pseudocode. The key needs a unique constraint, and the provider call should carry the same key.

**Exercise:** draw the states for pending, succeeded, failed and unknown.

## 3. Build a token bucket
```python
def allow(b, now, rate, cap):
    b.tokens = min(cap, b.tokens + (now - b.last) * rate)
    b.last = now
    if b.tokens < 1:
        return False
    b.tokens -= 1
    return True
```
In a shared store this must run atomically. **Exercise:** decide whether to fail open or closed for login.

## 4. Design a RAG index
1. Split by headings and keep document ID, version and permissions.
2. Start with a few hundred tokens per chunk, then measure.
3. Combine keyword and vector search.
4. Write 30 questions with known sources and measure recall@5.
5. Delete a document and confirm it can no longer be retrieved.

## 5. Run a failure drill
In a test environment, add 2 seconds of latency to a dependency. Predict the effect, check timeouts and alerts, then record the gap.

## 6. Choose an architecture
Take a clinic booking system. List team size, peak load, data sensitivity and release needs. Pick an application style, a data style and security controls. Write one reason and one trigger to revisit for each.

## 7. Templates
**Decision record**
```text
Title / Date / Status
Context and constraints
Options considered
Decision
Consequences and costs
Revisit when
```
**Threat model**
```text
Assets / Actors / Trust boundaries
Threat (STRIDE) / Impact / Control / Owner / Test
```

## Retry with backoff and jitter
```python
for attempt in range(4):
    try:
        return call(timeout=0.5)
    except TransientError:
        if attempt == 3: raise
        sleep(random.uniform(0, min(2, 0.1 * 2 ** attempt)))
```
Retry only safe or idempotent calls, and in one layer only. **Check yourself:** why add randomness?

## Publish events with an outbox
1. In one transaction, write the order and an outbox row.
2. A relay publishes unsent rows, then marks them sent.
3. A crash between those steps sends twice, so consumers record event IDs in the same transaction as their effect.

**Check yourself:** what alert shows the relay has stopped?

## Set an SLO and error budget
1. Pick a user action: checkout succeeds within 1 s.
2. Target 99.9% over 30 days.
3. For 2M requests, the budget is 2,000 bad ones.
4. Alert when it is burning fast, and slow releases when it is nearly spent.

## Write a decision record
Record context, options, decision, consequences and the signal that would make you revisit it. **Practise:** choose queue or direct call for email.
