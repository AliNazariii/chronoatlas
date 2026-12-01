import { atPoint, spatialIndex } from './model.js'
import { annualRows, modernSpans } from './history.js'
const indices = new Map()
async function searchFile(base, file, point) {
  if (!indices.has(file)) {
    const response = await fetch(new URL(file, base))
    if (!response.ok) throw new Error(file)
    indices.set(file, spatialIndex((await response.json()).features))
  }
  return atPoint(indices.get(file), point)
}
let latest = 0
self.onmessage = async ({ data: { id, base, records, point } }) => {
  latest = id
  try {
    const rows = []
    let intervals = []
    for (const [file, dates] of Object.entries(
      Object.groupBy(records, (rec) => rec.detailFile || rec.file),
    )) {
      if (latest !== id) return
      const matches = await searchFile(base, file, point)
      rows.push(...annualRows(matches, dates))
      if (dates[0].sourceId === 'cshapes') intervals = modernSpans(matches)
      self.postMessage({ id, done: false, count: rows.length })
    }
    self.postMessage({
      id,
      done: true,
      intervals,
      rows: rows.sort((a, b) => a.year - b.year),
    })
  } catch {
    self.postMessage({ id, error: true })
  }
}
