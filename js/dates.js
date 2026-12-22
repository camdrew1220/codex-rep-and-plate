const pad = n => String(n).padStart(2, '0')
export function today(d = new Date()) {
  return [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-')
}
export const local = day => new Date(day + 'T12:00:00')
export function addDays(day, count) {
  const d = local(day)
  d.setDate(d.getDate() + count)
  return today(d)
}
export const weekStart = day => addDays(day, -local(day).getDay())
export const formatDate = (day, options = {weekday:'short', month:'short', day:'numeric'}) =>
  local(day).toLocaleDateString('en-US', options)
export const validDay = day => typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && today(local(day)) === day
