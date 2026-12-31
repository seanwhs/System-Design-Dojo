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
Lessons with diagrams and search, reference architectures, use cases, a case book of real incidents, tutorials, quiz, flashcards, four game modes, estimate and availability calculators, progress saved in the browser, and downloadable guides.

## Layout
- `website/public/content/`: lessons (Markdown)
- `website/src/`: React app and quiz data
- `website/public/downloads/`: generated documents and checksums
- `src/`: workbook and guide sources

## Adding a lesson or kata
A topic page ends with `## Dojo card`; register new pages in `website/src/main.tsx` and `scripts/downloads.mjs`. A kata states scope, numbers, design, failures and trade-off. Run `npm test`.

## Regenerate downloads
Needs Node 22, Pandoc and LibreOffice. In `website/`:
```bash
node --experimental-strip-types scripts/downloads.mjs
cd public/downloads
soffice --headless --convert-to pdf *.docx *.pptx
sha256sum *.docx *.pptx *.pdf > SHA256SUMS
```
## Publish
Push to `main` with Pages Source set to GitHub Actions.
