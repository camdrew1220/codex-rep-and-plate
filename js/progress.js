import { state } from './db.js'
import { addDays, formatDate, today } from './dates.js'
import { totals } from './habits.js'
import { weightChange } from './weighin.js'
import { estimatedMax } from './training.js'
import { esc, fmt, icon } from './ui.js'
import { dailyRows, weeklyRows, period, average, lifts, liftRows, monthGrid } from './trends.js'
import { drawChart, shortDate } from './charts.js'

const metrics = {
  calories:['Calories','cal'],
  protein:['Protein','g'],
  water:['Water','oz'],
  sleep:['Sleep','hr']
}
const title = (iconName,text) => `<div class="inline"><span class="badge">${icon(iconName)}</span><h2>${text}</h2></div>`
const rounded = n => n == null ? '–' : fmt(Math.round(n*10)/10)

export function progress(root, ctx) {
  const now = today()
  const catalog = lifts(state.workouts)
  let days = 7, metric = 'calories', weekly = false
  let dates, rows
  root.innerHTML = `<header class="row"><h1>Progress</h1>
      <button class="plain" aria-label="Jump to workout calendar">${icon('calendar',23)}</button></header>
    <div class="segment" aria-label="Time period">
      <button data-days="7">1 week</button><button data-days="30">1 month</button><button data-days="90">3 months</button>
    </div>
    <section class="stack card trend-card">
      <div class="row"><h2>Daily averages</h2><small data-range></small></div>
      <div class="trend-metrics"></div>
      <div class="row"><div class="segment"><button data-daily>Daily</button><button data-weekly>Weekly avg</button></div>
        <small data-goal></small></div>
      <div data-bars></div>
      <small>Averages include only days logged for each activity.</small>
    </section>
    <section class="stack card trend-card">
      <div class="row">${title('weight','Body weight')}<button class="plain" data-weigh>Weigh in</button></div>
      <div data-weight></div>
    </section>
    <section class="stack card trend-card">
      ${title('workouts','Lift progress')}
      ${catalog.length ? `<select aria-label="Lift">${catalog.map(([id,name]) =>
        `<option value="${esc(id)}">${esc(name)}</option>`).join('')}</select>` : '<p>Finish a lift to track your top weight and estimated one-rep max.</p>'}
      <div data-lift ${catalog.length?'':'hidden'}></div>
    </section>
    <section class="card stack trend-calendar"></section>`
  const find = selector => root.querySelector(selector)
  const calendar = find('.trend-calendar')
  find('header button').onclick = () => calendar.scrollIntoView({block:'center'})
  find('[data-weigh]').onclick = () => ctx.go('Today', today(), 'weigh')
  renderMonth(calendar, now.slice(0,8)+'01', now, ctx)

  function nutrition() {
    const [label,unit] = metrics[metric]
    const goal = state.settings[metric]
    for (const button of root.querySelectorAll('[data-metric]'))
      button.setAttribute('aria-pressed',button.dataset.metric === metric)
    find('[data-goal]').textContent = goal ? 'Goal '+fmt(goal)+' '+unit : ''
    find('[data-daily]').setAttribute('aria-pressed',!weekly)
    find('[data-weekly]').setAttribute('aria-pressed',weekly)
    const target = find('[data-bars]')
    target.style.setProperty('--series',metric==='sleep'?'var(--accent)':`var(--${metric})`)
    if (!rows.some(row => row[metric] != null)) {
      target.innerHTML = '<p>No ' + label.toLowerCase() + ' logged for these dates.</p>'
      return
    }
    drawChart(target,weekly ? weeklyRows(rows) : rows,{
      keys:[metric], bars:true, goal, label, describe:r => rounded(r[metric])+' '+unit
    })
  }
  function strength() {
    if (!catalog.length) return
    const results = liftRows(state.workouts, dates, find('select').value, estimatedMax)
    const target = find('[data-lift]')
    target.innerHTML = `<div class="row trend-legend"><small>Top weight</small><small>Est. one-rep max</small></div><div></div>`
    drawChart(target.lastElementChild,results,{
      keys:['top','max'], label:'Lift progress',
      describe:r => `${fmt(r.top)} lb · ${rounded(r.max)} lb`
    })
  }
  function weight() {
    const latest = rows.findLast(row => row.lb != null)
    const delta = weightChange(state.weights,now)
    const target = find('[data-weight]')
    if (!latest && delta == null) {
      target.innerHTML = '<p>Log two weigh-ins within four weeks to see your weight change.</p>'
      return
    }
    const change = delta == null ? '4-week change pending' :
      `${delta>0?'+':''}${rounded(delta)} lb in 4 weeks`
    target.innerHTML = `<div class="row"><h2>${latest ? fmt(latest.lb)+' lb' : '–'}</h2><small>${change}</small></div><div></div>`
    drawChart(target.lastElementChild,rows,{keys:['lb'],label:'Body weight',describe:r => fmt(r.lb)+' lb'})
  }
  function update() {
    dates = period(now,days)
    rows = dailyRows(state,dates,totals)
    for (const button of root.querySelectorAll('[data-days]'))
      button.setAttribute('aria-pressed',Number(button.dataset.days) === days)
    find('[data-range]').textContent = shortDate(dates[0])+' – '+shortDate(now)
    find('.trend-metrics').innerHTML = Object.entries(metrics).map(([key,[name,unit]]) =>
      `<button data-metric="${key}" style="--series:var(--${key==='sleep'?'accent':key})">
        ${icon(key,18)}<small>${name}</small><strong>${rounded(average(rows,key))}</strong><small>${unit}</small>
      </button>`).join('')
    for (const button of root.querySelectorAll('[data-metric]')) {
      button.onclick = () => { metric = button.dataset.metric; nutrition() }
    }
    nutrition()
    strength()
    weight()
  }
  for (const button of root.querySelectorAll('[data-days]')) {
    button.onclick = () => { days = Number(button.dataset.days); update() }
  }
  find('[data-daily]').onclick = () => { weekly = false; nutrition() }
  find('[data-weekly]').onclick = () => { weekly = true; nutrition() }
  if (catalog.length) find('select').onchange = strength
  update()
}

function renderMonth(root, first, now, ctx) {
  const {offset, dates} = monthGrid(state,first)
  const count = dates.filter(day => day.type==='trained').length
  const next = addDays(first,dates.length)
  root.innerHTML = `<div class="row"><h2>Workout calendar</h2><small>${count} training day${count===1?'':'s'}</small></div>
    <div class="row">
      <button class="plain" data-back aria-label="Previous month">${icon('left')}</button>
      <strong>${formatDate(first,{month:'long',year:'numeric'})}</strong>
      <button class="plain" data-forward aria-label="Next month" ${next>now?'disabled':''}>${icon('right')}</button>
    </div>
    <div class="trend-grid">
      ${[...'SMTWTFS'].map(day => `<small>${day}</small>`).join('')}
      ${'<span></span>'.repeat(offset)}
      ${dates.map(({date,type},i) =>
        `<button class="plain ${type}" data-date="${date}" ${date>now?'disabled':''}
          aria-label="${formatDate(date)} ${type}" ${date===now?'aria-current="date"':''}><span>${i+1}</span></button>`).join('')}
    </div>
    <div class="inline"><small class="trained">Workout</small><small class="rest">Rest day</small></div>`
  root.querySelector('[data-back]').onclick = () => renderMonth(root,addDays(first,-1).slice(0,8)+'01',now,ctx)
  root.querySelector('[data-forward]').onclick = () => renderMonth(root,next,now,ctx)
  for (const button of root.querySelectorAll('[data-date]')) button.onclick = () => ctx.go('Today',button.dataset.date)
}
