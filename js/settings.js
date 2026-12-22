import { state, save, fresh } from './db.js'
import { formatDate, today } from './dates.js'
import { parseBackup } from './backup.js'
import { suggest } from './targets.js'
import { icon, modal, toast } from './ui.js'

const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
export function settings(root, ctx) {
  const s = state.settings
  const field = (key,label) => `<label>${label}<input type="number" inputmode="decimal" name="${key}" value="${s[key]}" min="0.1" step="any" required></label>`
  root.innerHTML = `<header class="row"><h1>Settings</h1></header>
    <form class="card stack">
      <div class="inline"><span class="badge">${icon('target')}</span><h2>Daily targets</h2></div>
      <div class="grid3">${field('calories','Calories')}${field('protein','Protein (g)')}${field('water','Water (oz)')}</div>
      <button type="button" id="helper">Suggest targets</button>
      <div class="grid2">${field('bottle','Bottle (oz)')}<label>Weigh-in day<select name="weighDay">${days.map((day,i)=>`<option value="${i}" ${s.weighDay===i?'selected':''}>${day}</option>`).join('')}</select></label></div>
      <button class="primary">Save settings</button>
    </form>
    <section class="card stack">
      <div class="inline"><span class="badge">${icon('backup')}</span><h2>Backup</h2></div>
      <p>${state.lastBackup?'Last exported ' + formatDate(state.lastBackup,{dateStyle:'medium'}):'No backup yet.'} Your journal lives on this device. Save a copy in Files to protect it.</p>
      <div class="grid2"><button id="export">Export backup</button><button id="import">Import backup</button></div>
      <input hidden type="file" accept=".json,application/json">
    </section>
    <button class="danger" id="reset">Delete all data</button>
    <small class="muted" style="text-align:center">Rep &amp; Plate Codex · Version 1</small>`
  const form = root.querySelector('form')
  form.onsubmit = async event => {
    event.preventDefault()
    for (const [key,value] of new FormData(form)) s[key] = Number(value)
    await save()
    toast('Settings saved')
  }
  root.querySelector('#helper').onclick = () => {
    const latest = [...state.weights].sort((a,b)=>b.date.localeCompare(a.date))[0]
    const d = modal('Starting targets',`<form class="stack">
      <p>For gaining weight, try 18 calories, 0.9 g of protein and 0.5 oz of water per pound. These estimates are a starting point. Adjust them as you go.</p>
      <label>Body weight (lb)<input required type="number" min="1" step="any" inputmode="decimal" value="${latest?.lb ?? ''}"></label>
      <output></output><button class="primary">Use estimates</button></form>`)
    const input = d.querySelector('input')
    input.oninput = () => {
      const t = input.validity.valid && suggest(input.valueAsNumber)
      d.querySelector('output').textContent = t ? `${t.calories} cal · ${t.protein} g protein · ${t.water} oz water` : ''
    }
    input.oninput()
    input.focus()
    d.querySelector('form').onsubmit = e => {
      e.preventDefault()
      for (const [key,value] of Object.entries(suggest(input.valueAsNumber))) form.elements[key].value = value
      d.close()
      toast('Review targets and tap Save settings')
    }
  }
  root.querySelector('#export').onclick = async () => {
    const copy = {...state,lastBackup:today()}
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(copy)],{type:'application/json'}))
    a.download = 'rep-plate-codex-' + today() + '.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    state.lastBackup = copy.lastBackup
    await save()
    ctx.refresh()
    toast('Backup created')
  }
  const file = root.querySelector('[type=file]')
  root.querySelector('#import').onclick = () => file.click()
  file.onchange = async () => {
    if (!file.files.length) return
    try {
      const data = parseBackup(await file.files[0].text())
      if (confirm(`Replace all current data with this backup? It contains ${data.meals.length} food entries and ${data.workouts.length} workouts. This cannot be undone.`)) {
        await save(data)
        location.reload()
      }
    } catch (error) { alert(error.message) }
    file.value = ''
  }
  root.querySelector('#reset').onclick = () => {
    const d = modal('Delete all data?',`<form class="stack"><p>This permanently erases your journal, custom exercises, templates and settings from this device. Export a backup first if you want to keep them.</p>
      <label>Type DELETE to confirm<input autocomplete="off" required pattern="DELETE"></label>
      <button class="danger">Permanently delete everything</button></form>`)
    d.querySelector('form').onsubmit = async e => {
      e.preventDefault()
      await save(fresh())
      location.reload()
    }
  }
}
