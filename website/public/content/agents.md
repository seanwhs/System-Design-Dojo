# AI agents

## Loop with limits
An agent lets a model choose a step, call a tool, read the result and repeat. If the steps are known in advance, use a fixed workflow: it is cheaper and easier to test.

```mermaid
flowchart LR
  U[Goal] --> M[Model plans] --> P{Policy check} -->|allowed| T[Tool] --> M
  P -->|risky| H[Human approval] --> T
  M --> D[Answer]
```

- **Least agency:** only the tools, data and autonomy the task needs, using the user’s permissions.
- **Untrusted input:** web pages, files and tool results can carry instructions. Enforce policy in code, not in the prompt.
- **Safe actions:** idempotency keys, approval for irreversible steps, a way to undo.
- **Bounds:** cap steps, time and spend; give a kill switch.
- **Trace:** record each model call, tool call and approval.

OWASP’s [Top 10 for Agentic Applications](https://genai.owasp.org/2025-12-09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/) lists risks such as goal hijack and tool misuse.

## Dojo card
**Remember:** the model proposes, your system decides. **Trade-off:** more autonomy means less predictability.
