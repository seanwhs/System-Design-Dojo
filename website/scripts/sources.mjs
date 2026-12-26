import fs from 'node:fs'
import { createHash } from 'node:crypto'
export function sourceHash() {
  const files = ['public/content', '../src'].flatMap(d => fs.readdirSync(d).filter(f => f.endsWith('.md') && f !== 'downloads.md').sort().map(f => `${d}/${f}`)).concat('src/questions.ts')
  const h = createHash('sha256')
  for (const f of files) h.update(f).update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'))
  return h.digest('hex')
}
