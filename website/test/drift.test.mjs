import test from 'node:test'
import assert from 'node:assert'
import fs from 'node:fs'
import { sourceHash } from '../scripts/sources.mjs'
import { estimate } from '../src/logic.ts'
test('downloads were rebuilt after the last content change', () => assert.equal(fs.readFileSync('public/downloads/SOURCES.sha256', 'utf8').trim(), sourceHash()))
test('estimate arithmetic', () => assert.equal(estimate(86400, 3, 1000, 10, 1, 90)['Peak requests/s'], 3))
