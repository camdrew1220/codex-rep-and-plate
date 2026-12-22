import { local, addDays } from './dates.js'

export function weighDue(state, day) {
  return local(day).getDay() === state.settings.weighDay && !state.weights.some(w => w.date === day)
}

export function weightChange(weights, day) {
  const start = addDays(day,-28)
  const recent = weights.filter(w => w.date >= start && w.date <= day)
    .sort((a,b) => a.date.localeCompare(b.date))
  return recent.length < 2 ? null : recent.at(-1).lb - recent[0].lb
}
