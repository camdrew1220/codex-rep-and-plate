import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../js/db.js'
import { totals, streaks, backupDue, thisWeek, setDaily } from '../js/habits.js'
import { weighDue, weightChange } from '../js/weighin.js'

const day = '2026-03-08'
test('goals and streaks reflect edits without penalizing an unfinished day', () => {
  const data = fresh()
  data.water = [{date:day,oz:80},{date:day,oz:16}]
  data.meals = [{date:'2026-03-07',calories:2800,protein:200},
    {date:day,calories:1000,protein:50},{date:day,calories:900,protein:110}]
  assert.deepEqual(totals(data,day), {calories:1900,protein:160,water:96})
  assert.deepEqual(streaks(data,day,day), {calories:1,protein:2,water:1})
  assert.equal(streaks(data,day,'2026-03-09').calories,0)
  data.meals.pop()
  assert.equal(streaks(data,day,day).protein,1)
})
test('workout count is week to date', () => {
  assert.equal(thisWeek([{date:'2026-03-07'},{date:day},{date:'2026-03-09'}],day),1)
})
test('reminders observe weekday, logs and more than fourteen days', () => {
  const data = fresh()
  data.created = '2026-02-22'
  assert.ok(!backupDue(data,day))
  assert.ok(backupDue(data,'2026-03-09'))
  assert.ok(weighDue(data,day))
  data.weights = setDaily([],day,{lb:145})
  data.weights = setDaily(data.weights,day,{lb:147})
  assert.equal(data.weights.length,1)
  assert.ok(!weighDue(data,day))
  assert.deepEqual(setDaily(data.weights,day,null),[])
})
test('weight change uses available readings in the last 28 days', () => {
  const weights = [{date:day,lb:176},{date:'2026-02-07',lb:169}]
  assert.equal(weightChange(weights,day),null)
  weights.push({date:'2026-02-08',lb:174})
  assert.equal(weightChange(weights,day),2)
})
