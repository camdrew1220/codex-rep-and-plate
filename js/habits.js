import { addDays, today, weekStart } from './dates.js'

export function totals(state, day) {
  const result = { calories:0, protein:0, water:0 }
  for (const meal of state.meals) {
    if (meal.date !== day) continue
    result.calories += meal.calories
    result.protein += meal.protein
  }
  for (const drink of state.water) if (drink.date === day) result.water += drink.oz
  return result
}

export function streaks(state, day, now=today()) {
  const counts = { calories:0, protein:0, water:0 }
  const active = new Set(Object.keys(counts))
  // Today's unfinished goals can still extend yesterday's streak.
  for (let d = day; active.size; d = addDays(d,-1)) {
    const result = totals(state,d)
    for (const key of active) {
      if (result[key] >= state.settings[key]) counts[key]++
      else if (d !== now) active.delete(key)
    }
  }
  return counts
}

export function thisWeek(workouts, day) {
  const start = weekStart(day)
  return workouts.filter(w => w.date >= start && w.date <= day).length
}

export const backupDue = (state, day) => addDays(state.lastBackup ?? state.created,14) < day

export function setDaily(entries, day, value) {
  const rest = entries.filter(entry => entry.date !== day)
  return value ? [...rest, {date:day,...value}] : rest
}
