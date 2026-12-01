import {displayFeature} from './persian.js'
import { datedFeatures } from './model.js'

export const atlasBase = new URL('./atlas/', document.baseURI)
const cache = new Map()
export function getFile(name) {
  if (cache.has(name)) {
    const value = cache.get(name)
    cache.delete(name)
    cache.set(name, value)
    return value
  }
  const promise = fetch(new URL(name, atlasBase))
    .then((response) => {
      if (!response.ok) throw new Error('Could not load ' + name)
      return response.json()
    })
    .catch((error) => {
      cache.delete(name)
      throw error
    })
  cache.set(name, promise)
  if (cache.size > 10) cache.delete(cache.keys().next().value)
  return promise
}
export async function getFeatures(record, detail = false) {
  if (!record) return []
  const raw = await getFile(
    detail && record.detailFile ? record.detailFile : record.file,
  )
  return datedFeatures(raw, record).map(displayFeature)
}
