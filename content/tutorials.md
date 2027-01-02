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

# More tutorials

## 8. Rate limit in a shared store
```python
# runs as one atomic step in the store (Lua script or single command)
def allow(key, now, cap, window):
    n = store.incr(key, ttl=window)
    return n <= cap
```
1. A counter in one server's memory is wrong the moment you run two servers.
2. The race: two requests both read 499, both pass a cap of 500, both cost money.
3. Make the increment and the test one atomic step, and return the retry-after seconds.
4. Decide fail-open or fail-closed per route: closed for login and payments.

**Check yourself:** why is read-then-write in application code not enough?

## 9. Make a queue consumer idempotent
```python
def handle(msg):
    if dedup.exists(msg.id):
        return ack(msg)
    with db.transaction():
        apply(msg)
        dedup.record(msg.id)
    return ack(msg)
```
At-least-once delivery means every handler runs twice eventually. Record the message ID in the same transaction as the effect, never before or after it.
| State | Meaning | Safe next step |
|---|---|---|
| Seen | ID recorded, effect not applied | Apply the effect |
| Applied | Effect and ID committed | Acknowledge the message |
| Acked | Offset moved | Delete the ID after retention expires |

**Check yourself:** what happens if the effect commits but the ID write fails?

## 10. Build a consistent hashing ring
```python
import hashlib

def point(key):
    return hashlib.md5(key.encode()).hexdigest()

ring = sorted((point(f"{node}:{i}"), node) for node in nodes for i in range(100))

def owner(key):
    h = point(key)
    for p, node in ring:
        if p >= h:
            return node
    return ring[0][1]
```
100 virtual points per node smooth out skew. Adding a node moves about 1/N of the keys, not all of them. Plan the data movement before you resize.

**Check yourself:** why does `hash(key) % N` behave worse than this ring when N changes?

## 11. Run an outbox relay with a lease
```python
def relay_loop():
    while True:
        if not store.acquire("relay-lease", ttl=30):
            sleep(5)
            continue
        for row in db.fetch_unsent(limit=100):
            publish(row)
            db.mark_sent(row)
```
1. The lease keeps one relay running; a crashed relay's lease expires and a standby takes over.
2. Publishing before marking sent means a crash can publish twice.
3. Consumers dedup by event ID (tutorial 9), so repeats are harmless.
4. Alert on unsent rows older than one minute and on lease age beyond the TTL.

**Check yourself:** why publish before marking sent rather than the other way round?

## 12. Coalesce a cache stampede
```python
def get(key):
    val = cache.get(key)
    if val is not None:
        return val
    with store.lock("rebuild:" + key, ttl=10):
        val = cache.get(key)      # the winner may have finished already
        if val is None:
            val = build(key)
            cache.set(key, val, ttl=300 + jitter(60))
    return val
```
1. One hot key expiring at peak sends thousands of rebuilds at the database at once.
2. The first miss takes a per-key lock and rebuilds; the others wait, then read the fresh copy.
3. In one process, share the in-flight promise; across a cluster, lock in the shared store.
4. Jitter the TTLs so keys never expire together.

**Check yourself:** why is serving a slightly stale copy during the rebuild the right trade?

## 13. Rename a column without downtime
```sql
ALTER TABLE orders ADD COLUMN total_cents BIGINT;   -- expand
UPDATE orders SET total_cents = total * 100
  WHERE total_cents IS NULL;                        -- backfill in batches
-- deploy code that writes both columns and reads the old one
-- deploy code that reads the new one
ALTER TABLE orders DROP COLUMN total;               -- contract
```
1. Add the new column as nullable first; never add NOT NULL to a big table in one step.
2. Dual-write for one release cycle so both readers stay true.
3. Backfill in batches of 10,000 and watch replica lag between batches.
4. Drop the old column in a later release, after the new one has served all reads.

**Check yourself:** why do the expand and the contract belong in different releases?

## 14. Elect a leader with a lease and fencing
```python
def leader_loop():
    while True:
        token = store.try_acquire("leader", ttl=10)
        if token:
            work(fencing_token=token)
            store.renew("leader", ttl=10)
        else:
            sleep(5)
```
1. A lease expires when the leader stalls, but the old leader may wake still believing it leads.
2. Every write carries its fencing token; storage rejects any token older than the highest it has seen.
3. Renew at half the TTL and keep the lease shorter than the failover time you promise.
4. Compare token numbers, never wall clocks, to decide who is stale.

**Check yourself:** what exactly does storage check to reject the old leader?

## 15. Turn an error budget into a release gate
| Budget state | Release rule |
|---|---|
| Under 25% spent | Normal pace |
| 25-75% spent | Canary only, no full rollout |
| Over 75% spent | Bug fixes only until it recovers |

1. 99.9% over 30 days on 2M requests leaves a budget of 2,000 failures.
2. Burn rate beats percentages: spending a 30-day budget in one day predicts a miss.
3. The gate runs automatically and is visible on the team dashboard, or it becomes a suggestion.
4. Agree in advance who can override the freeze and what evidence they need.

**Check yourself:** who may override the freeze, and how is that logged?

## 16. Add a cache with stampede protection
A product page reads the same 20 rows 5,000 times a second and the database sits at 80% CPU.
```python
def get(key):
    val = cache.get(key)
    if val is not None:
        return val
    if store.lock("rebuild:" + key, ttl=10):
        val = build(key)
        cache.set(key, val, ttl=300 + jitter(60))
    return stale(key) or read_after(2)
```
1. Measure first: 20 keys take 70% of reads, so cache-aside on those beats a bigger database.
2. Set a TTL of 300 seconds plus 0 to 60 seconds of jitter, so keys never expire together.
3. The per-key lock admits one rebuilder; losers serve the stale copy or wait, then read fresh.
4. Cache empty results for absent keys for 60 seconds, so a repeated miss does not reach the database each time.
5. Track hit ratio and rebuild wait, and flush the cache at peak in staging once before trusting it.
**Expected result:** database CPU falls from 80% to about 30%, and one flush produces one rebuild per key, not thousands.
**Check yourself:** what protects the database if the lock store itself fails?

## 17. Add a transactional outbox
An order service writes to its database and publishes to a broker; the publish fails silently twice a week.
```sql
CREATE TABLE outbox (
  id UUID, aggregate_id UUID, type TEXT, payload JSONB,
  created_at TIMESTAMPTZ, published_at TIMESTAMPTZ NULL
);
```
1. Write the business row and the outbox row in the same transaction, never two transactions.
2. A relay polls unpublished rows in aggregate order, publishes, then marks published_at.
3. Publish before marking sent: a crash repeats, and consumers dedup by event id (tutorial 9).
4. Index published_at and cap each batch at 500 rows so the relay never falls minutes behind.
5. Carry the event version in the payload, so consumers can upcast or skip old shapes.
6. Alert when the oldest unpublished row passes 60 seconds.
**Expected result:** every database commit implies exactly one event, and the silent-drop failure mode disappears.
**Check yourself:** why not simply publish after the business transaction commits?

## 18. Run a canary with one-step rollback
A checkout service ships twice a week; the last bad release took 40 minutes to revert by hand.
1. Deploy the new version beside the old one and route 1% of traffic to it.
2. Compare canary against baseline on steady-state signals: checkout success rate, p99 and error rate.
3. Promote only if the canary matches baseline within 0.5% for 15 minutes.
4. Automate the breach rule: success down 1% or p99 up 20% for 5 minutes flips back without a human.
5. Keep the old version warm for one full release cycle, so rollback stays one router change.
6. Send the decision, the metrics behind it and the promotion or rollback to the team channel.
**Expected result:** a bad release touches 1% of traffic for 5 minutes instead of everyone for 40.
**Check yourself:** what makes the canary's traffic representative rather than lucky?

## 19. Rate-limit an API fairly per tenant
One tenant's batch job consumes 40% of an API's capacity and the other 400 tenants see their p99 double.
1. Give each tenant a token bucket per endpoint class: 100 requests/s sustained, burst 200.
2. Run the check atomically in the shared store and return remaining and retry-after headers.
3. Return 429 with the tenant's own numbers, never a generic message.
4. Reserve 20% headroom: capacity divided by tenants is a floor, not the limit.
5. Log rejections per tenant and show the top offender on a dashboard the tenant can see.
6. Let paid tiers buy higher limits, but keep a hard ceiling per tenant so nobody starves the fleet.
**Expected result:** one tenant caps at 100/s and the others stop seeing its traffic in their p99.
**Check yourself:** which routes fail open when the limiter store is down, and which fail closed?
