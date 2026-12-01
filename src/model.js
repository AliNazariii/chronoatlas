import {digits,latinDigits} from './persian.js'
import RBush from 'rbush'
import polygonClipping from 'polygon-clipping'

export const formatYear = (year) =>
  year == null ? 'باز' : `${digits(Math.abs(year))} ${year < 0 ? 'پ.م.' : 'م.'}`
export const ordinal = (year) => (year < 0 ? year + 1 : year)
export const civil = (n) => (n <= 0 ? n - 1 : n)
export const shiftYear = (year, distance) => civil(ordinal(year) + distance)
export function parseYear(text) {
  const match = latinDigits(text).replace(/پیش[‌ ]*از[‌ ]*میلاد|قبل[‌ ]*از[‌ ]*میلاد|[پق]\s*\.?\s*م\.?/g,' BCE').replace(/پس[‌ ]*از[‌ ]*میلاد|بعد[‌ ]*از[‌ ]*میلاد|میلادی|م\.?$/g,' CE')
    .trim()
    .match(/^(-?\d{1,5})\s*(BCE|BC|CE|AD)?$/i)
  if (
    !match ||
    Number(match[1]) === 0 ||
    (match[1].startsWith('-') && match[2])
  )
    return null
  return Number(match[1]) * (/^BC/i.test(match[2] || '') ? -1 : 1)
}
export const nextDate = (dates, year, direction) =>
  direction > 0
    ? dates.find((date) => date.year > year)
    : dates.findLast((date) => date.year < year)
export function periodLabel(year) {
  if (year < -800) return 'تمدن‌های نخستین'
  if (year < 500) return 'دوران باستان'
  if (year < 1500) return 'جهان در قرون میانه'
  if (year < 1800) return 'آغاز دوران نو'
  if (year < 1900) return 'سدهٔ نوزدهم'
  if (year < 2000) return 'سدهٔ بیستم'
  return 'سدهٔ بیست‌ویکم'
}
export function datedFeatures(raw, record) {
  if (record.sourceId !== 'cshapes') return raw.features
  const stamp = record.date || `${record.year}-01-01`
  return raw.features.filter(
    ({ properties: p }) => p.validFrom <= stamp && stamp <= p.validTo,
  )
}
export const normalize = (value) =>
  String(value)
    .replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064b-\u065f]/g,'').replace(/[\u200c\u200d]/g,' ').replace(/\s+/g,' ').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export function searchRecords(entries, query, limit = 50) {
  const term = normalize(query)
  return entries
    .filter((item) =>
      normalize([item.name, ...(item.aliases || [])].join(' ')).includes(term),
    )
    .sort(
      (a, b) =>
        Number(normalize(b.name).startsWith(term)) -
          Number(normalize(a.name).startsWith(term)) ||
        a.name.localeCompare(b.name,'fa'),
    )
    .slice(0, limit)
}

function ringContains([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j],
      [bx, by] = ring[i]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside
    const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax)
    if (
      Math.abs(cross) < 1e-10 &&
      x >= Math.min(ax, bx) &&
      x <= Math.max(ax, bx) &&
      y >= Math.min(ay, by) &&
      y <= Math.max(ay, by)
    )
      return 0
  }
  return inside ? 1 : -1
}
export function contains(geometry, xy) {
  const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.some(
    ([outer, ...holes]) =>
      ringContains(xy, outer) >= 0 &&
      !holes.some((h) => ringContains(xy, h) > 0),
  )
}
export function spatialIndex(features) {
  return new RBush().load(
    features.map((feature) => {
      const [minX, minY, maxX, maxY] = feature.bbox
      return { minX, minY, maxX, maxY, feature }
    }),
  )
}
export function atPoint(index, [x, y]) {
  return index
    .search({ minX: x, minY: y, maxX: x, maxY: y })
    .map((row) => row.feature)
    .filter((f) => contains(f.geometry, [x, y]))
}
const polygons = (f) =>
  f.geometry.type === 'Polygon'
    ? [f.geometry.coordinates]
    : f.geometry.coordinates
export function equalAreaKm2(multiPolygon) {
  const radiusKm = 6371.0088,
    rad = Math.PI / 180
  function ringArea(ring) {
    let area = 0
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0] = ring[i - 1],
        [x1, y1] = ring[i]
      area += (x0 - x1) * rad * (Math.sin(y0 * rad) + Math.sin(y1 * rad))
    }
    return Math.abs((area * radiusKm * radiusKm) / 2)
  }
  return multiPolygon.reduce(
    (sum, [outer, ...holes]) =>
      sum + ringArea(outer) - holes.reduce((n, h) => n + ringArea(h), 0),
    0,
  )
}
export function compareFootprints(left, right) {
  if (!left?.length || !right?.length) return null
  const a = polygonClipping.union(...left.map(polygons)),
    b = polygonClipping.union(...right.map(polygons))
  const gained = polygonClipping.difference(b, a),
    lost = polygonClipping.difference(a, b)
  return {
    gained,
    lost,
    gainedKm2: equalAreaKm2(gained),
    lostKm2: equalAreaKm2(lost),
  }
}
export function canCompare(leftYear, rightYear, left, right) {
  return Boolean(
    leftYear &&
      rightYear &&
      leftYear.sourceId === rightYear.sourceId &&
      left.length &&
      right.length &&
      left[0].properties.id === right[0].properties.id,
  )
}

export function parseModernDate(value) {
  value=latinDigits(value).replaceAll('/','-')
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < '1886-01-01' ||
    value > '2019-12-31'
  )
    return null
  const d = new Date(value + 'T00:00:00Z')
  return Number.isNaN(d.valueOf()) || d.toISOString().slice(0, 10) !== value
    ? null
    : value
}
export function formatDate(iso) {
  return new Intl.DateTimeFormat('fa-IR-u-ca-gregory', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso + 'T00:00:00Z'))
}
