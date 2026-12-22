// Node 24 resolves an explicit directory argument through its index.
import { readdirSync } from 'node:fs'
for (const file of readdirSync(import.meta.dirname).filter(file => file.endsWith('.test.js'))) {
  await import('./' + file)
}
