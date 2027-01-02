import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { questions } from '../src/questions.ts'
const order = 'home foundations networking scaling caching data storage txns partitioning replication consistency distributed consensus time idempotency async queueing ratelimit workflows cqrs scheduling streaming pipelines realtime crdts geo architecture dataarch multitenancy payments secarch auth authz privacy gateway apidesign edge reliability observability security delivery cost capacity platform mesh resilience chaos migrations genai inference vectors agents mcp search interview katas refarch casebook tutorials paths glossary'.split(' ')
const book = order.map(f => fs.readFileSync(`public/content/${f}.md`, 'utf8').replace(/^<\/?div.*$/gm, '')).join('\n\n')
const quiz = key => questions.map(([t, q, o, a, w], i) => `**${i + 1}. (${t}) ${q}**\n\n${o.map(x => `- ${x}`).join('\n')}\n${key ? `\nAnswer: ${o[a]}. ${w}\n` : ''}`).join('\n')
const src = f => fs.readFileSync(`../src/${f}.md`, 'utf8')
const out = {
  'dojo-book': book,
  workbook: `${src('workbook')}\n\n# Quiz practice\n${quiz(false)}`,
  'trainer-guide': `${src('trainer-guide')}\n\n# Quiz answer key\n${quiz(true)}`,
  scorecard: src('scorecard'),
  'student-guide': `${src('student-guide')}\n\n${book}`,
  'slide-deck': book.replace(/```mermaid[\s\S]*?```/g, '*Diagram: see the Dojo site.*')
}
for (const [name, text] of Object.entries(out)) {
  fs.writeFileSync(`/tmp/${name}.md`, text)
  execSync(`pandoc /tmp/${name}.md --metadata date=${new Date().toISOString().slice(0, 10)} ${name === 'slide-deck' ? '--slide-level=2' : ''} -o public/downloads/${name}.${name === 'slide-deck' ? 'pptx' : 'docx'}`)
}
const { createHash } = await import('node:crypto')
fs.writeFileSync('public/downloads/SHA256SUMS', fs.readdirSync('public/downloads').filter(f => f !== 'SHA256SUMS').map(f => `${createHash('sha256').update(fs.readFileSync(`public/downloads/${f}`)).digest('hex')}  ${f}`).join('\n') + '\n')

const { sourceHash } = await import('./sources.mjs')
fs.writeFileSync('public/downloads/SOURCES.sha256', sourceHash() + '\n')
