import { formatDate } from './dates.js'
import { fmt } from './ui.js'

export const shortDate = day => formatDate(day, {month:'short', day:'numeric'})

// Keep x positions proportional to elapsed days even when weigh-ins are sparse.
export function drawChart(root, rows, {keys, label, describe, goal, bars = false}) {
  const indices = rows.map((_,i) => i).filter(i => rows[i][keys[0]] != null)
  if (!indices.length) {
    root.innerHTML = '<p>No entries in this period.</p>'
    return
  }
  const values = indices.flatMap(i => keys.map(key => rows[i][key]))
  const high = Math.max(...values, goal ?? 0)
  const low = bars ? 0 : Math.min(...values)
  const pad = bars ? 0 : Math.max(1, (high-low)*.12)
  const min = Math.max(0,Math.floor(low-pad))
  // Use round ticks and keep the goal line clear of the top grid line.
  const quantum = high >= 1000 ? 200 : high >= 100 ? 10 : 2
  const max = bars ? Math.max(quantum,Math.ceil(high*1.04/quantum)*quantum) :
    Math.max(1,Math.ceil(high+pad))
  const step = 270/rows.length
  const x = i => 44 + (i+.5)*step
  const y = value => 116-104*(value-min)/(max-min)
  const tick = v => `<text x="38" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>
    <path d="M44 ${y(v)}H314" stroke="var(--line)"/>`
  const barWidth = Math.min(26, step*.7)
  function bar(i) {
    const height = Math.max(2,116-y(rows[i][keys[0]]))
    return `<rect x="${x(i)-barWidth/2}" y="${116-height}" width="${barWidth}" height="${height}"
      rx="${Math.min(barWidth/2,4)}" fill="var(--series)"/>`
  }
  function line(key, n) {
    const color = n ? 'var(--ink)' : 'var(--series)'
    const points = indices.map(i => x(i)+','+y(rows[i][key])).join(' ')
    return `<polyline points="${points}" stroke="${color}" stroke-width="2.5" ${n?'stroke-dasharray="4 4"':''}
        fill="none" stroke-linejoin="round"/>
      ${indices.map(i => `<circle cx="${x(i)}" cy="${y(rows[i][key])}" r="${indices.length>30?2:3.7}"
        stroke="var(--card)" stroke-width="1" fill="${color}"/>`).join('')}`
  }
  root.innerHTML = `<div class="trend-chart" role="slider" tabindex="0" aria-label="${label}"
      aria-valuemin="1" aria-valuemax="${indices.length}">
    <svg aria-hidden="true" viewBox="0 0 320 144">
      ${[min,(min+max)/2,max].map(tick).join('')}
      ${bars ? indices.map(bar).join('') : keys.map(line).join('')}
      ${goal ? `<path stroke="var(--ink)" stroke-dasharray="4 4" stroke-width="1.5" d="M44 ${y(goal)}H314"/>` : ''}
      <text x="44" y="137">${shortDate(rows[0].date)}</text>
      <text x="314" y="137" text-anchor="end">${shortDate(rows.at(-1).end ?? rows.at(-1).date)}</text>
      <line y1="6" y2="120" stroke="var(--ink)" opacity=".45"/>
    </svg></div><div class="row small"></div>`
  const chart = root.firstElementChild
  const marker = chart.querySelector('line')
  let active
  function select(index) {
    active = Math.max(0, Math.min(indices.length-1,index))
    const row = rows[indices[active]]
    const date = shortDate(row.date) + (row.end && row.end !== row.date ? ' – '+shortDate(row.end) : '')
    const value = describe(row)
    chart.setAttribute('aria-valuenow',active+1)
    chart.setAttribute('aria-valuetext',date+', '+value)
    marker.setAttribute('x1',x(indices[active]))
    marker.setAttribute('x2',x(indices[active]))
    root.lastElementChild.innerHTML = `<span class="muted">${date}</span><strong>${value}</strong>`
  }
  select(indices.length-1)
  function point(e) {
    const box = chart.getBoundingClientRect()
    const pos = 320*(e.clientX-box.left)/box.width
    const nearest = indices.reduce((best,i) => Math.abs(x(i)-pos)<Math.abs(x(best)-pos) ? i : best)
    select(indices.indexOf(nearest))
  }
  chart.onpointerdown = point
  chart.onpointermove = e => { if (e.buttons) point(e) }
  chart.onkeydown = e => {
    const index = {ArrowRight:active+1, ArrowUp:active+1, ArrowLeft:active-1, ArrowDown:active-1, Home:0, End:indices.length-1}[e.key]
    if (index !== undefined) {
      e.preventDefault()
      select(index)
    }
  }
}
