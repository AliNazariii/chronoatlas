import { readFileSync, writeFileSync } from 'node:fs'
import { places } from '../src/content.js'
import { spatialIndex, atPoint } from '../src/model.js'
import { annualRows, modernSpans } from '../src/history.js'
const dir = new URL('../public/atlas/', import.meta.url)
const read = (name) => JSON.parse(readFileSync(new URL(name, dir), 'utf8'))
const { snapshots } = read('index.json')
const out = Object.fromEntries(
  places.map((p) => [p.id, { point: p.coordinates, rows: [], intervals: [] }]),
)
for (const [file, dates] of Object.entries(
  Object.groupBy(snapshots, (r) => r.detailFile || r.file),
)) {
  const tree = spatialIndex(read(file).features)
  for (const p of places) {
    const hits = atPoint(tree, p.coordinates)
    const result = out[p.id]
    // A compact curated history needs only ancient samples and modern source intervals.
    if (dates[0].sourceId === 'cshapes') result.intervals = modernSpans(hits)
    else result.rows.push(...annualRows(hits, dates))
  }
}
writeFileSync(new URL('place-histories.json', dir), JSON.stringify(out) + '\n')
