import { state, save } from './db.js'
import { formatDate, today } from './dates.js'
import { icon, esc, uid, fmt, modal, toast, dayHeader, bindDay } from './ui.js'
import { library, templates, nextTemplate, makeDraft, completeDraft, previousExercises, records, estimatedMax } from './training.js'

const kinds = {lift:'Lift', bodyweight:'Bodyweight', cardio:'Cardio'}
const count = n => n + (n === 1 ? ' exercise' : ' exercises')
const when = day => formatDate(day,{month:'short',day:'numeric',year:'numeric'})

export function workouts(root, ctx) {
  const {day} = ctx
  const next = nextTemplate(state,day)
  if (ctx.action === 'start' && !state.draft) {
    state.draft = makeDraft(state,next,day,uid())
    save()
  }
  if (ctx.action === 'history') historySheet(ctx,day)
  if (state.draft) return logWorkout(root,ctx)
  const options = templates(state)
  const catalog = library(state)
  const rested = state.restDays.includes(day)
  const trained = state.workouts.some(w=>w.date === day)
  root.innerHTML = `
    ${dayHeader('Workouts',day)}
    <section class="card stack training-next">
      <div class="row">
        <div><small>${rested ? 'Rest day · Up next' : 'Up next'}</small><h2>${esc(next.name)}</h2></div>
        <span class="badge">${icon('workouts',30)}</span>
      </div>
      <p>${next.exerciseIds.map(id=>esc(catalog.find(e=>e.id===id)?.name ?? '')).join(' · ')}</p>
      <div class="inline">
        <button class="primary" data-start>Start ${esc(next.name)} ${icon('arrow',18)}</button>
        ${trained?'':`<button data-rest>${rested?'Undo rest':'Rest day'}</button>`}
      </div>
    </section>
    <div class="grid2">
      <button data-library>${icon('workouts')} Exercises</button>
      <button data-history>${icon('history')} History</button>
    </div>
    <section class="card training-list">
      <div class="row"><h2>Templates</h2><button class="plain" data-new>${icon('plus',18)} New template</button></div>
      ${options.map((t,i)=>`<div class="row">
        <button class="plain training-row" data-use="${i}" aria-label="Start ${esc(t.name)} template">
          <span>${esc(t.name)}<small>${count(t.exerciseIds.length)}</small></span>${icon('right',17)}
        </button>
        <button class="plain" data-edit="${i}" aria-label="Edit ${esc(t.name)}">${icon('edit',18)}</button>
      </div>`).join('')}
    </section>`
  bindDay(root,day,date=>ctx.go('Workouts',date))
  root.querySelector('[data-library]').onclick = () => librarySheet()
  root.querySelector('[data-history]').onclick = () => historySheet(ctx)
  root.querySelector('[data-start]').onclick = () => ctx.go('Workouts',day,'start')
  if (!trained) root.querySelector('[data-rest]').onclick = async () => {
    state.restDays = rested ? state.restDays.filter(d=>d!==day) : [...state.restDays,day]
    await save()
    ctx.refresh()
    toast(rested ? 'Rest day removed' : 'Rest day logged')
  }
  root.querySelectorAll('[data-use]').forEach((button,i) => button.onclick = () => {
    state.draft = makeDraft(state,options[i],day,uid())
    save()
    ctx.go('Workouts',day)
  })
  root.querySelectorAll('[data-edit]').forEach((button,i) => button.onclick = () => editTemplate(ctx,options[i]))
  root.querySelector('[data-new]').onclick = () => editTemplate(ctx)
}

// Shared searchable catalog for browsing, building routines and adding mid-session.
function librarySheet(onPick, excluded = []) {
  const d = modal(onPick ? 'Add exercise' : 'Exercise library',`
    <div class="stack">
      <div class="inline">
        <input type="search" aria-label="Search exercises" placeholder="Search exercises">
        <button data-create>${icon('plus',18)} New</button>
      </div>
      <form class="training-create" hidden>
        <label>Name<input name="title" required maxlength="60" placeholder="Exercise name"></label>
        <label>Kind<select name="kind">${Object.entries(kinds).map(([k,label])=>`<option value="${k}">${label}</option>`).join('')}</select></label>
        <button class="primary">Save exercise</button>
      </form>
      <div class="segment">${Object.entries(kinds).map(([k,label])=>`<button data-kind="${k}">${label}</button>`).join('')}</div>
      <div data-results></div>
    </div>`)
  const field = d.querySelector('[type=search]')
  const form = d.querySelector('form')
  const title = form.elements.title
  const results = d.querySelector('[data-results]')
  const buttons = d.querySelectorAll('[data-kind]')
  function render(kind) {
    form.elements.kind.value = kind
    const query = field.value.trim().toLowerCase()
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(!query && b.dataset.kind === kind)))
    const entries = library(state)
      .filter(e => query ? e.name.toLowerCase().includes(query) : e.kind === kind)
      .sort((a,b)=>a.name.localeCompare(b.name))
    results.innerHTML = entries.map(e=>{
      const picked = excluded.includes(e.id)
      const text = `<span>${esc(e.name)}${query ? `<small>${kinds[e.kind]}</small>` : ''}</span>`
      return onPick
        ? `<button class="plain training-row" ${picked?'disabled':''}>${text}${icon(picked?'check':'plus')}</button>`
        : `<div class="training-row">${text}</div>`
    }).join('') || '<p>No matches. Tap New to add an exercise.</p>'
    results.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>onPick(entries[i],d))
  }
  buttons.forEach(b=>b.onclick=()=>{ field.value = ''; render(b.dataset.kind) })
  field.oninput = () => render(form.elements.kind.value)
  d.querySelector('[data-create]').onclick = () => {
    form.hidden = !form.hidden
    title.value = field.value.trim()
    if (!form.hidden) title.focus()
  }
  title.oninput = form.elements.kind.onchange = () => title.setCustomValidity('')
  form.onsubmit = async event => {
    event.preventDefault()
    const name = title.value.trim()
    const kind = form.elements.kind.value
    const duplicate = library(state).some(e=>e.kind === kind && e.name.toLowerCase() === name.toLowerCase())
    if (!name || duplicate) {
      title.setCustomValidity(duplicate ? 'Already in your library.' : 'Enter a name.')
      title.reportValidity()
      return
    }
    const entry = {id:uid(),name,kind}
    state.exercises.push(entry)
    form.hidden = true
    field.value = name
    render(kind)
    if (onPick) onPick(entry,d)
    await save()
  }
  render('lift')
  return d
}

function editTemplate(ctx, template = {id:uid(),name:'',exerciseIds:[]}) {
  const ids = [...template.exerciseIds]
  const catalog = library(state)
  const d = modal(template.name ? 'Edit template' : 'New template',`
    <form class="stack">
      <label>Template name<input required maxlength="50" name="title" value="${esc(template.name)}"></label>
      <div>${ids.map((id,i)=>`<div class="row training-item">
        <span>${esc(catalog.find(e=>e.id===id)?.name ?? 'Unknown exercise')}</span>
        <button type="button" data-remove="${i}" class="plain" aria-label="Remove exercise ${i+1}">${icon('close',18)}</button>
      </div>`).join('')}</div>
      <button type="button" data-add>${icon('plus')} Add exercise</button>
      <button class="primary" ${ids.length?'':'disabled'}>Save template</button>
    </form>`)
  const input = d.querySelector('input')
  const updated = () => ({id:template.id,name:input.value,exerciseIds:ids})
  d.querySelectorAll('[data-remove]').forEach((b,i)=>b.onclick=()=>{
    ids.splice(i,1)
    editTemplate(ctx,updated())
  })
  d.querySelector('[data-add]').onclick = () => {
    const pending = updated()
    const sheet = librarySheet(e=>{
      ids.push(e.id)
      editTemplate(ctx,pending)
    },ids)
    sheet.querySelector('[aria-label=Close]').onclick = () => editTemplate(ctx,pending)
  }
  input.oninput = () => input.setCustomValidity('')
  d.querySelector('form').onsubmit = async event => {
    event.preventDefault()
    input.value = input.value.trim()
    if (!input.value) {
      input.reportValidity()
      return
    }
    state.templates = [...state.templates.filter(t=>t.id !== template.id),updated()]
    d.close()
    await save()
    ctx.refresh()
    toast('Template saved')
  }
}

function setText(kind, set) {
  if (kind === 'cardio') return fmt(set.minutes)+' min'+ (set.miles ? ' · '+fmt(set.miles)+' mi' : '')
  if (kind === 'bodyweight') return set.reps+' reps'+ (set.weight ? ' · +'+fmt(set.weight)+' lb' : '')
  return fmt(set.weight)+' lb × '+set.reps
}

function setRows(exercise, earlier, editable = false) {
  const prizes = records(exercise,earlier)
  return exercise.sets.map((s,i) => {
    const labels = prizes[i]
    const max = labels.includes('Best estimated 1RM') ? ' ('+fmt(estimatedMax(s.weight,s.reps))+' lb)' : ''
    return `<div class="row training-item">
      <div><strong>${i+1}. &nbsp;${setText(exercise.kind,s)}</strong>
        ${labels.length ? `<p class="training-pr">${icon('trophy',15)} ${labels.join(' · ')}${max}</p>` : ''}
      </div>
      ${editable ? `<button class="plain" data-change aria-label="Edit set ${i+1}">${icon('edit',17)}</button>` : ''}
    </div>`
  }).join('')
}

function historySheet(ctx,day) {
  const entries = [...state.workouts, ...state.restDays.map(date=>({date,name:'Rest day'}))]
    .reverse().sort((a,b)=>b.date.localeCompare(a.date))
  const d = modal('Workout history',entries.map(w=>`<button class="plain training-row" ${w.exercises?'':'disabled'}>
    <span>${esc(w.name)}<small>${when(w.date)}${w.exercises ? ' · '+count(w.exercises.length) : ''}</small></span>
    ${icon(w.exercises?'right':'sleep')}
  </button>`).join('') || '<p>Completed workouts and rest days will appear here.</p>')
  d.querySelectorAll('.training-row').forEach((button,i)=>button.onclick=()=>{
    const w = entries[i]
    modal(w.name,`<div class="stack">
      <div class="row"><p>${when(w.date)}</p><button class="plain" data-back>All history</button></div>
      ${w.exercises.map(e=>`<section><h3>${esc(e.name)}</h3>${setRows(e,previousExercises(state.workouts,w,e.id))}</section>`).join('')}
      <button class="danger">Delete workout</button></div>`)
    d.querySelector('[data-back]').onclick = () => historySheet(ctx)
    d.querySelector('.danger').onclick = async () => {
      if (!confirm('Delete this workout and its sets?')) return
      state.workouts = state.workouts.filter(item=>item.id!==w.id)
      d.close()
      await save()
      ctx.refresh()
    }
  })
  const index = entries.findIndex(w=>w.date === day && w.exercises)
  if (index >= 0) d.querySelectorAll('.training-row')[index].click()
}

function fields(kind, set = {}) {
  const input = (name,label,required=true) => {
    const reps = name === 'reps'
    return `<label>${label}<input type="number" name="${name}" inputmode="${reps?'numeric':'decimal'}"
      step="${reps?'1':'any'}" min="${reps?1:required?0.01:0}" ${required?'required':''}
      placeholder="${required?'':'Optional'}" value="${set[name] ?? ''}"></label>`
  }
  if (kind === 'cardio') return input('minutes','Minutes')+input('miles','Miles',false)
  const reps = input('reps','Reps')
  return kind === 'lift' ? input('weight','Weight (lb)')+reps : reps+input('weight','Added lb',false)
}

function readSet(form) {
  return Object.fromEntries(Array.from(new FormData(form),([name,value])=>[name,Number(value)]))
}

function editSet(exercise,index,refresh) {
  const d = modal('Edit set '+(index+1),`<form class="stack">
    <div class="grid2">${fields(exercise.kind,exercise.sets[index])}</div>
    <button class="primary">Save set</button><button type="button" class="danger">Remove set</button>
  </form>`)
  const form = d.querySelector('form')
  form.onsubmit = event => {
    event.preventDefault()
    exercise.sets[index] = readSet(form)
    d.close()
    refresh()
  }
  d.querySelector('.danger').onclick = () => {
    exercise.sets.splice(index,1)
    d.close()
    refresh()
  }
}

function logExercise(card, session, exercise) {
  const earlier = previousExercises(state.workouts,session,exercise.id)
  const last = earlier.at(-1)
  const {kind,sets} = exercise
  card.innerHTML = `<div>
      <h2>${esc(exercise.name)}</h2>
      <p>${last ? 'Last time · '+last.sets.map(s=>setText(kind,s)).join(' / ') : 'First time · '+kinds[kind]}</p>
    </div>
    <div data-logged></div>
    <form class="stack">
      <div class="grid2">${fields(kind)}</div>
      <div class="grid2">
        <button class="primary">${icon('plus',17)} Add set</button>
        <button type="button" data-copy></button>
      </div>
    </form>`
  const form = card.querySelector('form')
  const copy = card.querySelector('[data-copy]')
  const logged = card.querySelector('[data-logged]')
  function render() {
    logged.hidden = !sets.length
    logged.innerHTML = setRows(exercise,earlier,true)
    logged.querySelectorAll('[data-change]').forEach((b,i)=>b.onclick = () => editSet(exercise,i,commit))
    copy.disabled = !sets.length && !last
    copy.textContent = !sets.length && last ? 'Copy last time' : 'Copy set'
  }
  async function commit(added = false) {
    render()
    const best = added && records(exercise,earlier).at(-1).length
    await save()
    if (best) toast('🏆 Personal record · '+exercise.name)
  }
  function add(set) {
    sets.push(set)
    form.reset()
    commit(true)
  }
  form.onsubmit = event => {
    event.preventDefault()
    add(readSet(form))
  }
  copy.onclick = () => add({... (sets.at(-1) ?? last.sets[0])})
  render()
}

function logWorkout(root,ctx) {
  const session = state.draft
  root.innerHTML = `
    <header><h1>${esc(session.name)}</h1><p>${session.date===today()?'Today':when(session.date)} · In progress</p></header>
    <div class="training-controls row">
      <div data-rest-timer></div>
      <button class="primary" data-finish>${icon('check',18)} Finish</button>
    </div>
    <div class="stack" data-log></div>
    <button data-add>${icon('plus')} Add exercise</button>
    <button class="danger" data-discard>Discard workout</button>`
  showTimer()
  const log = root.querySelector('[data-log]')
  function append(exercise) {
    const card = document.createElement('section')
    card.className = 'card stack training-exercise'
    log.append(card)
    logExercise(card,session,exercise)
    return card
  }
  session.exercises.forEach(append)
  root.querySelector('[data-add]').onclick = () => librarySheet((entry,d)=>{
    const exercise = {...entry,sets:[]}
    session.exercises.push(exercise)
    d.close()
    append(exercise).scrollIntoView({block:'center'})
    save()
  },session.exercises.map(e=>e.id))
  root.querySelector('[data-discard]').onclick = () => {
    if (session.exercises.some(e=>e.sets.length) && !confirm('Discard this workout and all its sets?')) return
    state.draft = null
    stopTimer()
    save()
    ctx.go('Workouts',session.date)
  }
  root.querySelector('[data-finish]').onclick = async () => {
    // Keep typed sets when the user goes straight to Finish.
    const forms = [...log.querySelectorAll('form')].filter(form=>[...form.elements].some(el=>el.value || el.validity?.badInput))
    for (const form of forms) if (!form.reportValidity()) return
    forms.forEach(form=>form.requestSubmit())
    if (!completeDraft(state)) {
      toast('Add a set before finishing')
      return
    }
    stopTimer()
    const saved = save()
    ctx.go('Workouts',session.date)
    await saved
    toast(session.name+' complete ✓')
  }
}

// Measure elapsed wall time so suspended views catch up when iOS resumes.
let timer, deadline, audio
let duration = 90
const clock = seconds => Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
function showTimer() {
  const box = document.querySelector('[data-rest-timer]')
  if (!box) return
  if (timer) {
    box.innerHTML = `<button aria-label="Stop rest timer"><span>${clock(secondsLeft())}</span> ${icon('close',16)}</button>
      <button class="plain" aria-label="Extend rest 15 seconds">+15s</button>`
    box.firstElementChild.onclick = stopTimer
    box.lastElementChild.onclick = () => { deadline += 15000; tick() }
  } else {
    box.innerHTML = `<button>${icon('timer',18)} Rest</button>
      <select aria-label="Rest duration">${[30,60,90,120,180].map(n=>`<option value="${n}" ${n===duration?'selected':''}>${clock(n)}</option>`).join('')}</select>`
    box.querySelector('select').onchange = event => { duration = Number(event.target.value) }
    box.querySelector('button').onclick = () => {
      // Unlock audio directly inside the user's tap.
      if (window.AudioContext) {
        audio ??= new AudioContext()
        audio.resume().catch(()=>{})
      }
      deadline = Date.now() + duration*1000
      timer = setInterval(tick,250)
      showTimer()
    }
  }
}
function stopTimer() {
  clearInterval(timer)
  timer = null
  showTimer()
}
const secondsLeft = () => Math.max(0,Math.ceil((deadline-Date.now())/1000))
function tick() {
  const remaining = secondsLeft()
  const label = document.querySelector('[data-rest-timer] button span')
  if (label) label.textContent = clock(remaining)
  if (remaining > 0) return
  stopTimer()
  toast('Rest complete')
  navigator.vibrate?.(200)
  if (audio?.state === 'running') {
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.frequency.value = 740
    tone.connect(gain).connect(audio.destination)
    gain.gain.setValueAtTime(.25,audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.55)
    tone.start()
    tone.stop(audio.currentTime+.6)
  }
}
