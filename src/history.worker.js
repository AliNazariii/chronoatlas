import { atPoint, spatialIndex } from './model.js'
import { annualRows, modernSpans } from './history.js'

const indices = new Map()
let latest = 0

function loadIndex(base, file) {
  // A second click can reuse a download before the first query has finished.
  if (!indices.has(file)) {
    const pending = fetch(new URL(file, base))
      .then(async response => {
        if (!response.ok) throw new Error(file)
        return spatialIndex((await response.json()).features)
      })
      .catch(error => {
        indices.delete(file)
        throw error
      })
    indices.set(file, pending)
  }
  return indices.get(file)
}

self.onmessage = async ({ data: { id, base, records, point } }) => {
  latest = id
  const queue = Object.entries(Object.groupBy(records, rec => rec.detailFile || rec.file))
  // Start the modern interval archive immediately, overlapping it with shorter reads.
  queue.sort((a,b) => b[1].length-a[1].length)
  const pending = queue.values()
  const rows = []
  let intervals = []
  async function consume() {
    for (const [file, dates] of pending) {
      if (latest !== id) return
      const index = await loadIndex(base, file)
      if (latest !== id) return
      const matches = atPoint(index, point)
      rows.push(...annualRows(matches, dates))
      if (dates[0].sourceId === 'cshapes') intervals = modernSpans(matches)
      self.postMessage({id, done:false, count:rows.length})
    }
  }
  try {
    await Promise.all(Array.from({length:Math.min(5,queue.length)},consume))
    if (latest === id) self.postMessage({id,done:true,intervals,rows:rows.sort((a,b)=>a.year-b.year)})
  } catch {
    if (latest === id) {
      latest = 0
      self.postMessage({id,error:true})
    }
  }
}
