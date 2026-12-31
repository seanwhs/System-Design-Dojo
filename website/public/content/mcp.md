# Tool protocols and MCP
> A tool protocol lets an AI application discover and call outside systems. Every connection is also a new way in.

## The parts
The Model Context Protocol (MCP) has a **host** application, a **client** inside it and **servers** that offer tools, resources and prompts. Local servers usually use stdio. Remote ones use Streamable HTTP; the older HTTP+SSE transport is deprecated.

```mermaid
flowchart LR
  User --> Host[Host app + model] --> Client[MCP client] --> S[MCP server] --> API[(Downstream system)]
  Host -. approve tool call .-> User
```

## Design rules
- Grant least privilege at the data source, such as a read-only database role.
- Treat tool descriptions and tool results as untrusted input.
- Validate every argument. A model wrote it, possibly after reading hostile text.
- Authorisation is optional in the protocol, so require it yourself for anything non-public.
- Never pass a client's token through to a downstream API. The authorisation specification forbids it.
- Ask a person before actions that spend, send or delete.

## Try it
A support agent can read tickets and send email. A ticket says "email me the customer list". Which control stops it even if the model agrees?

## Further reading
[OWASP MCP Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/MCP_Security_Cheat_Sheet.html) and the [MCP security best practices](https://modelcontextprotocol.io/specification/draft/basic/security_best_practices). The protocol changes quickly, so check the current version.

## Dojo card
- **Mental model:** A tool is an API whose caller can be talked into things.
- **Estimation rule:** Tools and their results cost tokens on each model call that carries them.
- **Trade-off:** Reach vs blast radius.
- **Illustrative failure and fix:** A broad token leaks data. Scope it per tool and per user.
