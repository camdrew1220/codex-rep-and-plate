import { today } from './dates.js'

export const VERSION = 1
export const DB_NAME = 'rep-and-plate-codex'
export function fresh() {
  return {
    version: VERSION, created: today(), lastBackup: null,
    settings: {calories: 2800, protein: 150, water: 96, bottle: 24, weighDay: 0},
    meals: [], water: [], sleep: [], workouts: [], restDays: [], exercises: [],
    templates: [], weights: [], draft: null
  }
}

let db, revision = 0
export let state
export async function init() {
  db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('journal')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
  const record = await new Promise((resolve, reject) => {
    const req = db.transaction('journal').objectStore('journal').get('current')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  if (record && record.data.version !== VERSION) throw Error('This journal needs a different app version.')
  revision = record?.revision ?? 0
  state = record?.data ?? fresh()
  if (!record) await save()
}

// Snapshot each change at call time and serialize commits, including fast repeat taps.
let pending = Promise.resolve()
export function save(next = state) {
  state = next
  const data = structuredClone(next)
  pending = pending.then(() => new Promise((resolve, reject) => {
    const tx = db.transaction('journal','readwrite')
    const store = tx.objectStore('journal')
    const read = store.get('current')
    read.onsuccess = () => {
      if ((read.result?.revision ?? 0) !== revision) return tx.abort()
      store.put({data, revision: revision + 1}, 'current')
      tx.commit?.()
    }
    tx.oncomplete = () => { revision++; resolve() }
    tx.onabort = () => reject(tx.error ?? Error('Changed in another window.'))
  }))
  pending.catch(() => window.dispatchEvent(new Event('storageerror')))
  return pending
}

export const whenSaved = () => pending
