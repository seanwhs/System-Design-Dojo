# System Design Dojo
## Quick start
```bash
cd website
npm ci
npm test
npm run dev
```
Production preview: `npm run build && npx vite preview`

## Features
60 lessons with diagrams, deep-dive views and search, 28 reference architectures, a 61-use-case library, a casebook of 22 real incidents, 19 hands-on tutorials, a ~175-term glossary, role-based learning paths, 500+ quiz questions, flashcards, seven calculators (estimate, SLO budget, queueing, sharding, LLM cost, cache & stampede, fan-out), eight game modes, belt progress saved in the browser, and downloadable guides.

### The games
| Mode | Skill |
|---|---|
| Trade-offs | Meet latency, cost, RPO/RTO and ops limits for 15 scenarios |
| Investigation | Multi-step incident triage across nine cases |
| On-call | 110 one-line incidents against the clock |
| Traffic | Survive 18 load waves on a budget, including cache outages |
| Sprint | Timed estimation drills |
| Error budget | Ship features for 30 days without exhausting 43 minutes |
| Design duel | Pick the better design and learn the deciding trade-off |
| Sequence | Order the steps of migrations, rollouts and incident response |

### Belt system
One point per completed lesson; three for scoring 2,500 in Traffic; three for 8/10 in Sprint. White (0), Yellow (8), Orange (18), Green (28), Blue (38), Brown (48), Black (58).

## Layout
- `website/public/content/`: lessons (Markdown)
- `website/src/`: React app, quiz data, game data (`incidents.ts`, `duels.ts`, `investigations.ts`, `sequences.ts`) and pure game logic (`logic.ts`, kept JSX-free so tests can import it)
- `website/public/downloads/`: generated documents and checksums
- `src/`: workbook and guide sources
- `website/test/`: content, drift and logic tests

## Adding a lesson or kata
A topic page ends with `## Dojo card`; register new pages in `website/src/main.tsx` (pages map and a stage) and in the book order inside `scripts/downloads.mjs`. A kata states scope, numbers, design, failures and trade-off. Run `npm test`; it checks Dojo cards, link resolution, page registration, quiz shape, balance and uniqueness, and the data files behind the games.

## Regenerate downloads
Needs Node 22, Pandoc and LibreOffice. In `website/`:
```bash
node --experimental-strip-types scripts/downloads.mjs
cd public/downloads
soffice --headless --convert-to pdf *.docx *.pptx
sha256sum *.docx *.pptx *.pdf > SHA256SUMS
```
The drift test compares `SOURCES.sha256` with a hash of the markdown and quiz sources, so any content change requires regenerating both files.
## Publish
Push to `main` with Pages Source set to GitHub Actions.
