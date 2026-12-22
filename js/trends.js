import { addDays, local, weekStart } from './dates.js'

export function period(end, days) {
  return Array.from({length:days}, (_,i) => addDays(end, i+1-days))
}

export function average(rows, key) {
  const values = rows.map(row => row[key]).filter(Number.isFinite)
  return values.length ? values.reduce((a,b) => a+b, 0) / values.length : null
}

// Missing entries stay blank. A meal with no protein still counts as a logged day.
export function dailyRows(data, dates, totals) {
  const food = new Set(data.meals.map(m => m.date))
  const water = new Set(data.water.map(w => w.date))
  const sleep = new Map(data.sleep.map(s => [s.date, s.hours]))
  const weights = new Map(data.weights.map(w => [w.date, w.lb]))
  return dates.map(date => {
    const sum = totals(data, date)
    return {
      date, calories: food.has(date) ? sum.calories : null,
      protein: food.has(date) ? sum.protein : null,
      water: water.has(date) ? sum.water : null,
      sleep: sleep.get(date) ?? null, lb: weights.get(date) ?? null
    }
  })
}

export function weeklyRows(rows) {
  const weeks = new Map()
  for (const row of rows) {
    const key = weekStart(row.date)
    if (!weeks.has(key)) weeks.set(key, [])
    weeks.get(key).push(row)
  }
  return [...weeks.values()].map(days => ({
    date:days[0].date, end:days.at(-1).date,
    calories:average(days,'calories'), protein:average(days,'protein'),
    water:average(days,'water'), sleep:average(days,'sleep')
  }))
}

export function lifts(workouts) {
  const names = new Map()
  for (const { exercises } of workouts) {
    for (const e of exercises) {
      if (e.kind === 'lift' && e.sets.length) names.set(e.id, e.name)
    }
  }
  return [...names].sort((a,b) => a[1].localeCompare(b[1]))
}

export function liftRows(workouts, dates, id, estimatedMax) {
  const days = new Map(dates.map(date => [date, {date, top:null, max:null}]))
  for (const w of workouts) {
    const day = days.get(w.date)
    if (!day) continue
    for (const e of w.exercises) {
      if (e.id !== id || e.kind !== 'lift') continue
      for (const set of e.sets) {
        day.top = Math.max(day.top, set.weight)
        day.max = Math.max(day.max, estimatedMax(set.weight,set.reps))
      }
    }
  }
  return [...days.values()]
}

export function monthGrid(data, first) {
  const dates = []
  const trained = new Set(data.workouts.map(w => w.date))
  const rest = new Set(data.restDays)
  for (let d = first; d.slice(0,7) === first.slice(0,7); d = addDays(d,1)) {
    dates.push({date:d, type: trained.has(d) ? 'trained' : rest.has(d) ? 'rest' : ''})
  }
  return {offset:local(first).getDay(), dates}
}
