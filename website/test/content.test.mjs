import test from 'node:test'
import assert from 'node:assert'
import fs from 'node:fs'
import { questions } from '../src/questions.ts'
import { incidents } from '../src/incidents.ts'
import { duels } from '../src/duels.ts'
import { cases } from '../src/investigations.ts'
const dir = 'public/content', files = fs.readdirSync(dir)
const skip = ['home.md', 'katas.md', 'refarch.md', 'casebook.md', 'tutorials.md', 'downloads.md']
test('topic pages have a Dojo card', () => files.filter(f => !skip.includes(f)).forEach(f => assert.match(fs.readFileSync(`${dir}/${f}`, 'utf8'), /## Dojo card/, f)))
test('every content page is registered in main.tsx', () => {
  const src = fs.readFileSync('src/main.tsx', 'utf8')
  const block = src.slice(src.indexOf('const pages'), src.indexOf("const pages") + 4000)
  const keys = [...block.matchAll(/([a-z]+): '/g)].map(m => m[1])
  files.filter(f => f !== 'home.md' && f !== 'downloads.md').forEach(f => assert.ok(keys.includes(f.replace('.md', '')), `${f} missing from pages map`))
})
test('internal and download links resolve', () => files.forEach(f => {
  const text = fs.readFileSync(`${dir}/${f}`, 'utf8')
  for (const [, page] of text.matchAll(/\]\(#\/([a-z]+)\)/g)) assert.ok(['quiz', 'game'].includes(page) || files.includes(`${page}.md`), `${f}: ${page}`)
  for (const [, path] of text.matchAll(/\]\((downloads\/[^)]+)\)/g)) assert.ok(fs.existsSync(`public/${path}`), path)
}))
test('quiz answers are valid', () => questions.forEach(q => assert.ok(q[2][q[3]] !== undefined, q[1])))
test('quiz deck is sizeable', () => assert.ok(questions.length >= 500, `only ${questions.length} questions`))
test('quiz options are distinct and complete', () => questions.forEach(q => { assert.equal(q[2].length, 3, q[1]); assert.equal(new Set(q[2]).size, 3, q[1]); assert.ok(q[4].length > 5, q[1]) }))
test('quiz questions are unique', () => assert.equal(new Set(questions.map(q => q[1])).size, questions.length))
test('quiz answer positions stay balanced', () => {
  const counts = [0, 0, 0]
  questions.forEach(q => counts[q[3]]++)
  counts.forEach((c, i) => assert.ok(c >= questions.length * 0.25, `answer index ${i} used only ${c} times`))
})
test('quiz topics all have at least four questions', () => {
  const byTopic = {}
  questions.forEach(q => { byTopic[q[0]] = (byTopic[q[0]] ?? 0) + 1 })
  Object.entries(byTopic).forEach(([t, n]) => assert.ok(n >= 4, `${t}: ${n}`))
})
test('incident deck is well formed and sizeable', () => {
  assert.ok(incidents.length >= 100, `only ${incidents.length} incidents`)
  incidents.forEach(([alert, choices, lesson]) => {
    assert.equal(choices.length, 3, alert)
    assert.equal(new Set(choices).size, 3, alert)
    assert.ok(alert.length > 10 && lesson.length > 10, alert)
  })
})
test('duels are well formed and balanced', () => {
  assert.ok(duels.length >= 60, `only ${duels.length} duels`)
  duels.forEach(d => {
    assert.ok(['a', 'b'].includes(d.better))
    assert.ok(d.scenario.length > 15 && d.a.length > 3 && d.b.length > 3 && d.why.length > 15, d.scenario)
  })
  const aWins = duels.filter(d => d.better === 'a').length
  assert.ok(aWins >= duels.length * 0.3 && aWins <= duels.length * 0.7, `a wins ${aWins}/${duels.length}`)
})
test('investigations have exactly one correct choice per step', () => {
  assert.ok(cases.length >= 8, `only ${cases.length} cases`)
  cases.forEach(c => {
    assert.ok(c.steps.length >= 3, c.name)
    c.steps.forEach(s => {
      assert.equal(s.choices.length, 3, c.name)
      assert.equal(s.choices.filter(([, ok]) => ok).length, 1, c.name)
    })
    assert.ok(c.debrief.length > 20, c.name)
  })
})
