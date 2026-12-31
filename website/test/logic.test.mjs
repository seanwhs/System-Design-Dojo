import test from 'node:test'
import assert from 'node:assert'
import { waves, cost, problems } from '../src/logic.ts'
const wins = [[1,1,0,0],[2,1,0,0],[4,1,1,0],[7,2,1,1],[11,2,1,1]]
test('every wave is winnable within budget', () => wins.forEach(([server,cache,replica,queue], i) => {
  const b = { server, cache, replica, queue }
  assert.deepEqual(problems(b, waves[i]), [])
  assert.ok(cost(b) <= waves[i][2])
}))
test('an empty design fails', () => assert.ok(problems({server:0,cache:0,replica:0,queue:0}, waves[0]).length))

import { measure, scenarios, missed } from '../src/logic.ts'
test('each trade-off round is winnable', () => [[0,false,'single'],[1,true,'passive'],[0,true,'active']].forEach(([replicas,cache,region], i) =>
  assert.deepEqual(missed({ replicas, cache, queue: false, region }, scenarios[i]), [])))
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
