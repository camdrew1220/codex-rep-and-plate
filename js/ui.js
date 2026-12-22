import { today, addDays, formatDate } from './dates.js'

const paths = {
  today:'M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  food:'M3 3v6q0 3 3 3t3-3V3M6 3v18M19 21V3q-5 3-5 11h5',
  workouts:'M6 5v14m12-14v14M3 8v8m18-8v8M1 12h2m3 0h12m3 0h2',
  progress:'M4 20v-6m5 6V9m6 11V4m5 16V8',
  settings:'M10 2h4l.7 2.7 2 .9L19.4 5l2 3.4-1.9 2.1v3l1.9 2.1-2 3.4-2.7-.6-2 .9L14 22h-4l-.7-2.7-2-.9-2.7.6-2-3.4 1.9-2.1v-3L2.6 8.4l2-3.4 2.7.6 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  left:'m15 6-6 6 6 6', right:'m9 6 6 6-6 6', plus:'M5 12h14M12 5v14',
  check:'m4 12 5 5L20 6', close:'m6 6 12 12M6 18 18 6', arrow:'M3 12h17m-6-6 6 6-6 6',
  water:'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z',
  sleep:'M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  calories:'M12 22c-9 0-10-10-5-15q0 4 3 5c-1-5 4-5 2-10 11 7 11 20 0 20Z',
  protein:'M15 3a6 6 0 0 1 6 6c0 6-6 8-10 7l-4 4a2 2 0 1 1-3-3 2 2 0 1 1 3-3l1-1C7 8 9 3 15 3ZM15 7l2 2',
  weight:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 8q5-3 10 0m-5 4 2-4',
  history:'M3 12a9 9 0 1 0 2-6L3 9m0-5v5h5m4-2v5l3 2',
  target:'M22 12a10 10 0 1 1-10-10m5 10a5 5 0 1 1-5-5m0 5L21 3m-4 0v4h4',
  backup:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18',
  timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 8v4l3 1',
  edit:'m4 16 13-13 4 4-13 13-5 1zM14 6l4 4',
  trophy:'M7 3h10v6q0 6-5 6T7 9zM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 3v5m-4 1h8'
}
export const icon = (name, size=20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
export const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const uid = () => crypto.randomUUID()
export const fmt = n => n.toLocaleString('en-US',{maximumFractionDigits:2})

export function dayHeader(title, day) {
  return `<header class="row"><h1>${title}</h1><div class="day-nav">
    <button class="plain" data-prev aria-label="Previous day">${icon('left')}</button>
    <button class="plain" data-today aria-label="Go to today">${formatDate(day)}</button>
    <button class="plain" data-next aria-label="Next day" ${day>=today()?'disabled':''}>${icon('right')}</button></div></header>`
}
export function bindDay(root, day, change) {
  root.querySelector('[data-prev]').onclick = () => change(addDays(day,-1))
  root.querySelector('[data-next]').onclick = () => change(addDays(day,1))
  root.querySelector('[data-today]').onclick = () => change(today())
}
export function modal(title, html) {
  const dialog = document.querySelector('dialog')
  dialog.innerHTML = `<div class="row"><h2>${esc(title)}</h2><button class="plain" aria-label="Close">${icon('close')}</button></div>${html}`
  dialog.querySelector('button').onclick = () => dialog.close()
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  return dialog
}
let timeout
export function toast(message, undo) {
  const box = document.querySelector('#toast')
  box.textContent = message
  if (undo) {
    const button = document.createElement('button')
    button.textContent = 'Undo'
    button.onclick = () => {
      button.disabled = true
      undo()
    }
    box.append(button)
  }
  box.classList.add('show')
  clearTimeout(timeout)
  timeout = setTimeout(() => {
    box.classList.remove('show')
    box.querySelector('button')?.remove()
  }, undo ? 4000 : 2700)
}
