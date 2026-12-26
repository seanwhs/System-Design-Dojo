import test from 'node:test'
import assert from 'node:assert'
import fs from 'node:fs'
import { questions } from '../src/questions.ts'
const dir = 'public/content', files = fs.readdirSync(dir)
const skip = ['home.md', 'katas.md', 'refarch.md', 'casebook.md', 'tutorials.md', 'downloads.md']
test('topic pages have a Dojo card', () => files.filter(f => !skip.includes(f)).forEach(f => assert.match(fs.readFileSync(`${dir}/${f}`, 'utf8'), /## Dojo card/, f)))
test('internal and download links resolve', () => files.forEach(f => {
  const text = fs.readFileSync(`${dir}/${f}`, 'utf8')
  for (const [, page] of text.matchAll(/\]\(#\/([a-z]+)\)/g)) assert.ok(['quiz', 'game'].includes(page) || files.includes(`${page}.md`), `${f}: ${page}`)
  for (const [, path] of text.matchAll(/\]\((downloads\/[^)]+)\)/g)) assert.ok(fs.existsSync(`public/${path}`), path)
}))
test('quiz answers are valid', () => questions.forEach(q => assert.ok(q[2][q[3]] !== undefined, q[1])))
