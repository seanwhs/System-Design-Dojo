# Glossary

| Term | Plain meaning |
|---|---|
| **Availability** | The share of time or requests that succeed |
| **Backpressure** | Telling producers to slow down |
| **Blast radius** | How much one failure can harm |
| **Cache hit ratio** | The share of reads served from the cache |
| **CDN** | Servers near users that hold copies of content |
| **Circuit breaker** | Stops calls to a failing dependency for a while |
| **Consistent hashing** | Placing keys so that adding a node moves few of them |
| **Fencing token** | A rising number that lets storage reject a stale writer |
| **Idempotent** | Safe to repeat with the same effect |
| **p99** | The time within which 99% of requests finish |
| **Partition key** | The field that decides where a record lives |
| **Quorum** | The number of nodes that must agree |
| **RPO** | How much recent data you can afford to lose |
| **RTO** | How long recovery may take |
| **SLO** | The reliability target you commit to measuring |
| **Token** | The unit of text a language model processes |

## More terms

| Term | Plain meaning |
|---|---|
| **ACID** | Transactions that keep data valid even when they fail midway |
| **ANN** | Approximate nearest neighbour search: fast vector matching that may miss the closest match |
| **Autoscaling** | Adding or removing servers automatically to match load |
| **Backfill** | Filling old data into a new pipeline after it is live |
| **Blue-green** | Two identical environments; switch traffic between them |
| **Bloom filter** | A small structure that quickly says "definitely not stored here" |
| **Bucketing** | Grouping values into fixed ranges to summarise or route them |
| **Bulkhead** | Isolating resources so one failure cannot sink the whole ship |
| **Canary** | Releasing to a small share of users first |
| **CDC** | Change data capture: streaming every row change out of a database |
| **Chaos engineering** | Injecting failures on purpose to prove the system survives |
| **Checkpointing** | Saving progress so a restart resumes instead of starting over |
| **Chunking** | Splitting documents into pieces for search or retrieval |
| **Clock skew** | Different servers disagreeing about what time it is |
| **Consensus** | Nodes agreeing on one value despite failures |
| **Connection pool** | A small set of reusable database connections shared by many requests |
| **Control plane** | The part that configures and manages, not the part that serves users |
| **Correlation id** | A tag that follows one request across many services |
| **CRDT** | A data type that merges edits from many nodes without conflicts |
| **Cursor pagination** | Fetching the next page from a pointer, not from an offset number |
| **Data lake** | A store of raw data in many formats, organised for later analysis |
| **Deadlock** | Two tasks each holding what the other needs, so neither moves |
| **Deduplication** | Recording an identifier so repeated work happens once |
| **Delta encoding** | Storing changes between versions instead of full copies |
| **Dirty read** | Reading data another transaction has written but not committed |
| **DNS** | The directory that turns names like example.com into IP addresses |
| **Downsample** | Keep summaries of old metrics, not every raw point |
| **Dual write** | Writing to two systems separately, a common source of drift |
| **Egress** | Data leaving your provider's network, usually billed per GB |
| **Erasure coding** | Rebuilding lost data from fragments, cheaper than full copies |
| **Event sourcing** | Storing every change as an event and rebuilding state from them |
| **Failover** | Switching to a standby when the primary fails |
| **Fan-out** | Delivering one event to many recipients or queues |
| **Feature flag** | A switch that turns behaviour on or off without a deploy |
| **Gossip protocol** | Nodes spread state by chatting with random peers |
| **Graceful degradation** | Losing features in a planned order instead of dying all at once |
| **Headroom** | Spare capacity kept for spikes and failures |
| **Heartbeat** | A regular "I am alive" signal between nodes |
| **HPA** | Horizontal pod autoscaler: Kubernetes adding more pods under load |
| **Hybrid search** | Combining keyword and vector search for better retrieval |
| **Index** | A structure that makes lookups fast, at a cost to writes and space |
| **Jitter** | Randomness added to timing so work does not arrive in sync |
| **Kubernetes** | A system that schedules and restarts containers across servers |
| **Leader lease** | Time-limited leadership that expires if the leader stalls |
| **Load shedding** | Refusing new work early to protect what is already running |
| **Lock contention** | Waiting time caused by many tasks fighting over one lock |
| **Log-structured merge** | A storage design that writes fast and rewrites in the background |
| **Materialised view** | A saved query result, kept up to date for fast reads |
| **Message broker** | A middleman that stores and forwards messages between services |
| **Metrics cardinality** | How many unique series your labels create |
| **Mutual TLS** | Both sides of a connection show certificates to each other |
| **N+1 queries** | One query, then one per item: the classic hidden slowness |
| **Optimistic concurrency** | Read, write, and fail if someone changed it first |
| **Outbox pattern** | Commit your event in the same transaction as your data, relay it later |
| **p95** | The time within which 95% of requests finish |
| **Poison message** | A message that crashes every consumer that touches it |
| **Provisioned concurrency** | Pre-warmed serverless instances you pay for whether used or not |
| **Proxy** | A middle server that forwards requests |
| **Raft** | The most-used consensus algorithm, built to be understandable |
| **Rate limiter** | A cap on how many requests a client may make per window |
| **Read amplification** | One logical read causing many physical reads |
| **Read replica** | A copy of a database that serves reads and lags slightly |
| **Reconciliation** | A job that compares two systems and repairs the differences |
| **Red herring** | A clue that looks relevant but wastes investigation time |
| **Residency** | Keeping data inside the country or region the law requires |
| **Retry amplification** | Layers of retries multiplying into a storm |
| **Retry budget** | A cap on total retries so failures cannot be multiplied |
| **Rollback** | Returning to the last known good version |
| **Row-level security** | The database itself hides rows the user must not see |
| **Saga** | A long transaction as local steps, each with a compensating action |
| **Sampling** | Keeping a fraction of traces to control cost |
| **Schema registry** | The shared contract for event formats, with compatibility rules |
| **Sequence number** | A rising number that orders events and detects gaps |
| **Service mesh** | A sidecar layer handling retries, TLS and routing for services |
| **Session affinity** | Routing a user back to the same server each time |
| **Shadow traffic** | Copying real requests to a new system without returning answers |
| **Shard** | A horizontal slice of data on its own node |
| **Sidecar** | A helper container attached to each service instance |
| **SLA** | The reliability promise with consequences, usually money |
| **SLI** | The measured signal your SLO is computed from |
| **Smoke test** | A quick pass/fail check after every deploy |
| **Snapshot** | A frozen, restorable copy of a dataset at a point in time |
| **Sticky session** | Sending a user to the same server, a scaling liability |
| **Sync vs async** | Waiting for the answer versus continuing without it |
| **Throttling** | Deliberately slowing or rejecting clients over their allowance |
| **Time-to-live** | How long a record stays valid before expiring |
| **Token bucket** | Refill tokens at a rate; each request costs one |
| **Trace** | The recorded path of one request through every span |
| **Two-phase commit** | Prepare, then commit, so multiple stores agree atomically |
| **Vector index** | A structure that finds similar embeddings quickly |
| **Version pinning** | Fixing dependency versions so builds are reproducible |
| **Warm cache** | Pre-filling a cache before traffic arrives |
| **Watermark** | A marker saying "all events before this time have arrived" |
| **Webhook** | An HTTP call that pushes an event to another system |
| **Write amplification** | One logical write causing many physical writes |
| **Zero-downtime migration** | A schema change done in expand, backfill and contract steps |
| **ABAC** | Access decided by attributes of user, resource and context, not a fixed role |
| **Causal consistency** | Everyone sees related changes in the order that caused them |
| **Chargeback** | A cardholder disputing a transaction through their bank |
| **Deprecation window** | The agreed time an old API version keeps working before removal |
| **Distributed cron** | Schedules run by many servers, exactly once per due time |
| **Double-entry ledger** | Every transaction recorded as matching debits and credits that sum to zero |
| **Error budget** | The failures you may still spend before breaching the SLO |
| **Event store** | A database whose records are immutable events, append-only |
| **Eventual consistency** | Replicas agree later, not at write time |
| **Fault injection** | Deliberately breaking a dependency to test the response |
| **Game day** | A rehearsed failure drill with the whole team watching |
| **HNSW** | A graph-based vector index that trades a little recall for a lot of speed |
| **Hot key** | One key taking disproportionate traffic and heating one shard |
| **Hybrid logical clock** | Timestamps that combine wall time with a counter so events order correctly |
| **Isolation level** | How strictly a database hides other transactions' uncommitted work |
| **Last-write-wins** | Resolving conflicting edits by keeping whichever has the newer timestamp |
| **Lamport clock** | A counter that orders events across machines by causality, not wall time |
| **Leader election** | Choosing one node to coordinate while the others stand by |
| **Lease** | A time-limited grant that expires, so a crashed holder cannot block others |
| **Leaky bucket** | Requests leave a bucket at a fixed rate; overflow is rejected |
| **Linearizability** | Every operation appears to happen instantly at one point between start and finish |
| **Monotonic clock** | A clock that only moves forward, right for measuring elapsed time |
| **MVCC** | Multiple versions of a row kept so readers never block writers |
| **Operational transformation** | Merging concurrent edits by transforming each against the others |
| **Outlier ejection** | Removing a misbehaving backend from the pool until it recovers |
| **Payout** | Money your platform sends out, such as seller remittances |
| **Phantom read** | A repeat query returning new rows another transaction inserted |
| **Pessimistic locking** | Taking the lock before editing, so conflicts wait instead of failing |
| **Policy as code** | Access rules stored and tested like software, not edited in a console |
| **Projection** | A read model built by folding events into a queryable shape |
| **Quota** | The total allowance a client may consume in a period, separate from burst rate |
| **RBAC** | Permissions grouped into roles, and people assigned roles |
| **Recall** | The share of relevant items your search actually returns |
| **Request coalescing** | Collapsing identical concurrent requests into one upstream call |
| **Reranker** | A slower, sharper model that reorders the top search candidates |
| **Semantic cache** | Serving a stored answer when a new question is similar enough |
| **Serializable** | The strictest isolation: concurrent transactions run as if queued one by one |
| **Settlement** | The final movement of money between banks after authorisation |
| **Skewed partition** | One partition holding far more data or traffic than its peers |
| **Sliding window counter** | A rate limit over a rolling window, not fixed calendar buckets |
| **Snapshot isolation** | Each transaction reads one consistent snapshot taken at its start |
| **Steady state** | The measurable signals that say your system is healthy right now |
| **Thundering herd** | Many clients hammering at once when a shared resource recovers |
| **Tombstone** | A delete marker that spreads so the deletion outlives the data |
| **Upcasting** | Rewriting old event versions to the current schema when reading |
| **Vector clock** | Per-node counters that detect whether two edits are concurrent |
| **Work stealing** | Idle workers taking queued tasks from busier peers |
| **Write skew** | Two transactions write disjoint rows and together break a rule neither violates alone |
| **Write-ahead log** | Append changes to a log before applying them, so crashes replay safely |

## AI and GenAI terms

| Term | Plain meaning |
|---|---|
| **Context window** | How much text a model can consider at once, measured in tokens |
| **System prompt** | The standing instructions that shape every reply |
| **Embedding** | A list of numbers that captures a text's meaning for similarity search |
| **RAG** | Retrieval-augmented generation: fetch documents first, then answer from them |
| **Prompt injection** | Text that hijacks a model's instructions, treating content as commands |
| **Temperature** | A dial for randomness: low is predictable, high is creative |
| **Fine-tuning** | Extra training that bakes a behaviour into the model |
| **Distillation** | Training a small cheap model to imitate a big one |
| **Quantisation** | Storing model weights in fewer bits to cut memory and cost |
| **Prefix caching** | Reusing computed state for the shared start of many prompts |
| **Inference** | Running the trained model to produce output |
| **Tool calling** | The model asking your code to run a function with arguments |
| **Hallucination** | A confident answer that is simply wrong |
| **Grounding** | Tying answers to retrieved, checkable sources |
| **Eval** | A test set with known good answers, run before and after changes |

## Dojo card
- **Mental model:** Shared words make shorter design reviews.
- **Practice:** Cover one column and explain the other aloud.
