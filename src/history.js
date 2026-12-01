import { datedFeatures } from './model.js'

export function observation({ properties: p }) {
  const { id, name, kind, control, subject, review, reviewUrl } = p
  return { id, name, kind, control, subject, review, reviewUrl }
}
export function annualRows(matches, dates) {
  return dates.map((record) => ({
    year: record.year,
    sourceId: record.sourceId,
    observations: datedFeatures({ features: matches }, record).map(observation),
  }))
}
// Split at each source record change, retaining coexisting observations and empty spans.
export function modernSpans(matches) {
  const start = '1886-01-01',
    end = '2019-12-31'
  const next = (iso) =>
    new Date(Date.parse(iso + 'T00:00:00Z') + 86400000)
      .toISOString()
      .slice(0, 10)
  const prior = (iso) =>
    new Date(Date.parse(iso + 'T00:00:00Z') - 86400000)
      .toISOString()
      .slice(0, 10)
  const boundaries = [
    ...new Set([
      start,
      next(end),
      ...matches.flatMap(({ properties: p }) => [p.validFrom, next(p.validTo)]),
    ]),
  ].sort()
  return boundaries
    .slice(0, -1)
    .map((from, i) => ({
      from,
      to: prior(boundaries[i + 1]),
      observations: matches
        .filter(({ properties: p }) => p.validFrom <= from && p.validTo >= from)
        .map(observation),
    }))
}
