import test from 'node:test'
import assert from 'node:assert/strict'
import { mealAt, mealTotals, mealHistory, suggestMeals } from '../js/meals.js'
import { fresh } from '../js/db.js'
import { parseBackup } from '../js/backup.js'

const meals = [
  {id:'a', date:'2026-04-02', type:'breakfast', name:'Granola Bar', calories:200, protein:7},
  {id:'b', date:'2026-04-02', type:'snack', name:'granola bar', calories:204, protein:7.5},
  {id:'c', date:'2026-04-01', type:'dinner', name:'Rice bowl', calories:480, protein:22},
  {id:'d', date:'2026-03-29', type:'snack', name:'Fruit bar', calories:80, protein:0}
]

test('meal defaults follow local time', () => {
  assert.deepEqual([0,10,11,15,16,23].map(mealAt),
    ['breakfast','breakfast','lunch','lunch','dinner','dinner'])
})
test('totals count each entry after backup restore, including fractional and zero protein', () => {
  const restored = parseBackup(JSON.stringify({...fresh(), meals}))
  assert.deepEqual(mealTotals(restored.meals), {calories:964, protein:36.5})
  assert.deepEqual(mealTotals([]), {calories:0, protein:0})
})
test('history composes type and normalized substring filters without changing insertion order', () => {
  assert.deepEqual(mealHistory(meals, '  R ', 'snack').map(m=>m.id), ['b','d'])
  assert.deepEqual(mealHistory(meals, 'ice   bo'), [meals[2]])
  assert.deepEqual(mealHistory(meals, '', 'dinner'), [meals[2]])
  assert.equal(meals[0].id, 'a')
})
test('autocomplete prefers the latest numbers per name even after backdating', () => {
  const rows = [...meals, {...meals[0], date:'2025-12-31'}]
  assert.deepEqual(suggestMeals(rows, 'BAR'), [meals[1], meals[3]])
  assert.deepEqual(suggestMeals(rows, '  '), [])
  assert.deepEqual(suggestMeals(rows, 'zzz'), [])
})
