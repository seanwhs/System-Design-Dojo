# Privacy by design

> Privacy is an architecture problem: data flows to every store that can hold it, and deletion must flow too.

## Classify before you design
| Tier | Examples | Handling |
|---|---|---|
| Public | Published prices, documentation | No restrictions |
| Internal | Metrics, feature flags | Staff access only |
| Personal | Email, address, user ID | Minimise, control access, plan erasure |
| Sensitive | Health, payments, precise location | Encrypt, audit access, residency rules |
Classification decides storage, logging, retention and who may read. It is a design input, not paperwork: a field marked sensitive must never appear in a debug log.

## Minimise and bound the purpose
Collect the least data that serves the stated purpose, and use it for that purpose only. Architecture consequences:
- **Do not log PII:** logs are copied widely and live long. Log user ID, not email.
- **Do not put PII in URLs:** URLs land in access logs, browser history, referrer headers and screenshots. Use opaque IDs.
- **Do not put PII in event payloads you cannot delete:** an analytics event replicated to five systems is five deletion problems.

<div class="deep">

### Deep dive: why warehouse deletion fails
The request lands, your job deletes the rows from the warehouse, and the data still exists: nightly snapshots for the last 30 days each hold a full copy, plus old partitions, the lake's raw bronze layer, and any ML training set frozen last quarter. Deleting the live table satisfies nobody. Either the pipeline rebuilds outputs from a log that honours deletes, or the data is encrypted per subject so destroying the key renders every snapshot unreadable.
</div>

## Right to erasure
Erasure is a propagation problem: one request becomes deletes in caches, search indexes, backups, analytics tables, data lakes and ML artefacts.
```mermaid
flowchart LR
  R[Erasure request] --> DB[(Primary database)]
  R --> C[(Caches)]
  R --> B[(Backups)]
  R --> A[(Analytics)]
  R --> M[(ML training sets)]
  V[Verify and record] -.-> R
```
Set an SLA, commonly 30 days, and treat "erased" as a status with evidence, not an assumption. Map the copy list before the first request arrives, because finding it afterwards is the incident.

## Crypto-shredding
Encrypt each subject's data with its own data key and store the mapping. Erasure destroys the key: every copy, including backups you cannot rewrite, becomes unrecoverable ciphertext. The cost is key management discipline, which pairs naturally with per-tenant keys in [multitenancy](#/multitenancy). It is the only cheap answer to data sitting in 90 days of snapshots.

## Retention schedules
| Store | Retention | Why |
|---|---|---|
| Raw clickstream | 90 days | Debugging and rebuilds |
| Application logs | 14 to 30 days | Incident work |
| Backups | 30 days | Recovery window |
| Financial records | 7 years | Legal requirement |
| ML training snapshots | Until retrained without them | Governance |
Enforce retention by automation, then verify quarterly that old data is actually gone.

## Residency and data boundaries
Some data may not leave a region, so build regional stacks: regional databases, caches and analytics, with global routing and no cross-region personal data by default. Replicated global services need care: replicate only what residency rules allow, and keep an inventory of every store holding personal data per region, because the audit will ask for it.

## Pseudonymisation and anonymisation
Pseudonymised data swaps identifiers for tokens; the mapping still exists, so it remains personal data and stays in scope for erasure. Anonymisation must be irreversible, which is harder than it looks: date of birth, postcode and sex together re-identify about 87% of the US population, the classic result. Small aggregates leak too, so set a minimum group size, such as 10.

## Audit, consent and reviews
Record who accessed which personal record and when, in tamper-evident logs, and make access reviews routine. Store consent as data: who consented, to what, when, and the policy version, then honour it in code, so withdrawn consent stops the pipeline, not just the email campaign. Add a privacy section to design docs: what is collected, where it flows, how it is deleted, and who signed off. See [secarch](#/secarch) for the security side of the same controls.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Debug logs include emails | Log user IDs, redact at source | Harder ad hoc support |
| Analytics needs journeys | Pseudonymised IDs with key escrow | Re-identification risk remains |
| Delete request arrives | Propagation workflow with SLA and evidence | Engineering and audit cost |
| New ML training set | Check lawful basis, retention and erasure | Model quality constraints |
| EU expansion | Regional stack with residency controls | Duplicate infrastructure |

## Dojo card
- **Mental model:** Deletion must propagate to every copy.
- **Estimation rule:** Copies of a field = systems it touches, times backups.
- **Trade-off:** Data utility vs erasability.
- **Illustrative failure and fix:** Delete ran, but 30 nightly snapshots kept the rows. Encrypt per subject and shred keys.
