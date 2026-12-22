export function suggest(lb) {
  if (!Number.isFinite(lb) || lb <= 0) throw Error('Enter your weight in pounds.')
  return {calories: Math.round(lb * 18), protein: Math.round(lb * .9), water: Math.round(lb / 2)}
}
