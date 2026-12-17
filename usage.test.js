const test = require('node:test')
const assert = require('node:assert/strict')
const { clean } = require('./usage')
const { summarize } = require('./public/stats')
const raw = require('./service-usage.json')
const rows = clean(raw)
test('one canonical observation per reported service day', () => {
  assert.equal(rows.length, 239)
  assert.equal(new Set(rows.map(r => r.service)).size, 8)
  assert.deepEqual(clean([...raw].reverse()).filter(r=>r.service==='payments-api'),
    rows.filter(r=>r.service==='payments-api'))
  assert.equal(rows.find(r=>r.service==='payments-api' && r.date==='2026-10-19').requests,95398)
})
test('missing measurements stay missing', () => {
  assert.equal(rows.filter(r=>r.p95_ms===null).length,2)
  const missing = rows.filter(r=>r.cost_usd===null)
  assert.equal(missing.length,1)
  assert.equal(summarize(missing).cost,null)
  assert.equal(summarize(rows).partial,true)
})
test('error rate uses total traffic', () => {
  assert.equal(summarize([{requests:1,errors:1},{requests:99,errors:0}]).rate,1)
  assert.equal(summarize([]).rate,null)
})
