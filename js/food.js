import { state, save } from './db.js'
import { today, formatDate } from './dates.js'
import { icon, dayHeader, bindDay, esc, fmt, modal, toast, uid } from './ui.js'
import { mealAt, mealTypes, mealTotals, mealHistory, suggestMeals } from './meals.js'

const label = type => type[0].toUpperCase() + type.slice(1)
const nutrition = meal => `${fmt(meal.calories)} cal · ${fmt(meal.protein)} g protein`
const symbols = {
  breakfast: 'M2 18h20M5 21h14M7 18a5 5 0 0 1 10 0M3 9l2 2m16-2-2 2M12 3v6m-3-3 3-3 3 3',
  lunch: 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  dinner: 'M21 14A9 9 0 0 1 10 3a9.5 9.5 0 1 0 11 11ZM18 3v6m-3-3h6',
  snack: 'M12 8C4 4 1 11 6 19c2 3 4 1 6 1s4 2 6-1C23 11 20 4 12 8ZM12 8q0-5 4-6'
}

function goal(key, value) {
  const target = state.settings[key]
  return `<div class="food-goal" style="--goal:var(--${key})">
    <h3>${icon(key,18)} ${label(key)}</h3>
    <strong>${fmt(value)}</strong> <small>/ ${fmt(target)}${key==='protein'?' g':''}</small>
    <div><span style="width:${Math.min(100,value/target*100)}%"></span></div>
  </div>`
}

function row(entry, history=false) {
  return `<button class="plain row wide food-entry" data-edit="${entry.id}">
    <span>${esc(entry.name)}<small>${history?label(entry.type)+' · ':''}${nutrition(entry)}</small></span>
    ${icon('right',17)}</button>`
}

function group(type, entries) {
  return `<section class="card food-group">
    <div class="row">
      <div class="inline">
        <span class="badge"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[type]}"/></svg></span>
        <div><h3>${type === 'snack' ? 'Snacks' : label(type)}</h3>
          ${entries.length > 1 ? `<small>${nutrition(mealTotals(entries))}</small>` : ''}</div>
      </div>
      <button class="plain" data-add="${type}" aria-label="Add to ${type}">${icon('plus')}</button>
    </div>
    ${entries.map(entry => row(entry)).join('')}
  </section>`
}

export function food(root, ctx) {
  const day = ctx.day
  const entries = state.meals.filter(entry => entry.date === day)
  const total = mealTotals(entries)
  const meal = mealAt(new Date().getHours())
  root.innerHTML = `${dayHeader('Food',day)}
    <section class="card stack">
      <div class="grid2 food-goals">${goal('calories',total.calories)}${goal('protein',total.protein)}</div>
      <div class="grid2">
        <button class="primary" data-add="${meal}">${icon('plus')} Add meal</button>
        <button data-add="snack">${icon('plus')} Add snack</button>
      </div>
    </section>
    <div class="row food-heading"><h2>Food log</h2><button class="plain" data-history>${icon('history',18)} History</button></div>
    ${mealTypes.map(type => group(type,entries.filter(e=>e.type === type))).join('')}`
  bindDay(root,day,date => ctx.go('Food',date))
  const open = (type, entry) => editor(entry ?? {date:day,type}, date => ctx.go('Food',date))
  root.querySelector('[data-history]').onclick = () => historyView(root,ctx)
  for (const button of root.querySelectorAll('[data-add]')) {
    button.onclick = () => open(button.dataset.add)
  }
  bindEdits(root, entry => open(entry.type,entry))
  if (ctx.action === 'meal' || ctx.action === 'snack') open(ctx.action === 'meal' ? meal : 'snack')
}

function bindEdits(root, edit) {
  for (const button of root.querySelectorAll('[data-edit]')) {
    button.onclick = () => edit(state.meals.find(entry => entry.id === button.dataset.edit))
  }
}

function historyView(root,ctx) {
  root.innerHTML = `<header class="inline"><button aria-label="Back to food" class="plain">${icon('left',24)}</button><h1>Food history</h1></header>
    <div class="food-search">
      <input type="search" aria-label="Search by name" placeholder="Search by name">
      <select aria-label="Filter by type"><option value="">All types</option>${mealTypes.map(t=>`<option value="${t}">${label(t)}</option>`).join('')}</select>
    </div>
    <div class="stack" data-results></div>`
  window.scrollTo(0,0)
  root.querySelector('button').onclick = () => ctx.refresh()
  const search = root.querySelector('input')
  const type = root.querySelector('select')
  const results = root.querySelector('[data-results]')
  function render() {
    const entries = mealHistory(state.meals,search.value,type.value)
    const dates = new Map()
    for (const entry of entries) {
      if (!dates.has(entry.date)) dates.set(entry.date,[])
      dates.get(entry.date).push(entry)
    }
    results.innerHTML = [...dates].map(([date,meals]) =>
      `<section class="card food-group"><h3><button class="plain wide row" data-date="${date}">
        ${formatDate(date,{dateStyle:'medium'})} ${icon('calendar',18)}</button></h3>
        ${meals.map(entry=>row(entry,true)).join('')}</section>`
    ).join('') || `<p class="card">${state.meals.length?'No entries match these filters.':'Your meals and snacks will appear here.'}</p>`
    for (const button of results.querySelectorAll('[data-date]')) {
      button.onclick = () => ctx.go('Food',button.dataset.date)
    }
    bindEdits(results, entry => editor(entry,render))
  }
  search.oninput = type.onchange = render
  render()
}

// Let the dashboard reuse the same editor without leaving the selected day.
export function quickFood(date, done) {
  editor({date,type:mealAt(new Date().getHours())},done)
}

function editor(entry, done) {
  const title = entry.id ? 'Edit entry' : entry.type === 'snack' ? 'Add snack' : 'Add meal'
  const d = modal(title,`<form class="stack" autocomplete="off">
    <div class="segment food-kind" role="radiogroup" aria-label="Meal type">
      ${mealTypes.map(type => `<label><input type="radio" name="type" value="${type}" ${type===entry.type?'checked':''}>${label(type)}</label>`).join('')}
    </div>
    <div>
      <label>Name<input name="food" value="${esc(entry.name ?? '')}" placeholder="Enter a food" required pattern=".*\\S.*" enterkeyhint="next"></label>
      <div data-suggestions></div>
    </div>
    <div class="grid2">
      <label>Calories<input type="number" inputmode="decimal" name="calories" value="${entry.calories ?? ''}" min="0" step="any" required enterkeyhint="next"></label>
      <label>Protein (g)<input type="number" inputmode="decimal" name="protein" value="${entry.protein ?? ''}" min="0" step="any" required enterkeyhint="done"></label>
    </div>
    <label>Date<input type="date" name="date" required max="${today()}" value="${entry.date}"></label>
    <button class="primary">Save ${entry.id?'changes':'entry'}</button>
    ${entry.id ? '<button type="button" class="danger">Delete entry</button>' : ''}
  </form>`)
  const form = d.querySelector('form')
  const fields = form.elements
  const suggestions = d.querySelector('[data-suggestions]')
  if (!entry.id) fields.food.focus()
  fields.food.oninput = () => {
    const matches = suggestMeals(state.meals, fields.food.value)
    suggestions.innerHTML = matches.map(m =>
      `<button type="button" class="plain wide row food-entry"><span>${esc(m.name)}<small>${nutrition(m)}</small></span>${icon('history',18)}</button>`
    ).join('')
    for (const [i,button] of [...suggestions.children].entries()) {
      button.onclick = () => {
        fields.food.value = matches[i].name
        fields.calories.value = matches[i].calories
        fields.protein.value = matches[i].protein
        suggestions.replaceChildren()
        fields.food.blur()
      }
    }
  }
  fields.calories.onfocus = fields.protein.onfocus = () => suggestions.replaceChildren()
  async function finish(date,message) {
    form.querySelectorAll('button').forEach(button => button.disabled = true)
    await save()
    d.close()
    done(date)
    toast(message)
  }
  form.onsubmit = e => {
    e.preventDefault()
    const updated = {
      id:entry.id ?? uid(), name:fields.food.value.trim(), type:fields.type.value,
      calories:fields.calories.valueAsNumber, protein:fields.protein.valueAsNumber,
      date:fields.date.value
    }
    if (entry.id) Object.assign(entry, updated)
    else state.meals.push(updated)
    finish(updated.date,entry.id?'Changes saved':'Entry saved')
  }
  if (entry.id) d.querySelector('.danger').onclick = () => {
    if (!confirm('Delete this food entry?')) return
    state.meals = state.meals.filter(m=>m.id !== entry.id)
    finish(entry.date,'Entry deleted')
  }
}
