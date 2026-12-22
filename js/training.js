const lifts = {
  bench:'Bench press', incline:'Incline dumbbell press', overhead:'Overhead press',
  lateral:'Lateral raise', extension:'Triceps pushdown', deadlift:'Deadlift',
  row:'Barbell row', pulldown:'Lat pulldown', 'cable-row':'Seated cable row',
  curl:'Biceps curl', squat:'Back squat', rdl:'Romanian deadlift',
  'leg-press':'Leg press', calf:'Calf raise', 'leg-curl':'Leg curl',
  lunge:'Dumbbell lunge', 'hip-thrust':'Hip thrust'
}
const bodyweight = {
  'pull-up':'Pull-up', 'push-up':'Push-up', dip:'Dip', 'chin-up':'Chin-up',
  'air-squat':'Air squat', crunch:'Crunch', 'leg-raise':'Hanging leg raise'
}
const cardio = {
  run:'Running', bike:'Stationary bike', walk:'Walking', swim:'Swimming',
  rower:'Rowing machine', stairs:'Stair climber', elliptical:'Elliptical'
}
const starters = Object.entries({lift:lifts, bodyweight, cardio}).flatMap(([kind, group]) =>
  Object.entries(group).map(([id,name]) => ({id,name,kind})))

const routines = [
  {id:'push', name:'Push', exerciseIds:['bench','incline','overhead','lateral','extension']},
  {id:'pull', name:'Pull', exerciseIds:['pull-up','row','pulldown','cable-row','curl']},
  {id:'legs', name:'Legs', exerciseIds:['squat','rdl','leg-press','leg-curl','calf']},
  {id:'upper', name:'Upper', exerciseIds:['bench','row','overhead','pull-up','dip']},
  {id:'lower', name:'Lower', exerciseIds:['deadlift','squat','lunge','leg-curl','calf']}
]

export const library = state => [...starters, ...state.exercises]

export function templates(state) {
  const byId = new Map(routines.map(t => [t.id,t]))
  for (const t of state.templates) byId.set(t.id,t)
  return [...byId.values()]
}

// Insertion order breaks ties on the same day. Unrelated routines leave a split intact.
const rotation = new Map([['push','pull'],['pull','legs'],['legs','push'],['upper','lower'],['lower','upper']])
export function nextTemplate(state, day = '9999-12-31') {
  let latest
  for (const w of state.workouts) {
    if (rotation.has(w.templateId) && w.date <= day && (!latest || w.date >= latest.date)) latest = w
  }
  const id = rotation.get(latest?.templateId) ?? 'push'
  return templates(state).find(t => t.id === id)
}

export function makeDraft(state, template, date, id) {
  const catalog = new Map(library(state).map(e => [e.id, e]))
  return {
    id, name:template.name, templateId:template.id, date,
    exercises:template.exerciseIds.map(key => catalog.get(key)).filter(Boolean).map(e => ({...e,sets:[]}))
  }
}

export function completeDraft(state) {
  const w = state.draft
  const exercises = w.exercises.filter(e => e.sets.length)
  if (!exercises.length) return false
  state.workouts.push({...w,exercises})
  state.restDays = state.restDays.filter(date => date !== w.date)
  state.draft = null
  return true
}

// A backdated workout can't beat a future record. Exclude the session itself
// and later sessions on its day when looking back from history.
export function previousExercises(workouts, session, exerciseId) {
  const earlier = []
  let seen = false
  for (const w of workouts) {
    if (w.id === session.id) seen = true
    if (w.date > session.date || (seen && w.date === session.date)) continue
    const exercise = w.exercises.find(e => e.id === exerciseId && e.sets.length)
    if (exercise) earlier.push({date:w.date,sets:exercise.sets})
  }
  return earlier.sort((a,b) => a.date.localeCompare(b.date))
}

export const estimatedMax = (weight, reps) => reps === 1 ? weight : weight * (1 + reps / 30)

// Compare reps at equal loads. Bodyweight only stores added pounds, so it
// doesn't support a meaningful estimated max without further assumptions.
export function records(exercise, earlier) {
  if (exercise.kind === 'cardio') return exercise.sets.map(() => [])
  const bestReps = new Map()
  let heaviest = 0
  let bestMax = 0
  function score({weight,reps}) {
    const badges = []
    const estimate = estimatedMax(weight,reps)
    if (weight > heaviest) badges.push('Heaviest')
    if (reps > (bestReps.get(weight) ?? 0)) badges.push('Most reps at this weight')
    if (exercise.kind === 'lift' && estimate > bestMax) badges.push('Best estimated 1RM')
    heaviest = Math.max(heaviest, weight)
    bestReps.set(weight, Math.max(bestReps.get(weight) ?? 0, reps))
    bestMax = Math.max(bestMax, estimate)
    return badges
  }
  for (const entry of earlier) entry.sets.forEach(score)
  return exercise.sets.map(score)
}
