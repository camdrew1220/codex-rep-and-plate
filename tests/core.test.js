import test from 'node:test'
import assert from 'node:assert/strict'
import { today, addDays, weekStart, validDay } from '../js/dates.js'
import { fresh } from '../js/db.js'
import { suggest } from '../js/targets.js'
import { parseBackup } from '../js/backup.js'

test('local days cross month, DST and year boundaries', () => {
  assert.equal(today(new Date(2026, 0, 1, 23, 59)), '2026-01-01')
  assert.equal(addDays('2024-03-01', -1), '2024-02-29')
  assert.equal(addDays('2026-03-08', 1), '2026-03-09')
  assert.equal(weekStart('2026-01-01'), '2025-12-28')
  assert.ok(!validDay('2025-02-29'))
})
test('adjustable starting estimates', () => {
  assert.deepEqual(suggest(160), {calories:2880, protein:144, water:80})
  assert.throws(() => suggest(0))
})
test('restore accepts v1 and rejects corrupt or newer files', () => {
  const data = fresh()
  assert.deepEqual(parseBackup(JSON.stringify(data)), data)
  for (const change of [{version:2},{weights:null},{water:[{}]},{settings:{}},{draft:{}}])
    assert.throws(() => parseBackup(JSON.stringify({...data,...change})))
})
test('restore rejects duplicate identities and templates with missing exercises', () => {
  const drink = {id:'abc', date:'2026-02-02', oz:8}
  const data = fresh()
  for (const change of [
    {water:[drink,drink]},
    {weights:[{date:drink.date,lb:140},{date:drink.date,lb:145}]},
    {templates:[{id:'test',name:'Test',exerciseIds:['missing']}]}
  ]) assert.throws(() => parseBackup(JSON.stringify({...data,...change})))
})
