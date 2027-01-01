export type Step = { telemetry: string; choices: [string, boolean, string][] }
export type Case = { name: string; blurb: string; steps: Step[]; debrief: string }

export const cases: Case[] = [
  {
    name: 'Slow checkout',
    blurb: 'Checkout p99 jumped from 0.4 s to 8 s and the database pool is full.',
    steps: [
      { telemetry: '14:02 · checkout p99 8 s (was 0.4 s) · web CPU 55% · DB CPU 30% · DB pool 100% used · a release shipped yesterday', choices: [
        ['Scale the database', false, 'DB CPU is low. You spent time and nothing changed.'],
        ['Open a slow trace', true, 'The trace shows 7.6 s waiting on the payment provider, inside a DB transaction.'],
        ['Roll back yesterday\'s release', false, 'Latency is unchanged. The release was a red herring.'],
      ] },
      { telemetry: '14:09 · provider p99 6 s · connections held during the call · errors 12%', choices: [
        ['Add retries', false, 'Load on the provider triples and errors rise.'],
        ['Raise the pool to 1,000', false, 'The database now struggles with connections.'],
        ['Set a short timeout, open a breaker, mark orders pending', true, 'Connections are freed. Browsing recovers and payments queue.'],
      ] },
      { telemetry: '14:25 · provider healthy · 1,800 orders pending', choices: [
        ['Charge them all again at once', false, 'Some were already charged. Customers pay twice.'],
        ['Reconcile by idempotency key, then drain at a limited rate', true, 'Every order settles exactly once in your ledger.'],
        ['Delete pending orders', false, 'Paid customers lose their orders.'],
      ] },
    ],
    debrief: 'Never hold a database transaction across a remote call. Add a timeout, a breaker, a pool alert and a reconciliation job. The first signal is where the request waits, not which box looks busy.',
  },
  {
    name: 'Payment provider brownout',
    blurb: 'The payment provider returns timeouts in waves and checkout is slowing.',
    steps: [
      { telemetry: '14:03 · provider errors 9% in waves · checkout p95 2.1 s (was 0.6 s) · app threads busy 90% · queue depth normal', choices: [
        ['Add retries to the provider call', false, 'Retries triple load on a struggling provider and errors climb.'],
        ['Open a circuit breaker and mark payments pending', true, 'Calls fail fast, threads drain and checkout stays alive.'],
        ['Switch to the backup provider at once', false, 'It has no warm credentials. You traded a brownout for a hard failure.'],
      ] },
      { telemetry: '14:11 · breaker open · pending payments 900 · provider errors 30% · support tickets rising', choices: [
        ['Keep the breaker open and alert the provider', true, 'You stop wasting capacity while the provider engineers a fix.'],
        ['Close the breaker to test recovery', false, 'Each probe adds load. The provider needs headroom to recover.'],
        ['Move traffic to the backup provider', false, 'It was never load-tested. You discover that live.'],
      ] },
      { telemetry: '14:40 · provider healthy · breaker half-open · 2,300 payments pending · ledger checks pass', choices: [
        ['Drain pending payments by idempotency key at a limited rate', true, 'Charges settle exactly once and the ledger stays true.'],
        ['Release all pending payments at full speed', false, 'The provider rate-limits you and payments fail again.'],
        ['Ask customers to retry manually', false, 'Support drowns and trust drops.'],
      ] },
    ],
    debrief: 'A brownout is worse than an outage because it burns threads and retries while looking half-healthy. A breaker, a pending state and idempotent reconciliation turn it into a queue. Never switch to a backup you have not rehearsed.',
  },
  {
    name: 'Cache cluster restart',
    blurb: 'The cache cluster restarted and the database is drowning in misses.',
    steps: [
      { telemetry: '09:04 · cache hit ratio 12% · DB reads 40k/s (was 3k) · DB CPU 85% · p95 4 s', choices: [
        ['Shed load and cap the read rate into the database', true, 'The database survives and serves the most valuable traffic first.'],
        ['Restart the database to clear the pressure', false, 'The outage becomes total and the cache is still empty.'],
        ['Add a second cache cluster', false, 'It starts cold too. Misses still reach the database.'],
      ] },
      { telemetry: '09:12 · load shed 30% · DB CPU 70% · warm-up started · keys filled 2% per minute', choices: [
        ['Warm the cache gradually, hottest keys first', true, 'Hit ratio climbs and database load falls without a cliff.'],
        ['Warm all keys in parallel', false, 'You just moved the stampede into the cache fill path.'],
        ['Add a read replica', false, 'A new replica needs an hour to catch up. The peak is now.'],
      ] },
      { telemetry: '09:31 · hit ratio 88% · shed removed · DB CPU 35% · p95 back under 500 ms', choices: [
        ['Restore full traffic and add pre-warming to the runbook', true, 'Recovery sticks and the next restart has a plan.'],
        ['Return traffic all at once', false, 'Remaining cold keys stampede the database again.'],
        ['Extend TTLs to 7 days', false, 'Stale data now outlives the real risk.'],
      ] },
    ],
    debrief: 'A cold cache is a load test you did not choose. Shed first, warm gradually with the hottest keys, and put the warm-up steps in the runbook before the next restart.',
  },
  {
    name: 'Celebrity skews one shard',
    blurb: 'One user goes viral and one shard burns while the others idle.',
    steps: [
      { telemetry: '16:05 · shard 3 CPU 95% · other shards 25% · feed writes 8k/s · one key holds 30% of writes', choices: [
        ['Split the hot key: serve celebrity feeds from a pull path', true, 'The hot partition stops growing and the fleet evens out.'],
        ['Add 10 shards and rehash everything', false, 'The celebrity still lands on one shard. Migration pain, no fix.'],
        ['Restart shard 3', false, 'The load returns with the first new post.'],
      ] },
      { telemetry: '16:20 · hot key split live · shard 3 CPU 60% · reads rising · feed p95 1.2 s', choices: [
        ['Cache celebrity feed reads at the edge', true, 'Millions of reads hit a small, cheap copy.'],
        ['Replicate the celebrity row to every shard', false, 'Writes now fan out to the whole fleet for one account.'],
        ['Lower the cache TTL', false, 'Nothing here is a freshness problem.'],
      ] },
      { telemetry: '16:40 · shard 3 CPU 30% · feed p95 400 ms · write queue draining', choices: [
        ['Add a skew alert on the top 1% of keys', true, 'Next time the alarm fires before the shard dies.'],
        ['Move the celebrity to a dedicated cluster by hand', false, 'Special cases pile up. The alert finds them next time.'],
        ['Do nothing, it was a one-off', false, 'Virality repeats. The next one lands unannounced.'],
      ] },
    ],
    debrief: 'Partition skew is a key-design failure, not a capacity failure. Detect it with per-shard alerts, fix it by splitting the key, and let a queue absorb the burst.',
  },
  {
    name: 'Leaky database connections',
    blurb: 'Connections leak after a release and the pool is running dry.',
    steps: [
      { telemetry: '11:02 · DB connections 480 of 500 used · app pool waits 2 s · release yesterday 18:00 · errors 4%', choices: [
        ['Check what the last release changed about connections', true, 'A retry loop opens a new connection without closing the old one.'],
        ['Raise the database max connections to 2,000', false, 'The database spends its memory on idle connections and slows for everyone.'],
        ['Restart the app servers', false, 'It buys 30 minutes and the leak refills the pool.'],
      ] },
      { telemetry: '11:15 · leak confirmed in the retry loop · connections 495 · errors 8%', choices: [
        ['Roll back the release and cap connections per instance', true, 'The leak stops and the cap turns the next leak into an alert.'],
        ['Patch the loop live in production', false, 'A rushed fix on a crowded pool risks a worse failure.'],
        ['Restart app servers on a schedule', false, 'A cron job for a code bug hides the symptom, then hides the cure.'],
      ] },
      { telemetry: '11:40 · pool steady at 210 · errors 0.3% · alert drafted at 80% pool use', choices: [
        ['Ship the fix with a pool-use alert at 80%', true, 'The next leak pages before users notice.'],
        ['Delete the retry loop entirely', false, 'Retries are still useful. The bug was the missing close.'],
        ['Add retries on connection errors', false, 'More contenders for the same pool makes it worse.'],
      ] },
    ],
    debrief: 'A resource leak shows up as queueing everywhere except where it started. Cap every pool, alert before it is full, and connect the alarm to the release that caused it.',
  },
]
