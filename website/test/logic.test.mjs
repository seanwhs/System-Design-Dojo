import test from 'node:test'
import assert from 'node:assert'
import { waves, waveNames, cost, problems, scenarios, missed, slo, queueWait, sharding, llmCost, cacheMath, fanout, budgetStep, budgetGrade, budgetFresh, BUDGET_TOTAL } from '../src/logic.ts'
import { sequences, gradeOrder } from '../src/sequences.ts'
// [server, cache, replica, queue, cdn] per wave
const wins = [[1,1,0,0,0],[2,1,0,0,0],[4,1,1,0,0],[5,1,1,1,1],[7,1,2,1,1],[11,2,1,1,1],[15,2,1,1,1],[15,2,1,2,1],[5,0,5,1,1],[15,2,1,2,1],[14,2,1,2,1],[3,1,1,0,1],[5,0,5,1,1],[15,2,1,2,1],[5,1,1,1,1],[9,2,1,1,1],[4,1,1,0,0],[15,2,2,2,1]]
test('every wave is winnable within budget', () => wins.forEach(([server,cache,replica,queue,cdn], i) => {
  const b = { server, cache, replica, queue, cdn }
  assert.deepEqual(problems(b, waves[i]), [])
  assert.ok(cost(b) <= waves[i][2], `wave ${i} over budget`)
}))
test('every wave has a name', () => assert.equal(waveNames.length, waves.length))
test('an empty design fails', () => assert.ok(problems({server:0,cache:0,replica:0,queue:0,cdn:0}, waves[0]).length))
test('wave 12 punishes keeping a dead cache', () => {
  const withCache = { server: 5, cache: 2, replica: 5, queue: 1, cdn: 1 }
  assert.ok(cost(withCache) > waves[12][2])
  assert.deepEqual(problems({ server: 5, cache: 0, replica: 5, queue: 1, cdn: 1 }, waves[12]), [])
})

import { measure } from '../src/logic.ts'
test('each trade-off round is winnable', () => [[0,false,'single'],[1,true,'passive'],[0,true,'active']].forEach(([replicas,cache,region], i) =>
  assert.deepEqual(missed({ replicas, cache, queue: false, region }, scenarios[i]), [])))
test('every new scenario is winnable by some design', () => scenarios.slice(3).forEach((s, i) => {
  const winnable = [0,1,2].some(replicas => [false,true].some(cache => [false,true].some(queue => ['single','passive','active'].some(region =>
    missed({ replicas, cache, queue, region }, s).length === 0))))
  assert.ok(winnable, s.name)
}))
test('limits are inclusive', () => {
  const d = { replicas: 0, cache: false, queue: false, region: 'single' }
  assert.deepEqual(missed(d, { name: '', ...measure(d) }), [])
})

import { availability } from '../src/logic.ts'
test('availability: series multiplies, copies add nines', () => {
  assert.ok(Math.abs(availability([99, 99], 1).percent - 98.01) < 1e-9)
  assert.ok(Math.abs(availability([99], 2).percent - 99.99) < 1e-9)
})

import { sprintQuestion } from '../src/logic.ts'
test('sprint questions include their answer among three distinct options', () => { for (let i = 0; i < 200; i++) { const q = sprintQuestion(); assert.ok(q.options.includes(q.right)); assert.equal(new Set(q.options).size, 3) } })

test('slo budget converts a target into requests and minutes', () => {
  const s = slo(99.9, 2_000_000)
  assert.equal(s.budgetRequests, 2000)
  assert.ok(Math.abs(s.budgetMinutes - 43.2) < 1e-9)
  assert.equal(slo(100, 1000).budgetRequests, 0)
})

test('queueing: known M/M/2 value, and overload explodes', () => {
  const r = queueWait(10, 0.1, 2) // a=1, rho=0.5, Erlang C = 1/3
  assert.ok(Math.abs(r.waitSeconds - 1/30) < 1e-9)
  assert.ok(Math.abs(r.rho - 0.5) < 1e-12)
  assert.ok(queueWait(10, 0.1, 1).waitSeconds === Infinity)
  assert.ok(queueWait(25, 0.1, 2).waitSeconds === Infinity)
})

test('sharding: sizes grow with days and replicas', () => {
  const s = sharding(1e9, 800, 2e6, 730, 200, 3)
  // future rows = 1e9 + 1.46e9 = 2.46e9 rows x 800 B = 1.968e12 B = 1968 GB
  assert.ok(Math.abs(s.totalGb - 1968) < 1e-6)
  assert.equal(s.shards, 10)
  assert.ok(Math.abs(s.perShardGb - 196.8) < 1e-9)
  assert.equal(s.shardCountWithReplicas, 30)
})

test('llm cost: cache hits use the discounted price', () => {
  const noCache = llmCost(1000, 1_000_000, 0, 1, 0, 0, 0.5)
  assert.ok(Math.abs(noCache.daily - 1000) < 1e-9)
  const half = llmCost(1000, 1_000_000, 0, 1, 0, 50, 0.5)
  assert.ok(Math.abs(half.daily - 750) < 1e-9)
  assert.ok(Math.abs(llmCost(0, 100, 100, 1, 1).daily) === 0)
})

test('error budget game: steady shipping with hardening earns the best grade', () => {
  const always = () => 0.99
  let s = budgetFresh()
  for (let i = 0; i < 8; i++) s = budgetStep(s, 'ship', always)
  while (s.day < 30) s = budgetStep(s, 'harden', always)
  assert.equal(s.features, 8)
  assert.equal(s.spent, 0)
  assert.match(budgetGrade(s), /^S/)
})
test('error budget game: all-out risky shipping exhausts the budget', () => {
  const always = () => 0.01
  let s = budgetFresh()
  for (let i = 0; i < 30 && !s.over; i++) s = budgetStep(s, 'risky', always)
  assert.ok(s.spent >= BUDGET_TOTAL, `spent ${s.spent}`)
  assert.match(budgetGrade(s), /^C/)
  assert.ok(s.day < 30)
})
test('error budget game: pause days never add features', () => {
  const never = () => 0.99
  let s = budgetStep(budgetFresh(), 'pause', never)
  assert.equal(s.features, 0)
  assert.equal(s.spent, 0)
  assert.equal(s.risk, 0)
})

test('cache math: misses, expiry load and a coalesced stampede', () => {
  const c = cacheMath(20000, 95, 3600, 200000, 10)
  assert.ok(Math.abs(c.missesPerSec - 1000) < 1e-9)
  assert.ok(Math.abs(c.refreshPerSec - 200000 / 3600) < 1e-9)
  assert.equal(c.burst, 200000)
  assert.equal(c.coalescedBurst, 20000)
  assert.equal(cacheMath(10000, 0, 60, 100, 1).missesPerSec, 10000)
})

test('fan-out: the celebrity shift moves writes to reads', () => {
  const f = fanout(1000000, 300, 500, 50000000, 200000)
  assert.equal(f.pushWrites, 300000000)
  assert.equal(f.celebrityWrites, 25000000000)
  assert.equal(f.hybridWrites, 999500 * 300 + 500)
  assert.equal(f.hybridReads, 500 * 200000)
})

test('sequences are well formed and gradeOrder finds the first mistake', () => {
  assert.ok(sequences.length >= 14, `only ${sequences.length} sequences`)
  sequences.forEach(s => {
    assert.ok(s.steps.length >= 5 && s.steps.length <= 7, s.name)
    assert.equal(new Set(s.steps).size, s.steps.length, s.name)
    assert.ok(s.blurb.length > 15, s.name)
  })
  assert.equal(new Set(sequences.map(s => s.name)).size, sequences.length)
  const g = gradeOrder(['a', 'c', 'b'], ['a', 'b', 'c'])
  assert.equal(g.correctCount, 1)
  assert.equal(g.firstWrong, 1)
  assert.equal(gradeOrder(['a', 'b', 'c'], ['a', 'b', 'c']).correctCount, 3)
})
