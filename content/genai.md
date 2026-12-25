# GenAI systems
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
