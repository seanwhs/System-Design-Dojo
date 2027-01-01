import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { questions } from '../src/questions.ts'
const order = 'home foundations networking scaling caching data storage partitioning replication consistency distributed consensus idempotency async queueing workflows pipelines realtime streaming geo architecture dataarch multitenancy secarch auth privacy gateway edge reliability observability security delivery cost capacity platform resilience migrations genai inference agents mcp search interview katas refarch casebook tutorials paths glossary'.split(' ')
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
