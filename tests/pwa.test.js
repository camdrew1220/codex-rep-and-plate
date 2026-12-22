import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { DB_NAME } from '../js/db.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url))
test('service worker precaches every first-party app asset', () => {
  const worker = read('sw.js').toString()
  const expected = ['','index.html','manifest.webmanifest']
  for (const dir of ['js','css','icons']) {
    for (const file of readdirSync(new URL('../'+dir, import.meta.url))) {
      expected.push(dir+'/'+file)
    }
  }
  for (const file of expected) assert.ok(worker.includes("'./"+file+"'"), 'Uncached: '+file)
  assert.match(worker,/PREFIX = '[^']*codex/)
  assert.match(DB_NAME,/codex/)
})
test('installation stays relative to the project root, with full-size PNGs', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'))
  assert.equal(manifest.scope,'./')
  assert.equal(manifest.start_url,'./')
  assert.equal(manifest.short_name,'R&P Codex')
  for (const {src,sizes} of [...manifest.icons,{src:'icons/180.png',sizes:'180x180'}]) {
    const image = read(src)
    assert.equal(image.toString('ascii',1,4),'PNG')
    assert.equal(image.readUInt32BE(16)+'x'+image.readUInt32BE(20),sizes)
  }
})
