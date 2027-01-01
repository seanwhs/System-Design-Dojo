# GenAI systems

## GenAI explained
A language model predicts the next **token**, a piece of text. It can sound certain and be wrong. **RAG** works like an open-book exam: fetch relevant passages, then ask the model to answer from them.

**Why:** answers can use private and current facts. **When not:** exact calculations and fixed rules belong in ordinary code. **Limit:** retrieval reduces unsupported answers but does not remove them.

<div class="deep">

### Deep dive: cost of context
10,000 requests a day with 6,000 input tokens each is 60 million input tokens daily. Retrieving fewer, better passages lowers cost and often improves focus.
</div>

## Retrieval-augmented generation
```mermaid
flowchart LR
  subgraph Index
    D[Documents] --> Ch[Chunk] --> Em[Embed] --> V[(Vector index)]
  end
  Q[Question] --> Ret[Retrieve with access filter] --> V
  V --> Rank[Rerank] --> LLM --> G[Guardrails] --> A[Cited answer]
```
Evaluate retrieval (recall@k) separately from generation (groundedness). Treat retrieved text as untrusted, because it can carry prompt injection.

## Model serving
```mermaid
flowchart LR
  C[Client] --> GW[Gateway: auth, quota] --> Rt{Router}
  Rt --> Small[Small model]
  Rt --> Large[Large model]
  Small & Large --> Stream[Token stream]
```
Watch time to first token, tokens per second and cost per request. Continuous batching raises GPU throughput. Cache carefully and never share private answers across users. Agents need least-privilege tools, step limits and human approval for risky actions.

## Choose the approach
| Need | Start with |
|---|---|
| Fixed rules | Ordinary code |
| Better instructions | Prompting |
| Private or changing facts | Retrieval |
| Consistent behaviour or format | Fine-tuning |

## Agent loop
```mermaid
flowchart LR
  Goal --> Plan[Model picks action] --> Policy{Allowed?}
  Policy -->|yes| Tool --> Obs[Observe] --> Plan
  Policy -->|risky| Human[Approval]
  Human --> Tool
  Plan --> Done[Answer or step limit]
```
## Evaluation and release
Keep a versioned test set with hard and hostile cases. Compare quality, safety, latency and cost, then canary. Log model and prompt versions.

**Use cases:** support assistant, code review helper, document extraction with human review, and content moderation with appeals.

## More use cases
| Situation | Approach | Trade-off |
|---|---|---|
| Invoice extraction | Structured output, validation, human review | Review effort |
| Support chat | RAG with handover to a person | Index upkeep |
| Code review helper | Suggestions only, tests decide | False alarms |


## Dojo card
- **Mental model:** Output is a prediction.
- **Estimation rule:** Tokens/day = requests x tokens per request.
- **Trade-off:** Quality vs latency and cost.
- **Illustrative failure and fix:** Stale index gave old policy. Sync deletions and versions.
