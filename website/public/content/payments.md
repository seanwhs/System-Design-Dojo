# Payments and ledgers

> Money bugs are forever: every entry is audited for years, so the ledger must be correct by construction, not by careful review.

## Why money bugs are forever
A lost order upsets one customer. A wrong balance upsets every future audit, because corrections are new transactions that must reconcile against the old ones, accountants close periods that must not move afterwards, and regulators can ask for years of history. Payments engineering optimises for provability: append-only records, derived balances, and a reconciliation job that catches divergence between your books and the provider's. The transaction mechanics underneath live in [txns](#/txns).

## The double-entry ledger
Every transfer is one entry that debits one account and credits another by the same amount. Charging 9.99 moves -999 minor units out of the customer account and +999 into the revenue account; a refund reverses it. The balance is derived — the sum of an account's entries — never a stored number that gets mutated in place. Entries are append-only and immutable: a mistaken entry is fixed by a new reversing entry, never by an edit, so the audit trail survives and the whole history stays replayable.

| Decision | Rule | Why |
|---|---|---|
| Amounts | Integer minor units: store 999, not 9.99 | Floats drift: 0.1 + 0.2 = 0.30000000000000004 |
| Entries | Append-only and immutable | Audit trail and replay |
| Balance | Derived from entries | One source of truth |
| Corrections | New reversing entries | Never lose what actually happened |

<div class="deep">

### Deep dive: the sum invariant
Double-entry gives you a self-check: summed over every account, all entries cancel to zero, because every debit has a matching credit. Run it as a daily job. If it drifts, some code wrote one leg of a transfer and not the other — a dual write without a transaction, or a crash between the two writes — and you have found it before it compounds into an unreconcilable month. The derived balance is a projection: the entries are the source of truth and any cached or reported balance can be rebuilt from them, the same split as [cqrs](#/cqrs). Design for replay from day one — account plus sequence keys, no updates, no deletes — and the invariant stays checkable forever.
</div>

## Charging money
Two rules: make every charge idempotent and split authorization from capture. The client generates an idempotency key per purchase and sends it on every attempt, including retries; the provider and your API return the original result for a repeated key instead of charging twice, the same contract as [idempotency](#/idempotency). Authorization reserves the money on the card without moving it; capture moves it — usually asynchronously, after fulfilment. An authorization hold expires, commonly within about 7 days (illustrative; scheme rules vary), so capture before it lapses.

```mermaid
flowchart LR
  C[Client charge request] --> API[API: idempotency key]
  API --> A[Provider authorization]
  A --> OK{Approved}
  OK -->|no| D[Decline recorded]
  OK -->|yes| O[Order accepted]
  O --> Q[Capture job queued at fulfilment]
  Q --> P[Provider capture]
  P --> L[(Ledger entries)]
  L --> Recon[Nightly reconciliation]
```

## SCA, refunds and disputes
In Europe, PSD2 requires strong customer authentication on card payments: when a 3DS challenge passes, fraud liability shifts from merchant to card issuer, and skipping the challenge means you eat the fraud. Risk-based exemptions keep most flows frictionless. Refunds are new transfers back, not mutations; authorization reversals cancel uncaptured holds so the customer's limit frees up. Disputes have a clock: a chargeback opens with a deadline to submit evidence — receipts, delivery proof, usage logs — then the issuer decides, and the outcome, win or loss plus its fee, lands in the ledger. Track dispute rate as a metric; card networks put merchants with elevated rates into monitoring programs.

## Reconciliation and provider outages
The provider sends a settlement file, typically daily, listing what actually settled with fees deducted. Reconcile three things: what you authorised, what you captured, what settled. Mismatches are routine — fees, currency conversion rounding, a capture the provider retried — and the job must be idempotent so a rerun does not double-post. Age unmatched items and escalate the old ones; a month of drift is how audits get expensive.

Providers fail. Route declines and outages to a fallback provider where you have one, queue captures for retry with backoff, and never paper over an outage by re-attempting without your own idempotency keys — provider-side keys do not transfer. Design the degrade path before the outage: orders may pause briefly, but a ledger that missed entries is the lasting damage.

## Numbers to remember
| Number | Meaning |
|---|---|
| 0.1 + 0.2 | 0.30000000000000004 in floating point; store minor units |
| About 7 days | Common authorization-hold expiry, illustrative |
| Up to 120 days | Chargeback window after the transaction |
| T plus 1 | Settlement file arrival, typically |
| 0.9% | Dispute rate that puts merchants into network monitoring |

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Subscription billing | Authorization then scheduled captures | Cards change mid-cycle |
| Marketplace payouts | Ledger accounts per seller | Payout scheduling complexity |
| Multi-currency | Per-currency accounts in minor units | Rounding rules per currency |
| Provider outage | Fallback routing, queued captures | Two providers to reconcile |


## Dojo card
- **Mental model:** The ledger is append-only history; balances are queries over it.
- **Estimation rule:** Sum of all entries is zero; any drift means a one-legged write.
- **Trade-off:** Capture speed vs authorization-hold expiry and dispute evidence quality.
- **Illustrative failure and fix:** A retry charged the customer twice. Idempotency key on every charge attempt.
