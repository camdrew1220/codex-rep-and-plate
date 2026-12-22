import { VERSION, state, save } from './db.js'
import { validDay, today } from './dates.js'
import { library } from './training.js'

const number = n => Number.isFinite(n) && n >= 0
const positive = n => number(n) && n > 0
const name = s => typeof s === 'string' && !!s.trim()
const id = s => name(s) && /^[\w-]+$/.test(s)
const dated = item => validDay(item.date)
const unique = keys => new Set(keys).size === keys.length
const exercise = e => id(e.id) && name(e.name) && ['lift','bodyweight','cardio'].includes(e.kind)
const workout = w => id(w.id) && dated(w) && name(w.name) && (w.templateId == null || id(w.templateId)) &&
  Array.isArray(w.exercises) && w.exercises.every(e => exercise(e) && Array.isArray(e.sets) &&
    e.sets.every(s => e.kind === 'cardio' ? positive(s.minutes) && number(s.miles) :
      Number.isInteger(s.reps) && positive(s.reps) && (e.kind === 'lift' ? positive(s.weight) : number(s.weight))))

// Reject ambiguous identities and broken references before replacing the journal.
function consistent(data) {
  const catalog = library(data).map(e => e.id)
  const ids = new Set(catalog)
  const sessions = data.draft ? [...data.workouts,data.draft] : data.workouts
  return unique(catalog) && unique(data.restDays) &&
    [data.sleep,data.weights].every(list => unique(list.map(e => e.date))) &&
    [data.meals,data.water,data.templates,sessions].every(list => unique(list.map(e => e.id))) &&
    data.templates.every(t => t.exerciseIds.length && unique(t.exerciseIds) && t.exerciseIds.every(key => ids.has(key))) &&
    sessions.every(w => w.exercises.length && unique(w.exercises.map(e => e.id))) &&
    data.workouts.every(w => w.exercises.every(e => e.sets.length))
}

export function parseBackup(raw) {
  try {
    const data = JSON.parse(raw)
    const s = data.settings
    const collections = {
      meals: m => dated(m) && id(m.id) && name(m.name) && number(m.calories) && number(m.protein) &&
        ['breakfast','lunch','dinner','snack'].includes(m.type),
      water: w => dated(w) && id(w.id) && positive(w.oz),
      sleep: n => dated(n) && number(n.hours) && n.hours <= 24,
      weights: w => dated(w) && positive(w.lb),
      workouts: workout, restDays: validDay, exercises: exercise,
      templates: t => id(t.id) && name(t.name) && Array.isArray(t.exerciseIds) && t.exerciseIds.every(id)
    }
    if (data.version === VERSION && validDay(data.created) &&
        (data.lastBackup === null || validDay(data.lastBackup)) &&
        [s.calories,s.protein,s.water,s.bottle].every(positive) &&
        Number.isInteger(s.weighDay) && s.weighDay >= 0 && s.weighDay <= 6 &&
        (data.draft === null || workout(data.draft)) &&
        Object.entries(collections).every(([key,check]) => Array.isArray(data[key]) && data[key].every(check)) &&
        consistent(data)) {
      return data
    }
  } catch { /* Reject malformed and incomplete files before touching storage. */ }
  throw Error('Invalid or unsupported Rep & Plate Codex backup. Your data is unchanged.')
}

export async function exportBackup() {
  const copy = {...state,lastBackup:today()}
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}))
  a.download = 'rep-plate-codex-' + today() + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  state.lastBackup = copy.lastBackup
  await save()
}
