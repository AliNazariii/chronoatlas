import { formatDate, formatYear } from './model.js'

// Null bounds represent an unspecified limit. Preserve a source's precision
// without synthesizing a numerical error margin from words such as "circa".
export function dateAssertion({
  year = null,
  date = null,
  earliest = null,
  latest = null,
  approximate = false,
  sourceIds = [],
}) {
  for (const n of [year, earliest, latest]) {
    if (n !== null && (!Number.isInteger(n) || !n))
      throw new Error('Invalid civil year')
  }
  if (earliest !== null && latest !== null && earliest > latest)
    throw new Error('Reversed date bounds')
  if (
    year !== null &&
    ((earliest !== null && year < earliest) ||
      (latest !== null && year > latest))
  )
    throw new Error('Date outside its bounds')
  return {
    year,
    date,
    earliest,
    latest,
    approximate,
    precision: date ? 'day' : year !== null ? 'year' : 'range',
    sourceIds,
  }
}
export function displayAssertion(value) {
  if (value.date) return formatDate(value.date)
  if (value.year !== null)
    return (value.approximate ?  'حدود ' : '') + formatYear(value.year)
  if (value.earliest !== null && value.latest !== null)
    return formatYear(value.earliest) + ' – ' + formatYear(value.latest)
  if (value.earliest !== null) return  'از ' + formatYear(value.earliest)
  if (value.latest !== null) return  'تا ' + formatYear(value.latest)
  return 'تاریخ نامشخص'
}
