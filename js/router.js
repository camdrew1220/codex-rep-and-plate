import { workouts } from './workouts.js'
import { progress } from './progress.js'
import { food } from './food.js'
import { dashboard } from './today.js'
import { init, whenSaved } from './db.js'
import { today } from './dates.js'
import { icon, toast } from './ui.js'
import { settings } from './settings.js'

const page = document.querySelector('#page')
const nav = document.querySelector('nav')
const tabs = {Today:dashboard, Food:food, Workouts:workouts, Progress:progress, Settings:settings}
let current = today()
const ctx = {
  tab:'Today', day:current, action:null,
  refresh() {
    page.replaceChildren()
    tabs[ctx.tab](page,ctx)
    ctx.action = null
  },
  go(tab, day=today(), action=null) {
    Object.assign(ctx,{tab,day,action})
    for (const button of nav.children) {
      if (button.textContent === tab) button.setAttribute('aria-current','page')
      else button.removeAttribute('aria-current')
    }
    ctx.refresh()
    window.scrollTo(0,0)
  }
}
function checkDay() {
  const now = today()
  if (now !== current && !document.querySelector('dialog').open && !page.querySelector('input:focus')) {
    const roll = ctx.day === current
    current = now
    if (ctx.tab === 'Progress' || (roll && ['Today','Food','Workouts'].includes(ctx.tab))) {
      ctx.go(ctx.tab)
    }
  }
}
window.addEventListener('storageerror', () => {
  page.innerHTML = '<h2>Couldn’t save changes</h2><p>Check your available storage and close other windows of this app. Reload to return to the last saved version.</p>'
  nav.hidden = true
  nav.replaceChildren()
  document.querySelector('dialog').close()
})
try {
  await init()
  for (const tab of Object.keys(tabs)) {
    const button = document.createElement('button')
    button.innerHTML = '<span>' + icon(tab.toLowerCase(),23) + '</span>' + tab
    button.onclick = () => ctx.go(tab)
    nav.append(button)
  }
  ctx.go('Today')
  document.addEventListener('visibilitychange', checkDay)
  setInterval(checkDay,30000)
} catch (error) {
  page.innerHTML = '<h2>Couldn’t open your journal</h2><p>Check that browser storage is enabled and reload.</p>'
  console.error(error)
}
if ('serviceWorker' in navigator) {
  let controlled = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) whenSaved().then(() => location.reload())
    controlled = true
  })
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg => {
    // Check on launch and when iOS resumes a suspended app.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) reg.update().catch(() => {})
    })
  }).catch(() => toast('Connect to finish offline setup'))
}
