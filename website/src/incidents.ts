// [alert, choices (first is correct), lesson]
export const incidents: [string, string[], string][] = [
  ['Database CPU 100% after a product went viral', ['Cache the product page', 'Restart the database', 'Add more app servers'], 'Absorb repeated reads first.'],
  ['Customers report double charges', ['Enforce idempotency keys', 'Shorten timeouts', 'Add a replica'], 'Retries must be harmless.'],
  ['Checkout hangs while recommendations are slow', ['Time out and show popular items', 'Wait longer', 'Restart checkout'], 'Optional features must not block payment.'],
  ['Error rate jumps right after a release', ['Roll back', 'Debug in production', 'Scale out'], 'Mitigate before diagnosing.'],
  ['Queue age is climbing steadily', ['Add consumers or slow producers', 'Delete the queue', 'Raise retention only'], 'A queue only buys time.'],
  ['One shard is far hotter than the rest', ['Split or replicate the hot key', 'Add shards and keep the key', 'Lower the TTL'], 'Skew is a key problem.'],
  ['A secret was pushed to a public repository', ['Revoke and rotate it', 'Delete the commit only', 'Make a note'], 'Assume it was copied.'],
  ['Cache restarts and the database is swamped', ['Shed load and warm gradually', 'Retry everything', 'Turn off timeouts'], 'Protect the source of truth.'],
  ['The chatbot quotes a document the user cannot open', ['Filter permissions at retrieval', 'Ask the model to be discreet', 'Lower temperature'], 'Never give the model forbidden text.'],
  ['Finance and sales report different revenue', ['Agree one owned definition', 'Add another dashboard', 'Run reports more often'], 'Truth needs an owner.'],
  ['A stolen laptop still reaches internal tools', ['Revoke sessions and require device checks', 'Trust the VPN', 'Rename the server'], 'Verify every request.'],
  ['One plug-in crashes the whole billing core', ['Isolate plug-ins', 'Add more plug-ins', 'Remove the logs'], 'Contain extension failures.'],
  ['A config file doubles in size and proxies everywhere start crashing', ['Restore the last good file and halt distribution', 'Add more proxies', 'Assume an attack and block traffic'], 'Validate generated config like user input.'],
  ['A DNS record for a core endpoint is suddenly empty', ['Restore the record and pause the automation', 'Restart every client', 'Add more database nodes'], 'Automation needs a manual override.'],
  ['A popular cache key expires and thousands of requests miss at once', ['Coalesce requests and refresh early', 'Shorten the TTL', 'Delete the cache'], 'Prevent the stampede.'],
  ['A TLS certificate expires at midnight', ['Renew, deploy and automate expiry alerts', 'Disable verification', 'Use plain HTTP'], 'Expiry is a predictable outage.'],
  ['A tool description from a new plug-in tells the agent to read secret files', ['Disable the server and review its access', 'Trust it, it is documentation', 'Add a longer prompt'], 'Tool metadata is untrusted input.'],
  ['A zone goes dark', ['Shift traffic to healthy zones', 'Wait it out', 'Deploy a new feature'], 'Redundancy needs a tested switch.'],
  ['LLM replies queue up as prompts grow longer', ['Cap tokens and bound the queue', 'Remove all timeouts', 'Retry every request'], 'Tokens are the unit of load.'],
  ['An agent keeps calling the same tool in a loop', ['Stop it with step and spend limits', 'Give it more tools', 'Raise the token limit'], 'Autonomy needs bounds.'],
  ['A retrieved web page tells the agent to email customer data', ['Block the action by policy outside the model', 'Ask the model to ignore it', 'Use a larger model'], 'Content is not authority.'],
  ['A bad migration wiped a table in every replica', ['Restore from a point-in-time backup', 'Fail over to a replica', 'Restart the database'], 'Replicas copy mistakes.'],
  // caching
  ['Cache hit ratio fell from 95% to 60% after a deploy', ['Check which keys stopped being cached', 'Buy a bigger cache', 'Raise every TTL to 24 hours'], 'Find why the working set changed before adding hardware.'],
  ['Two app servers disagree about a user\'s cart contents', ['Move shared state to one store with a single writer', 'Restart the servers', 'Add a second cache'], 'Shared mutable state needs one home, not per-process copies.'],
  ['Cache memory is full and evictions are climbing', ['Right-size keys and set TTLs by access pattern', 'Disable eviction', 'Restart the cache hourly'], 'A cache without an eviction plan quietly degrades.'],
  // idempotency and payments
  ['A webhook arrives twice and the order is created twice', ['Dedup by event ID in the same transaction as the effect', 'Ignore duplicate webhooks', 'Add a queue in front'], 'At-least-once delivery means handlers run twice.'],
  ['The payment provider timed out but the charge may have gone through', ['Store the attempt as unknown and reconcile by key', 'Retry immediately with the same card', 'Mark the order failed'], 'A timeout is an unknown, not a failure.'],
  ['Refunds are applied twice during a crash-recovery replay', ['Make the refund step check a recorded outcome', 'Skip refunds on replay', 'Replay only at night'], 'Replay must be safe, not just rare.'],
  ['Customers see pending charges that never settle', ['Reconcile against the provider and expire stale attempts', 'Delete pending rows', 'Retry all pending charges'], 'Pending needs a timeout path and an owner.'],
  // queues and backpressure
  ['Consumers crash-loop and the queue doubles every hour', ['Stop producers and shed load first', 'Add consumers to keep up', 'Increase message retention'], 'In a crash loop, inflow must stop before cleanup starts.'],
  ['The queue is empty but messages are still late', ['Measure consumer processing time, not queue depth', 'Add more queues', 'Lower the prefetch'], 'Depth hides in-flight time and processing stalls.'],
  ['A slow consumer starves a healthy one on the same queue', ['Partition the queue by workload type', 'Raise timeouts', 'Delete slow messages'], 'One shared queue mixes two SLAs badly.'],
  // databases and sharding
  ['Writes cluster on one database node after a tenant onboarding spike', ['Route by tenant with consistent hashing', 'Add read replicas', 'Restart the hot node'], 'Skew follows the key choice.'],
  ['A migration takes 6 hours and locks every table', ['Backfill in batches with the schema expanded first', 'Run it in one transaction overnight', 'Add an index on everything first'], 'Big changes go in small reversible steps.'],
  ['Cross-shard joins are slow and the team wants one big database back', ['Keep shards for writes and denormalise for reads', 'Merge the shards', 'Add an ORM cache'], 'Cross-shard reads need a different shape, not a bigger box.'],
  ['The database connection pool is exhausted every morning', ['Set per-service pool limits and alert at 80% use', 'Restart the database', 'Move the pool into each thread'], 'A pool is a shared budget with an owner.'],
  // DNS, TLS and network
  ['Half the users cannot resolve the domain after a DNS change', ['Check TTLs and lower them before the next change', 'Flush caches on clients', 'Add a second registrar'], 'A DNS change lands as fast as the old TTL was low.'],
  ['Certificate renewal emails went to a departed employee and the certificate expires on Sunday', ['Recover the domain access, renew and alert 30 days out', 'Wait for Monday', 'Disable certificate checks'], 'Renewal needs an owner that survives staff changes.'],
  ['Latency doubles when traffic fails over to the other region', ['Keep data close to the serving region', 'Add more servers', 'Increase the timeout'], 'Distance is latency you cannot patch.'],
  // config and deploys
  ['A feature flag flip at 5pm took down checkout', ['Stage flags and add an instant kill switch', 'Use bigger deploy windows', 'Use fewer flags'], 'Flags are config: stage them and rehearse the off switch.'],
  ['Rollback takes 40 minutes and every minute costs sales', ['Make rollback one tested command', 'Write a runbook nobody has used', 'Freeze all deploys'], 'Rollback speed is a design decision.'],
  ['Two services deployed together broke each other\'s contract', ['Version the contract and deploy separately', 'Always deploy them together', 'Test only in production'], 'Independent deploys need explicit versions.'],
  ['A build picked up a new dependency version overnight and production broke', ['Pin and checksum dependencies', 'Update nightly and hope', 'Disable dependency updates'], 'Reproducible builds are part of reliability.'],
  // security and secrets
  ['A CI token expired and every pipeline failed at once', ['Rotate secrets on a schedule with overlap', 'Set tokens to never expire', 'Retry the pipelines'], 'Rotation needs overlap, not just expiry.'],
  ['An ex-contractor account still has admin access', ['Offboard access within the hour, audited', 'Change the shared password', 'Trust the VPN'], 'Access outlives employment unless you revoke it.'],
  ['Logs contain full card numbers', ['Redact at the source and scope log access', 'Encrypt the log store', 'Delete old logs weekly'], 'Data flows to wherever logs flow.'],
  // GenAI and LLM serving
  ['Token spend tripled while traffic stayed flat', ['Audit prompt growth and cache shared prefixes', 'Buy more GPUs', 'Raise the context limit'], 'Context creep and cache misses drive cost before traffic does.'],
  ['The semantic cache returns Tenant A answers to Tenant B', ['Key the cache by tenant and content sensitivity', 'Clear the cache nightly', 'Lower the similarity threshold'], 'Cache keys carry authorisation.'],
  ['One tenant\'s nightly batch floods the shared inference pool', ['Enforce per-tenant rate limits and a fair queue', 'Add more GPUs', 'Block the tenant'], 'Fairness at the model layer needs its own limits.'],
  ['RAG answers cite documents that were deleted three days ago', ['Alert on index freshness and backfill the index', 'Restart the model server', 'Lower the similarity threshold'], 'An answer is only as fresh as its index.'],
  ['An agent\'s tool call changed production data directly', ['Scope tool credentials and require dry-run or approval', 'Trust the agent', 'Give it more tools'], 'A tool is only as safe as the credentials you give it.'],
  // multi-region and DR
  ['Failover worked but the new region is missing recent orders', ['Accept the RPO gap and reconcile async writes', 'Fail back quickly', 'Enable sync replication everywhere'], 'Failover replays your replication choices.'],
  ['The DR site has never run a real request', ['Drill failover quarterly with real traffic', 'Trust the runbook', 'Test only the network path'], 'An untested DR site is a diagram, not a capability.'],
  ['After failover, every service fails to log in through the dead region\'s auth', ['Keep global services out of any single region', 'Add auth replicas per region', 'Restart the auth service'], 'Hidden single-region dependencies surface at failover.'],
  // observability
  ['Metrics costs doubled after adding user IDs as labels to every metric', ['Cut cardinality: aggregate by tenant and sample the rest', 'Buy a bigger metrics store', 'Delete the dashboards'], 'Every label value multiplies stored series.'],
  ['Dashboards stayed green during the outage', ['Never sample error and timeout paths', 'Sample harder', 'Trust the averages'], 'Errors and alarms must bypass sampling.'],
  // cost surprises
  ['The monthly bill tripled after replicating raw logs to a second region', ['Move cold data to archive tiers and egress once', 'Delete replication', 'Ignore it until the next review'], 'Data gravity has a price list.'],
  ['Provisioned capacity is 10x actual usage since launch', ['Autoscale to a floor and review weekly', 'Keep it for a spike', 'Move everything to on-demand blindly'], 'Idle capacity is a subscription to fear.'],
  // concurrency races
  ['A popular post triggers two feed writers and followers see duplicate entries', ['Give one writer per key a lease', 'Dedup at read time', 'Add more writers'], 'Fan-out needs a single owner per key.'],
  ['After a fleet restart, all servers reconnect at once and the database stalls', ['Stagger restarts and jitter reconnects', 'Raise the connection cap', 'Restart again to reset'], 'A herd forms whenever everything recovers together.'],
]
