import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  contains,
  atPoint,
  spatialIndex,
  formatYear,
  parseYear,
  shiftYear,
  ordinal,
  civil,
  nextDate,
  parseModernDate,
  datedFeatures,
  searchRecords,
  compareFootprints,
  equalAreaKm2,
  canCompare,
} from '../src/model.js'
import { annualRows, modernSpans } from '../src/history.js'
import { dateAssertion, displayAssertion } from '../src/chronology.js'
import { places, journeys, events, dossiers, sources } from '../src/content.js'
const read = (name) =>
  JSON.parse(readFileSync(new URL('../public/atlas/' + name, import.meta.url)))
const catalog = read('entities.json'),
  index = read('index.json'),
  archive = read('intervals.geojson'),
  histories = read('place-histories.json')
const rect = (x, y, w = 1, h = 1) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
  [x, y],
]
const box = (x, y, w, h) => ({
  type: 'Feature',
  bbox: [x, y, x + w, y + h],
  properties: { id: 'test' },
  geometry: { type: 'Polygon', coordinates: [rect(x, y, w, h)] },
})
test('civil year numbering round-trips across the BCE boundary', () => {
  for (const year of [-3000, -500, -2, -1, 1, 2, 100, 2019])
    assert.equal(civil(ordinal(year)), year)
  assert.equal(shiftYear(-1, 1), 1)
  assert.equal(shiftYear(1, -10), -10)
  assert.equal(ordinal(395) - ordinal(-27), 421)
  assert.equal(formatYear(-27), '۲۷ پ.م.')
})
test('year parser accepts BCE/CE and rejects year zero, ambiguity and trailing text', () => {
  for (const [text, year] of [
    [' 27 bc ', -27],
    ['-500', -500],
    ['200 AD', 200],
    ['1 CE', 1],
  ])
    assert.equal(parseYear(text), year)
  for (const invalid of ['0', '00 BCE', '-1 CE', '50 years', '1.5', ''])
    assert.equal(parseYear(invalid), null)
})
test('modern source dates use real inclusive calendar days', () => {
  assert.equal(parseModernDate('2000-02-29'), '2000-02-29')
  for (const d of [
    '1900-02-29',
    '2000-02-30',
    '1957-3-06',
    '1885-12-31',
    '2020-01-01',
  ])
    assert.equal(parseModernDate(d), null)
  const on = (date) =>
    datedFeatures(archive, { sourceId: 'cshapes', year: 1957, date }).find(
      (f) => f.properties.id === 'gw-452',
    ).properties
  assert.equal(on('1957-03-05').control, 'colony')
  assert.equal(on('1957-03-06').control, 'independent')
  assert.equal(on('1957-03-05').areaKm2, on('1957-03-06').areaKm2)
})
test('time navigation chooses real snapshots and leaves gaps explicit', () => {
  assert.equal(nextDate(index.snapshots, 116, -1).year, 100)
  assert.equal(nextDate(index.snapshots, 116, 1).year, 200)
  assert.equal(nextDate(index.snapshots, 2019, 1), undefined)
  assert.equal(
    index.snapshots.some((s) => s.year === 116),
    false,
  )
})
test('point queries preserve holes, boundaries and multiple claims', () => {
  const shell = box(0, 0, 10, 10)
  shell.geometry.coordinates.push(rect(2, 2, 2, 2).reverse())
  assert.equal(contains(shell.geometry, [3, 3]), false)
  assert.equal(contains(shell.geometry, [2, 3]), true)
  const b = box(4, 4, 3, 3)
  assert.equal(atPoint(spatialIndex([shell, b]), [5, 5]).length, 2)
  assert.equal(atPoint(spatialIndex([shell, b]), [90, 0]).length, 0)
})
test('antimeridian-split islands select both sides of the seam', () => {
  const geometry = {
    type: 'MultiPolygon',
    coordinates: [[rect(178, -18, 2, 1)], [rect(-180, -18, 2, 1)]],
  }
  assert.equal(contains(geometry, [179, -17.5]), true)
  assert.equal(contains(geometry, [-179, -17.5]), true)
  assert.equal(contains(geometry, [0, -17.5]), false)
})
test('cylindrical equal-area comparison responds to latitude, shared area and holes', () => {
  const a = box(0, 0, 2, 1),
    b = box(1, 0, 2, 1),
    result = compareFootprints([a], [b])
  assert.ok(Math.abs(result.gainedKm2 - 12363.7) < 2)
  assert.ok(Math.abs(result.gainedKm2 - result.lostKm2) < 1e-8)
  const polar = equalAreaKm2([[rect(0, 60, 1, 1)]])
  assert.ok(polar < result.gainedKm2 * 0.51 && polar > result.gainedKm2 * 0.48)
  assert.deepEqual(compareFootprints([a], [a]).gained, [])
  assert.equal(compareFootprints([], [a]), null)
  assert.equal(
    canCompare({ sourceId: 'x' }, { sourceId: 'y' }, [a], [b]),
    false,
  )
})
test('search finds alternate names and normalizes accents', () => {
  assert.equal(searchRecords(places, 'Teheran')[0].name, 'Tehran')
  assert.equal(searchRecords([{ name: 'Méroé' }], 'meroe')[0].name, 'Méroé')
  assert.ok(
    searchRecords(catalog, 'Achaemenid').some(
      (s) => s.id === 'achaemenid-empire',
    ),
  )
})
test('all journey stops, dossier relations and source references resolve', () => {
  assert.ok(journeys.length >= 5)
  const ids = new Set(catalog.map((c) => c.id)),
    placeIds = new Set(places.map((p) => p.id)),
    eventIds = new Set(events.map((e) => e.id))
  for (const entry of [
    ...places,
    ...events,
    ...dossiers,
    ...journeys.flatMap((j) => j.steps),
  ]) {
    assert.ok(entry.sourceIds.length > 0)
    for (const id of entry.sourceIds)
      assert.match(sources[id].url, /^https:\/\//)
    if (entry.placeId) assert.ok(placeIds.has(entry.placeId))
  }
  for (const d of dossiers) {
    assert.ok(ids.has(d.id))
    for (const e of d.eventIds || []) assert.ok(eventIds.has(e))
  }
  const rome = dossiers.find((d) => d.id === 'roman-empire')
  assert.ok(rome.successors.includes('Eastern Roman Empire'))
  assert.ok(rome.predecessors.includes('Roman Republic'))
})
test('uncertain, bounded and open dating assertions retain evidence precision', () => {
  const e = events.find((e) => e.id === 'persepolis-terrace')
  const date = dateAssertion(e)
  assert.equal(displayAssertion(date), 'حدود ۵۱۸ پ.م.')
  assert.equal(date.earliest, null)
  assert.equal(
    displayAssertion(dateAssertion({ earliest: -400, latest: -300 })),
    '۴۰۰ پ.م. – ۳۰۰ پ.م.',
  )
  assert.equal(displayAssertion(dateAssertion({ latest: 400 })), 'تا ۴۰۰ م.')
  assert.throws(() => dateAssertion({ year: 200, latest: 100 }))
  assert.throws(() => dateAssertion({ earliest: 1, latest: -1 }))
})
test('curated histories use matching coordinates, report conflict and never hide a status change', () => {
  for (const p of places) {
    assert.deepEqual(histories[p.id].point, p.coordinates)
    assert.equal(histories[p.id].rows.length, 39)
  }
  const cusco = histories.cusco.rows.find((r) => r.year === 1492)
  assert.ok(cusco.observations.find((o) => o.name === 'Wari').review)
  const g = histories.accra.intervals.find((r) => r.from === '1957-03-06')
  assert.equal(g.observations[0].control, 'independent')
  const rows = atPoint(spatialIndex(archive.features), histories.accra.point)
  assert.deepEqual(
    modernSpans(rows).map((s) => [s.from, s.to]),
    histories.accra.intervals.map((s) => [s.from, s.to]),
  )
  const y = annualRows(rows, [{ sourceId: 'cshapes', year: 1957 }])
  assert.equal(y[0].observations[0].subject, 'United Kingdom')
})
test('Persian numerals, Arabic keyboard variants, and a Gregorian leap day',()=>{
  assert.equal(parseYear('۵۰۰ پیش از میلاد'),-500)
  assert.equal(parseYear('۱۰۰ میلادی'),100)
  assert.equal(parseYear('۲۷ پ.م.'),-27)
  assert.equal(parseYear('٠'),null)
  assert.equal(parseModernDate('۱۹۵۷/۰۳/۰۶'),'1957-03-06')
  assert.equal(searchRecords([{name:'کی‌یف'}],'كي يف').length,1)
})
test('the Persian editorial edition preserves sources, years, identities and coordinates',async()=>{
  const fa=await import('../src/content-fa.js')
  const visible=(s)=>assert.match(s,/[آ-ی]/)
  for(const [records,translations] of [[places,fa.places],[events,fa.events],[dossiers,fa.dossiers],[journeys,fa.journeys]]){
    assert.deepEqual(records.map(x=>x.id),translations.map(x=>x.id))
    for(const [i,t] of translations.entries()){
      visible(t.title||t.name)
      if(t.sourceIds)assert.deepEqual(t.sourceIds,records[i].sourceIds)
      if(t.coordinates)assert.deepEqual(t.coordinates,records[i].coordinates)
      if(t.steps)for(const [n,stop] of t.steps.entries()){
        visible(stop.text);assert.equal(stop.year,records[i].steps[n].year)
      }
    }
  }
  for(const [id,s] of Object.entries(fa.sources)){visible(s.title);assert.equal(s.url,sources[id].url)}
  assert.equal(parseYear('۴۰۰ ق.م.'),-400)
})
test('reviewed political transitions retain citations and independently mapped endpoints',async()=>{
  const {relations}=await import('../src/relations.js')
  const ids=new Set(catalog.map(row=>row.id))
  for(const r of relations){
    assert.ok(ids.has(r.from)&&ids.has(r.to));assert.notEqual(r.from,r.to)
    assert.ok(r.year && r.sourceIds.every(id=>sources[id]))
  }
})
