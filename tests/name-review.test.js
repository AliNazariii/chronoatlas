import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const json = file => JSON.parse(readFileSync(new URL('../public/atlas/' + file, import.meta.url)))
const review = json('name-review.json')
const labels = json('labels-fa.json')

test('the review covers the original 1,823 transcriptions and preserves their exact former labels', () => {
  const keys = Object.keys(review).sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)))
  const original = Object.fromEntries(keys.map(name => [name, review[name].previous]))
  assert.equal(keys.length, 1823)
  assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'),
    'aefaffd68caf1f480124fa441a930a5ed0396dcb1e61692f753dac16487bcb46')
})

test('every reviewed display name follows its decision and every replacement cites a source', () => {
  for (const [name, record] of Object.entries(review)) {
    if (record.status === 'sourced') {
      assert.equal(labels[name], record.fa, name)
      assert.match(record.fa, /\p{Script=Arabic}/u, name)
      assert.ok(record.source && record.note, name)
      assert.equal(new URL(record.url).protocol, 'https:', name)
    } else {
      assert.ok(['no-entry', 'unconfirmed'].includes(record.status), name)
      assert.equal(labels[name], record.previous, name)
      assert.equal(record.fa, undefined, name)
    }
  }
})

test('regional homonyms and aliases keep their own identity and evidence', () => {
  assert.equal(labels['Oxus'], 'تمدن جیحون')
  assert.equal(labels['M?ori'], labels['Māori'])
  assert.equal(labels['Monte Alb?n'], labels['Monte Albán'])
  assert.equal(labels['Awá'], 'آوا')
  assert.equal(review['Ãwa'].status, 'no-entry')
  for (const name of ['Beaver', 'Sana', 'Jukun', 'Mohawk (Kalapuya)'])
    assert.equal(review[name].status, 'unconfirmed', name)
  assert.notEqual(review['Maskat'].url, review['Mascat'].url)
})

test('the 1492 map flags both archaeological dating conflicts only on the affected observations', async () => {
  const { displayFeature } = await import('../src/persian.js')
  for (const name of ['Hopewell', 'Hohokam']) {
    const properties = {name, year:1492, sourceId:'historical-basemaps'}
    const mapped = displayFeature({properties}).properties
    assert.match(mapped.review, /۱۴۹۲/)
    assert.equal(new URL(mapped.reviewUrl).hostname, 'www.nps.gov')
    assert.equal(displayFeature({properties:{...properties, year:100}}).properties.review, undefined)
  }
})
