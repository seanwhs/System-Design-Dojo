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
