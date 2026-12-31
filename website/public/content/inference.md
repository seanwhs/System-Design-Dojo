# LLM serving

## Why it differs
A model writes one token at a time, so requests are long, uneven and memory-hungry. **Prefill** reads the prompt; **decode** generates the reply. The **KV cache** keeps earlier attention state so it is not recomputed, and it often limits how many requests fit on a GPU.

```mermaid
flowchart LR
  C[Client] --> G[Gateway: auth, token limits] --> R[Cache-aware router]
  R --> A[Replica A] & B[Replica B]
  A & B -. streamed tokens .-> C
```

- **Continuous batching:** new requests join as others finish.
- **Prefix-aware routing:** shared system prompts go where they are already cached, balanced against load.
- **Measure:** time to first token, time per output token, queue depth, cache hit rate.
- **Protect:** cap tokens, bound queues, cancel generation on disconnect, fall back to a smaller model.

<div class="deep">

### Deep dive: sizing
By Little’s law, 20 requests/s lasting 6 s each means 120 in flight. If a replica holds 32 (an assumption to measure), you need 4, plus headroom for one failing.
</div>

## Dojo card
**Remember:** count tokens, not just requests. **Trade-off:** bigger batches raise throughput but can slow each reply.
