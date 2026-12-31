# Safe retries and idempotency
> A timeout means you do not know what happened. Make trying again harmless.

## The pattern
The client creates one key per intended action and sends it with every retry. The server stores the key with the result, under a unique constraint, in the same transaction as the change.

```mermaid
sequenceDiagram
  Client->>API: POST /payments (key k1)
  API->>DB: save k1 and payment together
  API--xClient: reply lost
  Client->>API: retry (key k1)
  API->>Client: stored result, no second charge
```

## Details that matter
- Reject a reused key that arrives with a different request body.
- Handle two copies arriving at once: let the unique constraint pick one.
- Keep keys longer than the longest retry window.
- Retry with exponential backoff and jitter, and limit attempts.
- Retry at one layer. Three layers of three attempts can make 27 calls.

## Try it
An email worker crashes after sending but before acknowledging the message. What can you promise the user, and what can you not?

## Dojo card
- **Mental model:** At-least-once delivery plus idempotent handling gives one effect.
- **Estimation rule:** Worst-case calls = attempts raised to the number of layers.
- **Trade-off:** Safety vs storing and checking keys.
- **Illustrative failure and fix:** Double charge after a timeout. Add an idempotency key.
