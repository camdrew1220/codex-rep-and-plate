import test from 'node:test'
import assert from 'node:assert/strict'
import { period, dailyRows, weeklyRows, monthGrid, lifts, liftRows } from '../js/trends.js'

test('monthly and quarterly ranges include today and span leap days', () => {
  assert.equal(period('2024-03-01',30)[0], '2024-02-01')
  assert.equal(period('2024-03-30',90)[0], '2024-01-01')
  assert.equal(period('2024-03-30',90).at(-1), '2024-03-30')
})
test('weekly averages respect Sunday, partial weeks, unlogged days and zero', () => {
  const dates = period('2024-03-12',5)
  const data = {
    meals:[{date:dates[0]}, {date:dates[1]}, {date:dates[4]}],
    water:[{date:dates[0]}], sleep:[{date:dates[3], hours:7.5}],
    weights:[{date:dates[2], lb:155}]
  }
  const rows = dailyRows(data,dates,(_,d) => ({calories:1200, protein:d===dates[0]?0:40, water:24}))
  assert.equal(rows[2].lb,155)
  assert.equal(rows[3].lb,null)
  assert.deepEqual(weeklyRows(rows),[
    {date:'2024-03-08',end:'2024-03-09',calories:1200,protein:20,water:24,sleep:null},
    {date:'2024-03-10',end:'2024-03-12',calories:1200,protein:40,water:null,sleep:7.5}
  ])
})
test('lift trends group same-day sessions by lift ID and choose independent bests', () => {
  const lift = (id,weight,reps) => ({id,kind:'lift',name:'Bench',sets:[{weight,reps}]})
  const dates = period('2026-08-01',2)
  const sessions = [
    {date:dates[0], exercises:[lift('a',90,10), lift('b',120,3), {kind:'cardio',sets:[]}]},
    {date:dates[0], exercises:[lift('a',100,1)]},
    {date:'2026-06-01', exercises:[lift('a',110,5)]}
  ]
  assert.deepEqual(lifts(sessions),[['a','Bench'],['b','Bench']])
  const estimate = (w,r) => r === 1 ? w : w + w*r/30
  assert.deepEqual(liftRows(sessions,dates,'a',estimate),[
    {date:dates[0],top:100,max:120},{date:dates[1],top:null,max:null}
  ])
})
test('calendar groups workouts by date, distinguishes rest, handles February', () => {
  const data = {workouts:[{date:'2024-02-01'},{date:'2024-02-01'}],restDays:['2024-02-29']}
  const {offset,dates} = monthGrid(data,'2024-02-01')
  assert.equal(offset,4)
  assert.equal(dates.length,29)
  assert.equal(dates[0].type,'trained')
  assert.equal(dates[28].type,'rest')
  assert.equal(dates.filter(d => d.type==='trained').length,1)
})
