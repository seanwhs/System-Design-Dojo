export type Seq = { name: string; blurb: string; steps: string[] }
export const sequences: Seq[] = [
  {
    name: 'Expand-and-contract migration',
    blurb: 'Rename a hot orders column with zero downtime and no maintenance window.',
    steps: [
      'Add the new column alongside the old one',
      'Backfill existing rows in batches of 10,000',
      'Dual-write both columns on every update',
      'Switch reads to the new column and verify results',
      'Stop writing the old column',
      'Drop the old column',
    ],
  },
  {
    name: 'Canary rollout with rollback',
    blurb: 'Ship a risky checkout change to one instance before it touches everyone.',
    steps: [
      'Deploy the new build to a single canary instance',
      'Send 5% of traffic to the canary',
      'Compare canary error rate and p99 with the baseline',
      'Ramp the canary to 25% and re-check the metrics',
      'Promote the build to the whole fleet',
      'Watch fleet metrics for a full hour after promotion',
    ],
  },
  {
    name: 'Rotating a leaked secret',
    blurb: 'An API key was pushed to a public repository twenty minutes ago.',
    steps: [
      'Assess what the leaked secret grants and where it is used',
      'Issue a new secret and deploy it to every consumer',
      'Verify all services authenticate with the new secret',
      'Revoke the leaked credential',
      'Search audit logs for use of the old secret',
      'Purge the commit from git history',
    ],
  },
  {
    name: 'Evacuating a region',
    blurb: 'A utility fire gives you 30 minutes before your primary region goes dark.',
    steps: [
      'Confirm the target region has spare capacity for the incoming load',
      'Shift global load balancer weight to the healthy region',
      'Keep read-your-own-writes and stateful sessions on the healthy primary',
      'Let in-flight requests drain before cutting the region off',
      'Reconcile the asynchronous writes the old region had not shipped',
      'Mark the region unhealthy so nothing schedules back into it',
    ],
  },
  {
    name: 'Incident response',
    blurb: 'Checkout is failing for 20% of users and the pager just fired.',
    steps: [
      'Declare the incident and page the on-call',
      'Appoint an incident commander and a communicator',
      'Mitigate first: roll back, shed load or fail over',
      'Post the first customer update within 15 minutes',
      'Diagnose root cause once impact is bounded',
      'Verify recovery metrics and stand down the page',
      'Schedule the blameless postmortem within 48 hours',
    ],
  },
  {
    name: 'Adding a read replica safely',
    blurb: 'Reporting queries are strangling the primary and you need a replica today.',
    steps: [
      'Snapshot the primary at a consistent point',
      'Restore the snapshot onto the replica node',
      'Replay the change log until lag is near zero',
      'Alert on replica lag before any traffic moves',
      'Shift read traffic to the replica a little at a time',
      'Keep read-your-own-writes routed to the primary',
    ],
  },
  {
    name: 'Splitting a shard',
    blurb: 'Shard 3 is at 95% CPU while the fleet idles, and the data must move without downtime.',
    steps: [
      'Pick the split point from the key distribution histogram',
      'Dual-write new writes to the old and new shards',
      'Backfill the historical range to the new shards',
      'Verify row counts and checksums between old and new',
      'Switch reads for the moved range to the new shards',
      'Cut writes over and retire the old copies',
    ],
  },
  {
    name: 'Cache-stampede fix rollout',
    blurb: 'Every cache expiry waves thousands of misses into the database at once.',
    steps: [
      'Add request coalescing so one caller fills a missing key',
      'Add jitter to TTLs so identical keys do not expire together',
      'Replay the stampede load in staging and confirm origin reads stay flat',
      'Enable the fix on the hottest key namespace first',
      'Watch origin load through a full expiry cycle',
      'Roll out fleet-wide and retire the manual warm-up script',
    ],
  },
  {
    name: 'Rebuilding a search index with zero downtime',
    blurb: 'The product index mapping is wrong and queries misrank results, but search never stops.',
    steps: [
      'Create the new index with the corrected mapping',
      'Dual-write every new document to both indexes',
      'Backfill the historical corpus in batches of 10,000',
      'Verify document counts and spot-check query relevance',
      'Shadow a slice of read traffic against the new index',
      'Switch all reads to the new index',
      'Delete the old index after the soak window',
    ],
  },
  {
    name: 'Decommissioning a database',
    blurb: 'The legacy orders database has one consumer left and a monthly bill of $9,000.',
    steps: [
      'Inventory every reader and writer of the old database',
      'Migrate the remaining consumers to the replacement',
      'Flip the old database to read-only and watch for stragglers',
      'Take a final backup and test that it restores',
      'Stop the instances but keep the snapshot for the retention window',
      'Delete the instances and reclaim the reserved capacity',
    ],
  },
  {
    name: 'API version deprecation',
    blurb: 'Only 40 callers still use v1 and you need to retire it cleanly.',
    steps: [
      'Ship v2 with parity for the v1 endpoints being retired',
      'Announce the sunset date with at least 90 days of notice',
      'Add Deprecation and Sunset headers to every v1 response',
      'Track which tenants and tokens still call v1 daily',
      'Contact the remaining callers individually before enforcement',
      'Return 410 Gone after the sunset date and delete the v1 code',
    ],
  },
  {
    name: 'Multi-region launch',
    blurb: 'Your single-region product just signed a customer who demands regional resilience.',
    steps: [
      'Replicate the primary data to the new region',
      'Deploy the full service stack in the new region',
      'Run synthetic transactions against the new stack',
      'Move 5% of real user traffic to the new region',
      'Compare p99 and error rates between the regions',
      'Ramp traffic across both regions as the metrics hold',
    ],
  },
  {
    name: 'First chaos experiment',
    blurb: 'The team wants to inject failure for the first time without burning trust.',
    steps: [
      'Define the steady-state metrics that mean the system is healthy',
      'Set an abort threshold for each metric',
      'Announce the experiment and get the on-call sign-off',
      'Inject a small failure in staging during office hours',
      'Watch the steady-state metrics and abort at the threshold',
      'Record the hypothesis, the result and the fixes it spawned',
    ],
  },
  {
    name: 'Recovering from a failed migration with a backup',
    blurb: 'A data migration corrupted the customers table mid-flight at 02:00.',
    steps: [
      'Freeze application writes immediately',
      'Capture what the failed migration changed for the postmortem',
      'Restore the pre-migration backup onto a fresh instance',
      'Replay the change log up to the moment before the failure',
      'Verify row counts and checksums against the pre-migration totals',
      'Point the application at the restored instance and unfreeze writes',
      'Rehearse the corrected migration in staging before re-running it',
    ],
  },
]

export function gradeOrder(picked: string[], correct: string[]): { correctCount: number; firstWrong: number } {
  let i = 0
  while (i < picked.length && i < correct.length && picked[i] === correct[i]) i++
  return { correctCount: i, firstWrong: i }
}
