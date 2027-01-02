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
  {
    "name": "Viral tenant melts a partition",
    "blurb": "A shared multi-tenant API slows to a crawl while one tenant runs a flash sale.",
    "steps": [
      {
        "telemetry": "14:02 · API p99 4.2 s (was 180 ms) · shard 4 CPU 97% · other shards 30% · one tenant holds 70% of shard 4 writes",
        "choices": [
          [
            "Check which tenant owns the hot partition",
            true,
            "The trace shows acme's flash sale writing 8k rows/s into one partition."
          ],
          [
            "Add shards and rehash everything",
            false,
            "Acme still maps to one partition. Rehashing moves the pain, not the skew."
          ],
          [
            "Throttle all tenants to 100 req/s",
            false,
            "The 500 well-behaved tenants lose their SLA for acme's problem."
          ]
        ]
      },
      {
        "telemetry": "14:10 · acme writes 8k/s · shard 4 write queue depth 40k · other tenants erroring 12%",
        "choices": [
          [
            "Quota the hot tenant and shed its overflow first",
            true,
            "Acme queues; the other 500 tenants return to 200s and their SLA holds."
          ],
          [
            "Add consumers to drain the shard queue faster",
            false,
            "Draining acme faster keeps the partition hot and starves everyone else."
          ],
          [
            "Migrate acme to its own shard right now",
            false,
            "A live migration under 8k writes/s fails mid-copy and makes it worse."
          ]
        ]
      },
      {
        "telemetry": "14:25 · acme capped at 2k/s · API p99 300 ms · shard 4 CPU 60% · acme support tickets rising",
        "choices": [
          [
            "Offer acme a dedicated partition as a paid tier",
            true,
            "The sale completes on shared capacity now; isolation becomes a contract, not a panic."
          ],
          [
            "Leave the quota at 2k/s permanently",
            false,
            "Acme paid for scale they can now never use and will churn."
          ],
          [
            "Raise the quota back and hope the sale ends",
            false,
            "The partition saturates again before the sale ends."
          ]
        ]
      },
      {
        "telemetry": "15:40 · sale over · acme writes 400/s · all shards under 40% CPU · p99 190 ms",
        "choices": [
          [
            "Alert on per-partition write skew at 3x the fleet median",
            true,
            "The next viral tenant pages before their neighbours degrade."
          ],
          [
            "Add 12 more shards for headroom",
            false,
            "Most will idle. Skew is a routing problem, not a capacity one."
          ],
          [
            "Write a runbook for restarting shard 4",
            false,
            "Restarting does nothing to a partition that is simply popular."
          ]
        ]
      }
    ],
    "debrief": "Multi-tenant skew is a fairness problem before it is a capacity problem. Quota the hot tenant first to protect the herd, then sell isolation to the tenants who outgrow the pool, and alert on partition skew so the next viral spike pages early."
  },
  {
    "name": "Stale reads after failover",
    "blurb": "The region failed over cleanly, but customers see old orders and their new writes vanish.",
    "steps": [
      {
        "telemetry": "03:12 · region B promoted · failover complete in 90 s · replica lag at promotion 40 s · login errors 0%",
        "choices": [
          [
            "Check replication lag and the RPO gap before celebrating",
            true,
            "The last 40 s of writes never arrived from region A. Orders placed in that window are missing."
          ],
          [
            "Declare the failover a success and stand down",
            false,
            "Green dashboards hide the missing writes. The RPO gap is the incident."
          ],
          [
            "Fail back to region A immediately",
            false,
            "Region A is still down. You would fail over into the same gap."
          ]
        ]
      },
      {
        "telemetry": "03:30 · users report orders missing · read-your-own-writes routed to local replica · lag 9 s",
        "choices": [
          [
            "Route read-your-own-writes to the primary until lag drains",
            true,
            "Users see their own writes again; other reads stay eventually consistent."
          ],
          [
            "Raise the query consistency level per request",
            false,
            "That changes nothing without routing; users still miss their own writes."
          ],
          [
            "Ask users to refresh the page",
            false,
            "The write exists on the primary. Refresh still reads the lagging replica."
          ]
        ]
      },
      {
        "telemetry": "04:05 · lag 2 s and falling · 1,900 writes missing from the failover window",
        "choices": [
          [
            "Reconcile the missing window from region A's change log when it returns",
            true,
            "The writes exist in region A's log. Replaying by key restores them without duplicates."
          ],
          [
            "Ask affected customers to re-place their orders",
            false,
            "They already paid. Re-orders double-charge unless reconciled first."
          ],
          [
            "Backfill from the nightly backup",
            false,
            "The backup is 7 hours old. The change log is 40 seconds old."
          ]
        ]
      },
      {
        "telemetry": "06:00 · lag 0 · 1,900 writes reconciled · all dashboards green",
        "choices": [
          [
            "Alert on replication lag at promotion and inject lag into failover drills",
            true,
            "The next failover starts with a known, small RPO instead of a 40-second surprise."
          ],
          [
            "Switch every read to synchronous cross-region replication",
            false,
            "Synchronous commit across regions doubles latency all day for one bad night."
          ],
          [
            "Lower the health check timeout",
            false,
            "Health checks passed. They do not measure replica lag."
          ]
        ]
      }
    ],
    "debrief": "A clean failover still replays your replication choices. Measure lag at promotion, protect read-your-own-writes, and reconcile the RPO gap from the source log. An untested lag number is an outage you have not had yet."
  },
  {
    "name": "Backlog after the schema change",
    "blurb": "A schema change shipped at noon and by 14:00 the email queue is 200,000 messages behind.",
    "steps": [
      {
        "telemetry": "14:02 · email queue depth 200k (was 2k) · consumer p95 4.5 s (was 200 ms) · producers steady · deploy at 12:00",
        "choices": [
          [
            "Measure what the consumer spends time on since the deploy",
            true,
            "The consumer now deserialises a 2 MB payload per message; the schema added an unbounded attachments array."
          ],
          [
            "Add 20 more consumers",
            false,
            "Each one pays the same 4.5 s. Throughput barely moves and the database feels it."
          ],
          [
            "Raise the visibility timeout",
            false,
            "Messages already outlive the timeout; this duplicates sends, it does not fix them."
          ]
        ]
      },
      {
        "telemetry": "14:15 · profile shows 3.9 s in JSON decode · payload median 2.1 MB · old payload 15 KB",
        "choices": [
          [
            "Ship a slim schema that replaces the attachment array with references",
            true,
            "Payloads drop to 20 KB, decode to 40 ms, and the queue drains at the old rate."
          ],
          [
            "Scale consumers to 50 and ride it out",
            false,
            "Fifty consumers deserialising megabytes saturate the broker network before the backlog clears."
          ],
          [
            "Skip messages larger than 1 MB",
            false,
            "Those are real emails customers are waiting for. Skipping is silent data loss."
          ]
        ]
      },
      {
        "telemetry": "14:40 · slim schema live · depth 120k falling 8k/min · consumer p95 260 ms",
        "choices": [
          [
            "Drain at the fixed rate and alert on consumer processing time",
            true,
            "Depth alone hid the regression for two hours; time-per-message would have paged at 12:10."
          ],
          [
            "Pause producers until the queue empties",
            false,
            "Producers are healthy. Pausing them trades this backlog for a downstream one."
          ],
          [
            "Delete messages older than one hour",
            false,
            "Customers who ordered at 12:30 never get their receipt."
          ]
        ]
      },
      {
        "telemetry": "16:30 · depth 300 · consumer p95 210 ms · payload median 20 KB",
        "choices": [
          [
            "Add a payload size contract test to the consumer CI",
            true,
            "The next schema change fails the build instead of failing the queue at lunchtime."
          ],
          [
            "Cap queue depth alerts at 1M",
            false,
            "You would page two hours later than today, not earlier."
          ],
          [
            "Move attachments to object storage references",
            false,
            "That is the fix you just shipped. The contract test is what keeps it holding."
          ]
        ]
      }
    ],
    "debrief": "A backlog is a symptom; consumer time per message is the vital sign. One unbounded field doubled payloads and throttled every consumer. Contract tests on message shape and alerts on processing time catch schema drift before the queue does."
  },
  {
    "name": "The agent that never gave up",
    "blurb": "The nightly LLM bill jumps 30x while request traffic stays flat.",
    "steps": [
      {
        "telemetry": "02:10 · spend $8,200 tonight (usual $280) · requests 61k (usual 2k) · search tool error rate 34%",
        "choices": [
          [
            "Find which job or tenant owns the request surge",
            true,
            "One document-processing agent retries its search tool on every 500, up to 20 times per document."
          ],
          [
            "Add budget to the inference pool",
            false,
            "You funded the loop. The retry storm keeps burning at 30x."
          ],
          [
            "Restart the inference gateway",
            false,
            "The gateway is healthy. The loop is in the agent's retry policy."
          ]
        ]
      },
      {
        "telemetry": "02:25 · agent doc-processor · 20 retries per tool call · no backoff · tool 500s from a schema mismatch",
        "choices": [
          [
            "Halt the batch, fix the tool schema, then cap retries at 3 with jittered backoff",
            true,
            "The loop stops at the source; spend stays bounded if a tool misbehaves again."
          ],
          [
            "Rate limit the agent to 10 requests/s",
            false,
            "The agent still retries until it exhausts its own cap. You slowed the fire, not stopped it."
          ],
          [
            "Switch the agent to a bigger model",
            false,
            "The failure is a schema mismatch in the tool, not model quality. Spend rises again."
          ]
        ]
      },
      {
        "telemetry": "02:40 · batch halted · fix deployed · retries capped · spend rate back to $4/min",
        "choices": [
          [
            "Replay the failed documents idempotently against the fixed tool",
            true,
            "Each document completes exactly once; the run is recoverable because every step was keyed."
          ],
          [
            "Re-run the whole batch from midnight",
            false,
            "Half the documents finished. A full re-run doubles spend for the same output."
          ],
          [
            "Mark the remaining documents failed permanently",
            false,
            "They are recoverable with the fixed tool. Permanent failure is data loss you chose."
          ]
        ]
      },
      {
        "telemetry": "09:00 · nightly spend $310 · alert drafted on spend per job per hour",
        "choices": [
          [
            "Budget every agent run: spend cap, step cap and wall-clock cap",
            true,
            "The next loop burns to its cap, pages, and stops — not $8,200 at 03:00."
          ],
          [
            "Alert only when nightly spend doubles",
            false,
            "A loop at 03:00 runs for hours before a daily alert fires."
          ],
          [
            "Disable agent retries entirely",
            false,
            "Transient tool errors are normal. Zero retries trades resilience you need for a smaller blast radius."
          ]
        ]
      }
    ],
    "debrief": "An agent loop is a retry storm wearing a prompt. Budget every run in money, steps and minutes, cap retries with backoff, and alert on spend rate — a daily total tells you at breakfast what a rate alert tells you at 02:11."
  },
]
