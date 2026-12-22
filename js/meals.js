export const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack']

export function mealAt(hour) {
  if (hour < 11) return 'breakfast'
  return hour < 16 ? 'lunch' : 'dinner'
}

export function mealTotals(meals) {
  let calories = 0, protein = 0
  for (const entry of meals) {
    calories += entry.calories
    protein += entry.protein
  }
  return {calories, protein}
}

const normalize = name => name.trim().toLowerCase().replace(/\s+/g, ' ')

export function mealHistory(meals, query = '', type = '') {
  const term = normalize(query)
  // Later additions on the same local day come first.
  return meals.filter(m => (!type || type === m.type) && normalize(m.name).includes(term))
    .reverse().sort((a,b) => b.date.localeCompare(a.date))
}

export function suggestMeals(meals, query) {
  if (!query.trim()) return []
  const results = new Map()
  for (const entry of mealHistory(meals, query)) {
    const key = normalize(entry.name)
    if (!results.has(key)) results.set(key, entry)
    if (results.size === 4) break
  }
  return [...results.values()]
}
