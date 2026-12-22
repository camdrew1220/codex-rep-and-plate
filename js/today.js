import { state, save } from './db.js'
import { today, formatDate, addDays } from './dates.js'
import { backupDue, setDaily, streaks, thisWeek, totals } from './habits.js'
import { weighDue } from './weighin.js'
import { quickFood } from './food.js'
import { exportBackup } from './backup.js'
import { nextTemplate } from './training.js'
import { bindDay, dayHeader, icon, fmt, esc, modal, toast, uid } from './ui.js'

const goals = [
  ['calories','Calories','cal'], ['protein','Protein','g'], ['water','Water','oz']
]
function ring([key,label,unit], values, previous) {
  const target = state.settings[key]
  const amount = values[key]
  const fraction = Math.min(1, amount / target)
  const before = Math.min(1,(previous?.[key] ?? 0) / target)
  return `<div class="goal" style="--metric:var(--${key})">
    <div class="gauge">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="44"/>
        <circle cx="50" cy="50" r="44" pathLength="1" style="--start:${1-before};stroke-dashoffset:${1-fraction}"/>
      </svg>
      ${icon(fraction === 1 ? 'check' : key,19)}
      <strong>${fmt(amount)}</strong>
    </div>
    <b>${label}</b><small>of ${fmt(target)} ${unit}</small>
  </div>`
}

function editLog(ctx, key, title, label, field, current, constraints) {
  const d = modal(title,`<form class="stack">
    <label>${label}<input type="number" inputmode="decimal" ${constraints} value="${current ?? ''}" required></label>
    <button class="primary">Save</button>
    ${current != null ? '<button type="button" class="danger">Remove entry</button>' : ''}
  </form>`)
  const input = d.querySelector('input')
  input.focus()
  input.select()
  async function commit(value) {
    state[key] = setDaily(state[key],ctx.day,value)
    await save()
    d.close()
    ctx.refresh()
    toast(value ? 'Saved' : 'Entry removed')
  }
  d.querySelector('form').onsubmit = e => {
    e.preventDefault()
    commit({[field]:input.valueAsNumber})
  }
  if (current != null) d.querySelector('.danger').onclick = () => commit(null)
}

function editWater(ctx) {
  const drinks = state.water.filter(w => w.date === ctx.day).reverse()
  const d = modal('Water',`<form class="stack">
    <label>Custom amount (oz)<input type="number" inputmode="decimal" min="0.1" step="any" required></label>
    <button class="primary">Add water</button>
    ${drinks.length ? '<h3>Logged water</h3>' : ''}
    ${drinks.map(w=>`<div class="row"><span>${fmt(w.oz)} oz</span><button type="button" class="plain" data-remove="${w.id}">Remove</button></div>`).join('')}
  </form>`)
  d.querySelector('input').focus()
  d.querySelector('form').onsubmit = e => {
    e.preventDefault()
    addWater(ctx,d.querySelector('input').valueAsNumber)
    d.close()
  }
  for (const button of d.querySelectorAll('[data-remove]')) button.onclick = async () => {
    state.water = state.water.filter(w => w.id !== button.dataset.remove)
    await save()
    d.close()
    ctx.refresh()
  }
}
async function addWater(ctx,oz) {
  const id = uid()
  state.water.push({id,date:ctx.day,oz})
  await save()
  if (ctx.tab !== 'Today') return
  ctx.refresh()
  toast('+' + fmt(oz) + ' oz water', async () => {
    state.water = state.water.filter(w => w.id !== id)
    await save()
    if (ctx.tab === 'Today') ctx.refresh()
    toast('Water entry removed')
  })
}

function trainingCard(day, sessions) {
  const draft = state.draft?.date === day || day === today() ? state.draft : null
  const rest = state.restDays.includes(day)
  const done = sessions.length || rest
  const next = nextTemplate(state,day)
  const inProgress = draft && draft.date !== day ? 'Resume · ' + formatDate(draft.date) : 'In progress'
  const label = draft ? inProgress : sessions.length ? 'Completed' : rest ? 'Recovery' : 'Up next'
  const name = draft?.name ?? (sessions.length ? sessions.map(w=>w.name).join(' + ') : rest ? 'Rest day' : next.name)
  const action = draft ? 'Resume' : done ? 'View' : 'Start'
  return `<button class="training-banner" data-training="${!draft && done ? (rest ? '' : 'history') : 'start'}">
    <span><small>${icon(done && !draft?'check':'workouts',17)} ${label}</small><strong>${esc(name)}</strong></span>
    <span class="training-link">${action} ${icon('arrow',17)}</span>
  </button>`
}

let last
export function dashboard(root, ctx) {
  const day = ctx.day
  const now = today()
  const current = day === now
  const s = state.settings
  const values = totals(state,day)
  const counts = streaks(state,day)
  const left = [ ['calories','cal'],['protein','g protein'] ]
    .filter(([key])=>values[key]<s[key])
    .map(([key,unit])=>fmt(s[key]-values[key])+' '+unit).join(' · ')
  const sleep = state.sleep.find(w => w.date === day)?.hours
  const weight = state.weights.find(w => w.date === day)?.lb
  const due = current && weighDue(state,day)
  const portions = [...new Set([8,16,s.bottle])]
  const sessions = state.workouts.filter(w => w.date === day)
  const waterLeft = Math.max(0, s.water-values.water)
  const week = thisWeek(state.workouts,day)
  root.innerHTML = dayHeader(current ? 'Today' : day === addDays(now,-1) ? 'Yesterday' : 'Daily log',day) + `
    <section class="card daily-goals">
      <div class="row"><h2>Daily goals</h2><button id="add-food">${icon('plus',17)} Add food</button></div>
      <div class="grid3">${goals.map(g=>ring(g,values,last?.day===day ? last.values : null)).join('')}</div>
      <p>${left ? left+' to go' : 'Calorie and protein targets met!'}</p>
      <div class="row"><h3>${icon('water',18)} Water</h3><small>${waterLeft ? fmt(waterLeft)+' oz to go' : 'Target met!'}</small></div>
      <div class="water-actions" style="--portions:${portions.length}">${portions.map(oz=>`<button data-oz="${oz}" ${oz===s.bottle?'aria-label="Add bottle, '+oz+' oz"':''}>+${fmt(oz)} oz</button>`).join('')}
        <button id="custom-water" aria-label="Custom water or edit">${icon('plus')}</button>
      </div>
    </section>
    ${trainingCard(day,sessions)}
    <div class="grid2 daily-details">
      <button id="log-sleep" class="card">
        <span>${icon('sleep')} Sleep</span>
        <strong>${sleep == null ? 'Log hours' : fmt(sleep)+' hr'} ${icon(sleep == null?'plus':'edit',18)}</strong>
      </button>
      <button id="log-weight" class="card ${due?'due':''}">
        <span>${icon('weight')} ${due?'Weigh-in day':'Weight'}</span>
        <strong>${weight == null ? 'Weigh in' : fmt(weight)+' lb'} ${icon(weight == null?'plus':'edit',18)}</strong>
      </button>
    </div>
    <section class="card stack streaks">
      <div class="row"><h2>Streaks</h2><small>${week} workout${week===1?'':'s'} this week</small></div>
      <div class="grid3">${goals.map(([key,label])=>`<div><strong style="color:var(--${key})">${icon(key,18)} ${counts[key]} <span>day${counts[key]===1?'':'s'}</span></strong><small>${label}</small></div>`).join('')}</div>
    </section>
    ${current && backupDue(state,day)?'<button id="backup">Time for a backup · Export now '+icon('right')+'</button>':''}`
  last = {day,values}
  bindDay(root,day, d=>ctx.go('Today',d))
  root.querySelector('#add-food').onclick = () => quickFood(day, date => ctx.go('Today',date))
  root.querySelector('[data-training]').onclick = e => ctx.go('Workouts',day,e.currentTarget.dataset.training)
  root.querySelectorAll('[data-oz]').forEach(button => {
    button.onclick = () => addWater(ctx, Number(button.dataset.oz))
  })
  root.querySelector('#custom-water').onclick = () => editWater(ctx)
  root.querySelector('#log-sleep').onclick = () => editLog(ctx,'sleep',current?'Last night’s sleep':'Sleep · '+formatDate(day),'Hours slept','hours',sleep,'min="0" max="24" step="0.5"')
  root.querySelector('#log-weight').onclick = () => editLog(ctx,'weights','Weigh in · '+formatDate(day),'Body weight (lb)','lb',weight,'min="0.1" step="any"')
  if (ctx.action === 'weigh') root.querySelector('#log-weight').click()
  const backup = root.querySelector('#backup')
  if (backup) backup.onclick = async () => {
    await exportBackup()
    ctx.refresh()
    toast('Backup created')
  }
}
