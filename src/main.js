import '@fontsource/vazirmatn/arabic-400.css'
import '@fontsource/vazirmatn/arabic-500.css'
import '@fontsource/vazirmatn/arabic-600.css'
import '@fontsource/vazirmatn/arabic-700.css'
import '@fontsource/noto-naskh-arabic/arabic-600.css'
import {digits,mapName,category,publishers,setMapNames} from './persian.js'
import './style.css'
import * as content from './content-fa.js'
import { AtlasMap, colorFor } from './map.js'
import {
  formatYear,
  ordinal,
  civil,
  shiftYear,
  parseYear,
  nextDate,
  periodLabel,
  searchRecords,
  canCompare,
  compareFootprints,
  parseModernDate,
  formatDate,
} from './model.js'
import { getFile, getFeatures, atlasBase } from './store.js'
import { esc, icon, button, coords } from './ui.js'
import { shell } from './shell.js'
import {relations} from './relations.js'
import { dateAssertion, displayAssertion } from './chronology.js'

const { places, journeys, events, dossiers, sources } = content
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)]
const app = $('#app'),
  dialog = $('#dialog')
app.innerHTML = shell()
let index,
  atlas,
  catalog = [],
  records = [],
  byYear,
  loadId = 0,
  timer = null,
  modal = '',
  historyWorker,
  job = 0,
  searchItems = [],
  loadedDetail = false
const state = {
  year: 100,
  otherYear: 200,
  mode: 'atlas',
  panel: 'entity',
  selected: null,
  side: 'a',
  features: [],
  other: [],
  focus: null,
  place: null,
  history: null,
  journey: null,
  step: 0,
  speed: 1,
  open: true,
  split: 0.5,
  showChange: false,
}
const recordAt = (year, date) =>
  date ? { ...byYear.get(year), date } : byYear.get(year)
const rec = () => recordAt(state.year, state.date),
  otherRec = () => recordAt(state.otherYear, state.otherDate)
const moment = (year, date) => (date ? formatDate(date) : formatYear(year))
const pickFeature = () =>
  (state.side === 'b' && state.mode === 'compare'
    ? state.other
    : state.features
  ).find((f) => f.properties.id === state.selected)
const activeYear = () =>
  state.side === 'b' && state.mode === 'compare' ? state.otherYear : state.year
const entityDossier = (p) => dossiers.find((item) => item.id === p.id)
const notice = (t) => {
  $('#announce').textContent = t
}
const sourceOf = (id) => index.sources.find((s) => s.id === id) || sources[id]
const cite = (ids) =>
  [...new Set((ids || []).filter(Boolean))]
    .map((id) => {
      const s = sourceOf(id)
      return s
        ? `<a class="cite" href="${esc(s.url)}" rel="noopener" target="_blank">${icon('BookMarked', 14)}<span>${esc(s.title)}</span>${icon('ExternalLink', 12)}</a>`
        : ''
    })
    .join('')
const fact = (name, value) =>
  value ? `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>` : ''
const dataNote =
  'جاهای خالی یعنی در این مجموعه مرزی برای آنجا ثبت نشده است. ساحل‌ها و ناهمواری‌ها بر پایهٔ جغرافیای امروز ترسیم شده‌اند.'
const num = (n) => Math.round(n).toLocaleString('fa-IR')
function openPanel() {
  state.open = true
  document.body.classList.remove('panel-closed')
  document.body.classList.add('panel-open')
}
function stop() {
  if (timer) clearInterval(timer)
  timer = null
  const b = $('[data-action="play"]')
  b.innerHTML = icon('Play')
  b.setAttribute('aria-label', 'پخش نقشه‌ها')
}
function togglePlay() {
  if (timer) {
    stop()
    return
  }
  if (!nextDate(records, state.year, 1)) state.year = records[0].year
  const b = $('[data-action="play"]')
  b.innerHTML = icon('Pause')
  b.setAttribute('aria-label', 'توقف پخش')
  timer = setInterval(() => {
    const n = nextDate(records, state.year, 1)
    if (n) setYear(n.year, true)
    else stop()
  }, 1800 / state.speed)
}
function shareState() {
  const url = new URL(location.href)
  url.searchParams.set('year', state.year)
  for (const [k, v] of [
    ['date', state.date],
    ['toDate', state.mode === 'compare' && state.otherDate],
  ]) {
    if (v) url.searchParams.set(k, v)
    else url.searchParams.delete(k)
  }
  if (state.mode === 'compare') url.searchParams.set('compare', state.otherYear)
  else url.searchParams.delete('compare')
  history.replaceState(null, '', url)
}
function setYear(year, playing = false, date = null, keepJourney = false) {
  if (!Number.isInteger(year) || year === 0) return
  if (!playing) stop()
  if (!keepJourney && state.panel === 'journey') {
    state.journey = null
    state.place = null
    state.panel = 'entity'
  }
  state.year = Math.max(records[0].year, Math.min(records.at(-1).year, year))
  if (state.panel === 'event') state.panel = 'entity'
  state.date = date
  state.side = 'a'
  state.hits = null
  return loadMap()
}
function pAtYear(year = state.year, date = state.date) {
  const relevant = places
    .filter(
      (p) =>
        p.attested &&
        (p.attested[0] == null || year >= p.attested[0]) &&
        (p.attested[1] == null || year <= p.attested[1]),
    )
    .map((p) => ({ ...p, type: 'place', mapName: p.historicName || p.name }))
  const eventPoints = events
    .filter((e) => e.year === year && (!date || !e.date || date === e.date))
    .map((e) => ({
      ...e,
      type: 'event',
      coordinates: places.find((p) => p.id === e.placeId)?.coordinates,
    }))
    .filter((e) => e.coordinates)
  if (state.place && !relevant.some((p) => p.id === state.place.id))
    relevant.push({ ...state.place, type: 'place' })
  return [...relevant, ...eventPoints]
}
function updateMap() {
  atlas.set(
    state.features,
    state.mode === 'compare' ? state.other : null,
    state.selected,
    pAtYear(),
    state.mode === 'compare' ? pAtYear(state.otherYear, state.otherDate) : [],
  )
  atlas.clip(state.split)
  renderPanel()
  renderTimeline()
  renderMapControls()
}
async function loadMap() {
  const id = ++loadId
  $('#map-status').textContent = 'در حال بارگذاری نقشه…'
  const detail = atlas.map.getZoom() >= 4
  try {
    const [a, b] = await Promise.all([
      getFeatures(rec(), detail),
      state.mode === 'compare'
        ? getFeatures(otherRec(), detail)
        : Promise.resolve([]),
    ])
    if (id !== loadId) return
    state.features = a
    state.other = b
    loadedDetail = detail
    if (
      !a.some((f) => f.properties.id === state.selected) &&
      !b.some((f) => f.properties.id === state.selected)
    ) {
      state.selected =
        (
          a.find((f) => f.properties.id === 'roman-empire') ||
          (!state.selected ? a[0] : null)
        )?.properties.id || null
    }
    state.showChange = false
    atlas.showDiff(null)
    updateMap()
    shareState()
  } catch (error) {
    if (id === loadId) {
      state.features = []
      state.other = []
      atlas.set([], null, null, [])
      $('#map-status').textContent = 'نقشه در دسترس نیست'
      $('#map-notice').hidden = false
      $('#map-notice').innerHTML =
        'بارگذاری نقشه انجام نشد. <button data-action="retry">تلاش دوباره</button>'
      notice(error.message)
    }
  }
}
function selectEntity(f, side = 'a') {
  state.side = side
  state.selected = f.properties.id
  state.panel = 'entity'
  state.place = null
  state.focus = null
  state.journey = null
  state.hits = null
  openPanel()
  updateMap()
}
function onPick(xy, hits, side) {
  if (hits.length && !state.inspect) {
    selectEntity(hits[0], side)
    state.focus = xy
    state.hits = hits
    renderPanel()
  } else showPlace(null, xy)
}
async function showPlace(place, xy) {
  state.panel = 'location'
  state.place = place
  state.focus = xy
  state.hits = null
  state.history = null
  state.intervals = []
  state.journey = null
  state.inspect = false
  state.selected = null
  openPanel()
  updateMap()
  const id = ++job
  if (place && places.some((p) => p.id === place.id)) {
    try {
      const prepared = (await getFile('place-histories.json'))[place.id]
      if (id !== job || state.panel !== 'location') return
      if (prepared && prepared.point.every((v, i) => v === xy[i])) {
        state.history = prepared.rows
        state.intervals = prepared.intervals
        renderPanel()
        return
      }
    } catch {
      /* An arbitrary point query can recover a missing prepared history. */
    }
  }
  if (!historyWorker)
    historyWorker = new Worker(
      new URL('./history.worker.js', import.meta.url),
      { type: 'module' },
    )
  historyWorker.onmessage = ({ data }) => {
    if (data.id !== id || data.id !== job || state.panel !== 'location') return
    if (data.error) state.history = 'error'
    else if (data.done) {
      state.history = data.rows.filter((r) => r.sourceId !== 'cshapes')
      state.intervals = data.intervals
    } else {
      const p = $('#history-progress')
      if (p)
        p.textContent = `${digits(data.count)} نقشه از ${digits(records.length)} نقشه بررسی شد…`
      return
    }
    renderPanel()
  }
  historyWorker.postMessage({ id, base: atlasBase.href, records, point: xy })
}
function choosePoint(p) {
  if (p.type === 'capital') {
    atlas.focus(p.coordinates, Math.max(4, atlas.map.getZoom()))
    showPlace(p, p.coordinates)
    return
  }
  if (p.type === 'event') {
    state.panel = 'event'
    state.event = p
    openPanel()
    renderPanel()
    return
  }
  atlas.focus(p.coordinates, Math.max(4, atlas.map.getZoom()))
  showPlace(p, p.coordinates)
}
function renderTimeline() {
  const start = ordinal(records[0].year),
    end = ordinal(records.at(-1).year)
  const pct = (y) => (100 * (ordinal(y) - start)) / (end - start)
  const range = $('#year-range')
  range.min = start
  range.max = end
  range.value = ordinal(state.year)
  range.setAttribute('aria-valuetext', formatYear(state.year))
  $('#rail').style.setProperty('--pos', pct(state.year) + '%')
  $('#year-title').innerHTML =
    `${digits(Math.abs(state.year))} <small>${state.year < 0 ? 'پ.م.' : 'م.'}</small> ${icon('ChevronDown', 15)}`
  $('#era').textContent = periodLabel(state.year)
  if (!$('#marks').childElementCount) {
    $('#marks').innerHTML = records
      .map((r) => `<i style="left:${pct(r.year)}%"></i>`)
      .join('')
    const ticks = [
      records[0].year,
      -2000,
      -1000,
      1,
      1000,
      records.at(-1).year,
    ].filter((v, i, a) => v >= records[0].year && a.indexOf(v) === i)
    $('#ticks').innerHTML = ticks
      .map(
        (y, i) =>
          `<span style="left:${pct(y)}%" class="${i === 0 ? 'first' : i === ticks.length - 1 ? 'last' : ''}">${formatYear(y)}</span>`,
      )
      .join('')
  }
  $('[data-action="prev"]').disabled = !nextDate(records, state.year, -1)
  $('[data-action="next"]').disabled = !nextDate(records, state.year, 1)
  $('#speed').textContent = digits(state.speed) + '×'
}
function renderMapControls() {
  const r = rec()
  $('#map-status').textContent = state.inspect
    ? 'نقطه‌ای را انتخاب کنید'
    : (r ? 'نقشهٔ تاریخی' : 'بدون نقشه') + ' · ' + moment(state.year, state.date)
  $('.snapshot-tag').classList.toggle('gap', !r)
  $$('.nav-link').forEach((b) =>
    b.classList.toggle(
      'active',
      b.dataset.action === (state.journey ? 'journeys' : state.mode),
    ),
  )
  const comp = state.mode === 'compare'
  $('#swipe').hidden = !comp
  $('#compare-tags').hidden = !comp
  $('#compare-tags').innerHTML =
    `<span>الف · ${moment(state.year, state.date)}</span><span>ب · ${moment(state.otherYear, state.otherDate)}</span>`
  $('#swipe').style.setProperty('--split', state.split * 100 + '%')
  $('#map-notice').hidden = Boolean(r) && !state.inspect
  $('#map-credit').textContent =
    (r ? sourceOf(r.sourceId)?.title + ' · ' : '') + 'نچرال ارث'
  if (!r)
    $('#map-notice').innerHTML =
      `<b>برای ${formatYear(state.year)} نقشهٔ قلمرویی نداریم</b><span>نزدیک‌ترین سال‌های دارای نقشه</span><div>${[
        -1, 1,
      ]
        .map((s) => nextDate(records, state.year, s))
        .filter(Boolean)
        .map(
          (n) => `<button data-year="${n.year}">${formatYear(n.year)}</button>`,
        )
        .join('')}</div>`
  else if (state.inspect)
    $('#map-notice').innerHTML =
      'برای دیدن تاریخچه، نقطه‌ای روی نقشه انتخاب کنید. <button data-action="inspect">لغو</button>'
}
function heading(kind, title, sub = '') {
  return `<div class="eyebrow">${esc(kind)}</div><h1>${esc(title)}</h1>${sub ? `<p class="subtitle">${esc(sub)}</p>` : ''}`
}
function relatedPolities(id) {
  return relations.filter(row=>row.from===id || row.to===id).map(row=>{
    const target=catalog.find(c=>c.id===(row.from===id?row.to:row.from))
    if(!target)return ''
    const nearest=target.years.reduce((a,b)=>Math.abs(a-row.year)<=Math.abs(b-row.year)?a:b)
    return `<div class="relation"><small>${esc(row.label)} · ${formatYear(row.year)}</small><button class="text-btn" data-related="${esc(target.id)}" data-observed="${nearest}">${esc(target.name)} · نقشهٔ ${formatYear(nearest)}</button></div>`
  }).join('')
}
function entityPanel(f) {
  if (!f)
    return (
      heading(
        'انتخاب روی نقشه',
        rec() ? 'کاوش در نقشه' : 'خلأ در شواهد تاریخی',
      ) +
      `<p>${rec() ? 'روی یک قلمرو بزنید تا پرونده‌اش باز شود، یا سرگذشت نقطه‌ای از نقشه را ببینید.' : 'برای این سال، مرزی در مجموعهٔ اطلس ثبت نشده است.'}</p><button class="solid" data-action="search">${icon('Search', 15)} جست‌وجوی مکان یا قلمرو</button><button class="outline" data-action="inspect">${icon('Crosshair', 15)} تاریخچهٔ یک نقطه</button>`
    )
  const p = f.properties,
    d = entityDossier(p)
  const known = p.sourceId === 'cshapes',
    label =
      {
        documented: 'محدودهٔ مستند در منبع',
        moderate: 'دقت متوسط در منبع',
        approximate: 'محدودهٔ تقریبی',
        unrated: 'دقت نامشخص',
      }[p.confidence] || 'دقت نامشخص'
  const image =
    p.id === 'roman-empire'
      ? {
          file: 'images/rome.jpg',
          text: 'کولوسئوم رم، اثر جووانی باتیستا پیرانزی',
          url: 'https://www.metmuseum.org/art/collection/search/409630',
        }
      : null
  const names = {
    polity: 'واحد سیاسی',
    dependency: 'سرزمین وابسته',
    cultural: 'حوزهٔ فرهنگی',
    region: 'ناحیهٔ ثبت‌شده',
  }
  const currentDate =
    state.side === 'b' && state.mode === 'compare'
      ? state.otherDate
      : state.date
  const capital =
    p.capital ||
    (p.id === 'roman-empire' && activeYear() < 330 ? 'رم' : null) ||
    d?.capitals?.map((c) => (typeof c === 'string' ? c : c.name)).join(', ')
  const dPeriod = d?.period
    ? formatYear(d.period.start) +
      (d.period.end ? ' – ' + formatYear(d.period.end) : ' به بعد')
    : null
  const observations = catalog.find((c) => c.id === p.id)?.years || []
  return (
    heading(names[p.kind] || 'واحد ثبت‌شده', p.name) +
    `<div class="evidence-pill"><i style="background:${colorFor(p.sourceName)}"></i>${label}</div>` +
    (image
      ? `<figure class="engraving"><img src="./${image.file}" alt="چاپ‌نقش پیرانزی از کولوسئوم در رم"><figcaption><a target="_blank" rel="noopener" href="${image.url}">${image.text} ${icon('ExternalLink', 10)}</a></figcaption></figure>`
      : '') +
    `<h2>دربارهٔ این قلمرو</h2><p>${esc(d?.summary || `${p.name} در نقشهٔ ${formatYear(activeYear())} به‌عنوان ${names[p.kind] || 'ناحیه'} ثبت شده است. با انتخاب یک نقطه می‌توانید ببینید در تاریخ‌های دیگر در چه محدوده‌هایی قرار می‌گرفته است.`)}</p>
    <dl class="facts">${fact(p.id === 'gw-452' && p.control !== 'independent' ? 'دورهٔ استقلال' : 'دوره', dPeriod)}${fact('پایتخت', capital)}${fact('تاریخ نقشه', known ? (currentDate ? formatDate(currentDate) : '۱ ژانویهٔ ' + digits(activeYear())) : formatYear(activeYear()))}${p.subject ? fact('وابسته به', p.subject) : ''}${fact('وضعیت در منبع', category(p.control))}</dl>
    ${p.review ? `<p class="callout">${esc(p.review)} <a href="${esc(p.reviewUrl)}" target="_blank" rel="noopener">منبع</a></p>` : ''}
    ${
      state.hits?.length > 1 && state.focus
        ? `<h2>قلمروهای هم‌پوشان در این نقطه</h2>${state.hits
            .filter((h) => h.properties.id !== p.id)
            .map(
              (h) =>
                `<button class="text-btn" data-overlap="${esc(h.properties.id)}">${esc(h.properties.name)}</button>`,
            )
            .join('')}`
        : ''
    }
    <button class="outline" data-action="trace-selected">${icon('History', 16)} تاریخچهٔ این نقطه</button>
    <button class="text-btn" data-action="analytics">${icon('ChartNoAxesColumn', 15)} آمار اطلس</button><details><summary>جزئیات قلمرو</summary><dl class="facts">${fact('نام‌های دیگر', d?.aliases?.join(', '))}${fact('آغاز اعتبار این مرز', p.validFrom && formatDate(p.validFrom))}${fact('پایان اعتبار این مرز', p.validTo && formatDate(p.validTo))}${fact('رده‌بندی منبع', category(p.sourceType))}${fact('وابستگی فرهنگی', p.partOf)}${fact('پیشینیان', d?.predecessors?.map((v) => (typeof v === 'string' ? v : v.name)).join(', '))}${fact('جانشینان', d?.successors?.map((v) => (typeof v === 'string' ? v : v.name)).join(', '))}${fact('تاریخ‌های ثبت‌شده', observations.length ? digits(observations.length) + ' نقشه' : null)}${fact('حدود جغرافیایی (غرب، جنوب، شرق، شمال)', f.bbox?.map((v) => digits(v.toFixed(1)) + '°').join(', '))}</dl><p>${esc(d?.uncertainty || 'منبع فقط محدودهٔ این تاریخ را ثبت کرده است. وضعیت بازه‌های فاقد نقشه نامعلوم است.')}</p>
    ${relatedPolities(p.id)}
    ${(d?.eventIds || [])
      .map((id) => events.find((e) => e.id === id))
      .filter(Boolean)
      .map(
        (e) =>
          `<button class="text-btn" data-event="${esc(e.id)}">${formatYear(e.year)} · ${esc(e.name)}</button>`,
      )
      .join('')}</details>
    <details open><summary>منابع</summary>${cite([p.sourceId, ...(d?.sourceIds || [])])}</details><button class="text-btn" data-action="export">${icon('Download', 14)} دریافت پرونده و منابع</button>`
  )
}
function locationPanel() {
  const p = state.place
  let body =
    heading(
      'تاریخچهٔ مکان',
      p?.name || 'نقطهٔ انتخابی',
      coords(state.focus),
    ) +
    `<p>${esc(p?.summary || 'موقعیت این نقطه در تمام نقشه‌های تاریخی مجموعه بررسی می‌شود.')}</p><p class="note">مختصات به مکان امروزی اشاره می‌کند. هر ردیف نشان می‌دهد این نقطه در کدام محدودهٔ ثبت‌شده قرار گرفته است.</p>`
  if (!state.history)
    return (
      body +
      '<p id="history-progress" role="status">در حال بررسی نقشه‌های تاریخی…</p>'
    )
  if (state.history === 'error')
    return (
      body +
      '<p>بخشی از داده‌ها بارگذاری نشد.</p><button class="outline" data-action="history-retry">بررسی دوباره</button>'
    )
  const namesOf = (observations) =>
    observations
      .map(
        (o) =>
          mapName(o.name) +
          (o.control
            ? ' · ' + category(o.control) + (o.subject ? ' ' + mapName(o.subject) : '')
            : '') +
          (o.review ? ' (انتساب مورد اختلاف)' : ''),
      )
      .join(' / ')
  const groups = []
  for (const row of state.history) {
    const names = namesOf(row.observations)
    const last = groups.at(-1)
    if (
      last &&
      row.sourceId === 'cshapes' &&
      last.sourceId === row.sourceId &&
      last.end === row.year - 1 &&
      last.names === names
    ) {
      last.end = row.year
      continue
    }
    groups.push({
      start: row.year,
      end: row.year,
      names,
      sourceId: row.sourceId,
    })
  }
  return (
    body +
    `<h2>ردّ این مکان در نقشه‌ها</h2><p class="note">ردیف‌های تاریخی هر کدام به یک سال مشخص مربوط‌اند. برای فاصلهٔ میان این سال‌ها نقشه‌ای نداریم. در دورهٔ معاصر، روز آغاز و پایان هر بازه جزو همان بازه است.</p>
    <div class="history-list">${groups.map((g) => `<button data-year="${g.start}" class="${g.names ? '' : 'missing'}"><strong>${formatYear(g.start)}${g.end !== g.start ? '–' + formatYear(g.end) : ''}</strong><span>${esc(g.names || 'بدون محدودهٔ ثبت‌شده')}</span></button>`).join('')}${state.intervals.map((g) => `<button data-date="${g.from}" class="${g.observations.length ? '' : 'missing'}"><strong>${formatDate(g.from)}<br>– ${formatDate(g.to)}</strong><span>${esc(namesOf(g.observations) || 'بدون محدودهٔ ثبت‌شده')}</span></button>`).join('')}</div>
    <details><summary>منابع</summary>${cite([...new Set(state.history.map((r) => r.sourceId)), 'cshapes', ...(p?.sourceIds || [])])}</details><button class="text-btn" data-action="export">${icon('Download', 14)} دریافت تاریخچهٔ مکان</button>`
  )
}
function comparePanel() {
  const f = pickFeature(),
    id = state.selected
  const left = state.features.filter((x) => x.properties.id === id),
    right = state.other.filter((x) => x.properties.id === id)
  const valid = canCompare(rec(), otherRec(), left, right)
  const join = records
    .map(
      (r) =>
        `<option value="${r.year}" ${r.year === state.otherYear ? 'selected' : ''}>${formatYear(r.year)}</option>`,
    )
    .join('')
  return (
    heading('مقایسهٔ نقشه‌ها', 'مقایسهٔ دو تاریخ') +
    `<p>جداکننده را روی نقشه بکشید تا یک مکان را در دو تاریخ و با مقیاس یکسان ببینید.</p>
    <div class="compare-dates"><label><b>الف</b> نقشهٔ چپ<button class="outline" data-action="dates">${moment(state.year, state.date)} ${icon('CalendarDays', 14)}</button></label>
    <label><b>ب</b> نقشهٔ راست<select id="compare-year">${join}</select></label></div>
    ${otherRec()?.sourceId === 'cshapes' ? `<label class="exact-date">روز نقشهٔ راست<input id="compare-exact" type="date" min="1886-01-01" max="2019-12-31" value="${state.otherDate || state.otherYear + '-01-01'}"></label>` : ''}<h2>تغییر قلمرو</h2><label class="sr" for="compare-entity">قلمرو برای مقایسه</label><select id="compare-entity"><option value="">انتخاب قلمرو</option>${[
      ...new Map(
        [...state.features, ...state.other].map((f) => [
          f.properties.id,
          f.properties.name,
        ]),
      ),
    ]
      .sort((a, b) => a[1].localeCompare(b[1],'fa'))
      .map(
        ([i, n]) =>
          `<option value="${esc(i)}" ${id === i ? 'selected' : ''}>${esc(n)}</option>`,
      )
      .join('')}</select>
    ${f ? `<p>${esc(f.properties.name)} در ${left.length && right.length ? 'هر دو نقشه' : left.length ? 'نقشهٔ چپ' : 'نقشهٔ راست'} ثبت شده است.</p>` : ''}
    ${valid ? `<button class="outline" data-action="change">${icon('Layers', 15)} ${state.showChange ? 'پنهان کردن تغییرات' : 'نمایش تغییرات قلمرو'}</button><div id="change-stats"></div>` : '<p class="note">برای مقایسه، قلمرو باید با شناسه و منبع یکسان در هر دو تاریخ ثبت شده باشد. برای رکوردی که وجود ندارد مساحتی محاسبه نمی‌شود.</p>'}
    ${state.showChange?'<button class="text-btn" data-action="export-change">دریافت تغییرات و منابع مقایسه</button>':''}
    <details open><summary>منابع نقشه</summary>${cite([rec()?.sourceId, otherRec()?.sourceId])}</details>`
  )
}
function journeyPanel() {
  const j = state.journey,
    s = j.steps[state.step]
  return (
    heading('سفر تاریخی', j.title) +
    `<p>${esc(j.subtitle)}</p>${j.image ? `<img class="journey-image" src="./${esc(j.image)}" alt="">` : ''}
    <div class="step-dots">${j.steps.map((_, i) => `<button class="${i === state.step ? 'current' : ''}" data-step="${i}" aria-label="رفتن به ایستگاه ${digits(i + 1)}"></button>`).join('')}</div>
    <div class="eyebrow">ایستگاه ${digits(state.step + 1)} از ${digits(j.steps.length)} · ${formatYear(s.year)}</div><h2 class="story-heading">${esc(s.title)}</h2><p>${esc(s.text)}</p>
    <div class="story-actions"><button class="outline" data-action="prev-step" ${state.step === 0 ? 'disabled' : ''}>ایستگاه پیشین</button><button class="solid" data-action="${state.step === j.steps.length - 1 ? 'journeys' : 'next-step'}">${state.step === j.steps.length - 1 ? 'همهٔ سفرها' : 'ایستگاه بعدی'}</button></div>
    <h2>منابع این ایستگاه</h2>${cite(s.sourceIds)}`
  )
}
function eventPanel() {
  const e = state.event,
    p = places.find((x) => x.id === e.placeId)
  return (
    heading('رویداد تاریخی', e.name, displayAssertion(dateAssertion(e))) +
    `<p>${esc(e.summary)}</p>${p ? `<button class="outline" data-place="${p.id}">${icon('MapPin', 16)} تاریخچهٔ ${esc(p.name)}</button>` : ''}<h2>منابع</h2>${cite(e.sourceIds)}`
  )
}
function renderPanel() {
  const el = $('#panel')
  const viewKey = [
    state.panel,
    state.selected,
    state.place?.id,
    state.journey?.id,
    state.step,
    state.mode,
  ].join('|')
  if (el.dataset.view !== viewKey) {
    el.scrollTop = 0
    el.dataset.view = viewKey
  }
  el.innerHTML =
    state.panel === 'journey' && state.journey
      ? journeyPanel()
      : state.panel === 'location'
        ? locationPanel()
        : state.panel === 'event'
          ? eventPanel()
          : state.mode === 'compare'
            ? comparePanel()
            : entityPanel(pickFeature())
}
function showModal(type, title, body, wide = false) {
  stop()
  modal = type
  dialog.className = wide ? 'wide' : ''
  dialog.innerHTML = `<div class="dialog-wrap"><div class="dialog-head"><h2>${esc(title)}</h2>${button('close', 'X', 'بستن پنجره')}</div><div class="dialog-body">${body}</div></div>`
  dialog.setAttribute('aria-label', title)
  if (!dialog.open) dialog.showModal()
  dialog.querySelector('input:not([type=range])')?.focus()
}
function dateDialog() {
  const shown = records.filter(
    (r, i) => r.year <= 1886 || r.year % 10 === 0 || i === records.length - 1,
  )
  showModal(
    'dates',
    'سفر در زمان',
    `<form id="jump-form"><label for="jump">سال یا تاریخ میلادی</label><div class="form-line"><input id="jump" autocomplete="off" placeholder="۵۰۰ پ.م.، ۱۹۴۵ یا ۱۹۵۷-۰۳-۰۶" required><button class="solid">نمایش نقشه</button></div><div id="jump-error" role="alert"></div></form>
    <div class="jump-steps">${[-100, -10, 10, 100].map((d) => `<button data-shift="${d}">${d > 0 ? '+' : ''}${digits(d)} سال</button>`).join('')}</div>
    <h3>تاریخ‌های دارای نقشه</h3><p>از میان نقشه‌های تاریخی و نقشه‌های اول ژانویه انتخاب کنید. از ۱۸۸۶ تا ۲۰۱۹ می‌توانید روز دقیق را هم به‌ترتیب سال، ماه و روز وارد کنید.</p>
    <select id="snapshot-select" aria-label="انتخاب تاریخ مستند"><option value="">یک تاریخ انتخاب کنید…</option>${records.map((r) => `<option value="${r.year}">${formatYear(r.year)}</option>`).join('')}</select>
    <div class="date-grid">${shown.map((r) => `<button data-year="${r.year}" class="${state.year === r.year ? 'current' : ''}">${formatYear(r.year)}</button>`).join('')}</div>`,
  )
}
function searchDialog() {
  showModal(
    'search',
    'جست‌وجو در اطلس',
    `<div class="search-input">${icon('Search')}<input id="search-input" type="search" placeholder="نام مکان، قلمرو، رویداد یا سفر" aria-label="جست‌وجوی مکان‌ها، قلمروها، رویدادها و سفرها"></div><div id="results"></div>`,
  )
  searchResults('')
}
function searchResults(q) {
  const entries = [
    ...places.map((p) => ({
      name: p.name,
      aliases: [p.historicName, p.id, p.englishName, ...(p.aliases || [])].filter(Boolean),
      type: 'Place',
      id: p.id,
    })),
    ...journeys.map((j) => ({ name: j.title, type: 'Journey', id: j.id })),
    ...events.map((e) => ({ name: e.name, type: 'Event', id: e.id })),
    ...catalog.map((c) => ({ ...c, type: 'Territory' })),
  ]
  searchItems = q.trim()
    ? searchRecords(entries, q)
    : entries.filter((item) => item.type === 'Place').slice(0, 8)
  $('#results').innerHTML =
    `<h3>${q ? 'نتیجه‌های جست‌وجو' : 'انتخاب یک مکان'}</h3>` +
    (searchItems.length
      ? searchItems
          .map(
            (e, i) =>
              `<button class="result" data-result="${i}">${icon({ Place: 'MapPin', Journey: 'Route', Event: 'Flag', Territory: 'Map' }[e.type], 16)} <span>${esc(e.name)}</span><small>${({Place:'مکان',Territory:'قلمرو',Event:'رویداد',Journey:'سفر'})[e.type]}${e.years ? ' · ' + formatYear(e.years[0]) + (e.years.length > 1 ? ' – ' + formatYear(e.years.at(-1)) : '') : ''}</small></button>`,
          )
          .join('')
      : '<p>نتیجه‌ای برای این جست‌وجو پیدا نشد.</p>')
}
function journeysDialog() {
  showModal(
    'journeys',
    'سفرهای تاریخی',
    `<div class="journey-grid">${journeys.map((j) => `<button class="journey-card" data-journey="${esc(j.id)}">${j.image ? `<img src="./${esc(j.image)}" alt="">` : ''}<div><small>${digits(j.steps.length)} ایستگاه · ${formatYear(j.steps[0].year)} – ${formatYear(j.steps.at(-1).year)}</small><h3>${esc(j.title)}</h3><p>${esc(j.subtitle)}</p></div></button>`).join('')}</div>`,
    true,
  )
}
const repo = 'https://github.com/AliNazariii/chronoatlas'
function sourcesDialog() {
  const benchmark = records.filter((r) => r.sourceId !== 'cshapes'),
    modern = records.filter((r) => r.sourceId === 'cshapes')
  showModal(
    'sources',
    'منابع و روش کار',
    `<div class="evidence-stats"><div><strong>${digits(benchmark.length)}</strong><span>نقشهٔ تاریخی</span></div><div><strong>${digits(modern.length)}</strong><span>نقشهٔ اول ژانویه</span></div><div><strong>${digits(catalog.length)}</strong><span>شناسه در نمایهٔ نقشه‌ها</span></div></div>
    <h3>چگونه این اطلس را بخوانیم؟</h3><p>نقشه‌های پایهٔ تاریخی قلمروهای سیاسی، فرهنگی و منطقه‌ای را کنار هم ثبت کرده‌اند. مرزهای آن‌ها تقریبی‌اند. سی‌شیپس محدودهٔ کشورها و سرزمین‌های وابسته را بر اساس رده‌بندی گلدیچ و وارد ثبت می‌کند. با انتخاب سال، نقشهٔ اول ژانویه باز می‌شود. با ورود روز دقیق می‌توانید تا ۳۱ دسامبر ۲۰۱۹ پیش بروید.</p>
    <p>${dataNote} فضای میان دو نقشهٔ تاریخی نشان‌دهندهٔ خلأ در شواهد است. برای دیدن محدوده‌های هم‌پوشان، «تاریخچهٔ یک نقطه» را انتخاب کنید.</p>
    <p class="note">تعداد شناسه‌ها به رکوردهای منابع اشاره دارد. میزان پوشش در هر منطقه و دوره فرق می‌کند.</p><h3>داده‌های نقشه</h3>
    ${index.sources.map((s) => `<div class="source-row"><strong>${esc(s.title)}</strong><small>${esc(s.license==='Public domain'?'مالکیت عمومی':s.license)}</small><a target="_blank" rel="noopener" href="${esc(s.url)}">ناشر ${icon('ExternalLink', 12)}</a></div>`).join('')}
    <div class="source-row"><strong>نچرال ارث · پستی‌وبلندی زمین، نسخهٔ ۳٫۲٫۰</strong><small>مالکیت عمومی</small><a href="https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/" target="_blank" rel="noopener">ناشر ${icon('ExternalLink', 12)}</a></div>
    <a href="./name-review.html" target="_blank" rel="noopener">نام‌نامهٔ فارسی و منابع هر نام</a><p><button class="outline" data-action="analytics">مشاهدهٔ آمار اطلس</button></p><h3>یادداشت‌های پژوهش</h3>${[
      ['راهنمای فارسی و روش خواندن نقشه‌ها', 'docs/GUIDE.fa.md'],
      ['فهرست منابع و مجوزها', 'docs/DATA_SOURCES.md'],
      ['پوشش داده‌ها', 'DATA_COVERAGE.md'],
      ['بررسی شواهد تاریخی', 'docs/HISTORICAL_QA.md'],
      ['پژوهش و تصمیم‌های طراحی', 'docs/RESEARCH.md'],
    ]
      .map(
        ([n, f]) =>
          `<a class="cite" href="${repo}/blob/main/${f}" target="_blank" rel="noopener">${icon('BookOpen', 14)} ${n} ${icon('ExternalLink', 12)}</a>`,
      )
      .join('')}`,
  )
}
async function goStep(j, i) {
  if (i < 0 || i >= j.steps.length) return
  state.journey = j
  state.step = i
  state.panel = 'journey'
  state.mode = 'atlas'
  state.selected = null
  state.side = 'a'
  openPanel()
  const s = j.steps[i],
    p = places.find((x) => x.id === s.placeId)
  state.place = p
  if (p) atlas.focus(p.coordinates, s.zoom || 4)
  await setYear(s.year, false, null, true)
  $('#panel').scrollTop = 0
}
async function selectResult(item) {
  dialog.close()
  if (item.type === 'Journey')
    return goStep(
      journeys.find((j) => j.id === item.id),
      0,
    )
  if (item.type === 'Place')
    return choosePoint({
      ...places.find((p) => p.id === item.id),
      type: 'place',
    })
  if (item.type === 'Event') return selectEvent(item.id)
  const dates = item.years
  const year = dates.includes(state.year)
    ? state.year
    : dates.reduce((a, b) =>
        Math.abs(a - state.year) <= Math.abs(b - state.year) ? a : b,
      )
  state.mode = 'atlas'
  state.selected = item.id
  await setYear(year)
  const f = state.features.find((f) => f.properties.id === item.id)
  if (f) {
    selectEntity(f)
    atlas.focus(f.properties.label, 4)
  }
}
async function selectEvent(id) {
  const ev = events.find((e) => e.id === id),
    p = places.find((p) => p.id === ev.placeId)
  state.mode = 'atlas'
  state.place = p
  state.journey = null
  if (p) atlas.focus(p.coordinates, 4)
  await setYear(ev.year, false, ev.date || null)
  state.panel = 'event'
  state.event = ev
  openPanel()
  renderPanel()
}
function setPop(kind) {
  const popup = $('#map-pop')
  if (!popup.hidden && popup.dataset.kind === kind) {
    popup.hidden = true
    $('[data-action="layers"]').setAttribute('aria-expanded', 'false')
    return
  }
  popup.dataset.kind = kind
  popup.hidden = false
  $('[data-action="layers"]').setAttribute(
    'aria-expanded',
    String(kind === 'layers'),
  )
  popup.innerHTML =
    kind === 'layers'
      ? `<h3>لایه‌های نقشه</h3>${Object.entries({
          territories: 'مرز و رنگ قلمروها',
          cultural: 'حوزه‌های فرهنگی',
          places: 'مکان‌های تاریخی',
          capitals: 'پایتخت‌ها در سی‌شیپس',
          events: 'رویدادهای تاریخی',
          labels: 'نام‌ها روی نقشه',
          relief: 'پستی‌وبلندی زمین',
          grid: 'شبکهٔ طول و عرض جغرافیایی',
          confidence: 'مرزهای تقریبی با خط‌چین',
        })
          .map(
            ([id, t]) =>
              `<label><input type="checkbox" data-layer="${id}" ${atlas.layers[id] ? 'checked' : ''}>${t}</label>`,
          )
          .join(
            '',
          )}<button class="text-btn" data-action="inspect">${icon('Crosshair', 15)} تاریخچهٔ یک نقطه</button><button class="text-btn map-world" data-action="world">${icon('Globe2', 15)} نمایش کل جهان</button>`
      : '<h3>راهنمای علائم</h3><p><i class="swatch"></i> قلمرو یا ناحیهٔ ثبت‌شده</p><p><i class="swatch dashed"></i> مرز تقریبی</p><p><i class="swatch dotted"></i> حوزهٔ فرهنگی</p><p><i class="swatch blank"></i> فاقد مرز مستند</p><p><i class="dot-key"></i> مکان تاریخی</p><p><i class="event-key"></i> رویداد تاریخی</p><small>نمایش مرز تقریبی را در بخش لایه‌ها فعال کنید. هر رنگ نشان‌دهندهٔ یک رکورد است و محدوده‌ها ممکن است هم‌پوشانی داشته باشند.</small>'
}
function historyExport(row) {
  return {...row, observations:row.observations.map(o=>({...o,nameFa:mapName(o.name),controlFa:category(o.control),subjectFa:mapName(o.subject)}))}
}
function download() {
  const f = pickFeature(),
    d = f ? entityDossier(f.properties) : null
  const data =
    state.panel === 'location'
      ? {
          type: 'Location history',
          coordinates: state.focus,
          place: state.place?.name,
          locale: 'fa',
          benchmarks: state.history.map(historyExport),
          intervals: state.intervals.map(historyExport),
          citations: [
            ...index.sources,
            ...(state.place?.sourceIds || []).map(sourceOf),
          ],
        }
      : {
          type: 'FeatureCollection',
          year: activeYear(),
          date: (state.side === 'b' ? state.otherDate : state.date) || null,
          features: [f],
          dossier: d,
          citations: [f?.properties.sourceId, ...(d?.sourceIds || [])]
            .filter(Boolean)
            .map(sourceOf),
        }
  saveJson(data,'chronoatlas-'+(state.panel==='location'?'location-history':state.selected)+'-'+state.year+'.json')
}
function exportChange(){
  const left=state.features.filter(f=>f.properties.id===state.selected), right=state.other.filter(f=>f.properties.id===state.selected)
  if(!state.showChange || !canCompare(rec(),otherRec(),left,right))return
  const difference=compareFootprints(left,right)
  const modern=rec().sourceId==='cshapes'
  const features=['gained','lost'].filter(k=>difference[k].length).map(k=>({
    type:'Feature',properties:{change:k,...(modern?{estimatedKm2:difference[k+'Km2']}:{})},
    geometry:{type:'MultiPolygon',coordinates:difference[k]}
  }))
  saveJson({type:'FeatureCollection',entityId:state.selected,leftDate:state.date||state.year,rightDate:state.otherDate||state.otherYear,
    detail:loadedDetail,features,citations:[sourceOf(rec().sourceId)]},'chronoatlas-comparison.json')
}
function saveJson(data,filename){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a')
  a.href=url
  a.download=filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
function changeFootprint() {
  const a = state.features.filter((f) => f.properties.id === state.selected),
    b = state.other.filter((f) => f.properties.id === state.selected)
  if (!canCompare(rec(), otherRec(), a, b)) return
  state.showChange = !state.showChange
  renderPanel()
  if (!state.showChange) {
    atlas.showDiff(null)
    return
  }
  try {
    const result = compareFootprints(a, b)
    atlas.showDiff(result)
    const showArea = rec().sourceId === 'cshapes'
    $('#change-stats').innerHTML =
      `<p><b class="gain">سبز با خط پیوسته · افزوده</b>${showArea ? ' ≈ ' + num(result.gainedKm2) + ' کیلومتر مربع' : ''}<br><b class="loss">قرمز با خط‌چین · کاسته</b>${showArea ? ' ≈ ' + num(result.lostKm2) + ' کیلومتر مربع' : ''}</p><small>${showArea ? 'مساحت تقریبی از مرزهای ساده‌شدهٔ نمایش‌داده‌شده، با تبدیل هم‌مساحت کروی به دست آمده است.' : 'می‌توان نقشه‌های این دوره را چشمی مقایسه کرد. دقت تاریخی این مرزها برای اعلام تغییر مساحت کافی نیست.'}</small>`
  } catch {
    state.showChange = false
    atlas.showDiff(null)
    $('#change-stats').textContent =
      'مقایسهٔ محدوده‌ها در این وضوح ممکن نشد.'
  }
}
function setDivider(ratio) {
  state.split = Math.max(0.05, Math.min(0.95, ratio))
  atlas.clip(state.split)
  $('#swipe').style.setProperty('--split', state.split * 100 + '%')
  $('#swipe-grip').setAttribute('aria-valuenow', Math.round(state.split * 100))
}
function run(action) {
  if (action === 'retry') return loadMap()
  if (action === 'close') return dialog.close()
  if (action === 'atlas' || action === 'compare') {
    stop()
    state.mode = action
    state.panel = 'entity'
    state.journey = null
    state.side = 'a'
    state.place = null
    state.hits = null
    openPanel()
    return loadMap()
  }
  if (action === 'world')
    return atlas.map.fitBounds(
      [
        [-65, -180],
        [80, 180],
      ],
      { animate: false },
    )
  if (action === 'home') return atlas.home()
  if (action === 'zoom-in') return atlas.map.zoomIn()
  if (action === 'zoom-out') return atlas.map.zoomOut()
  if (action === 'layers' || action === 'legend') return setPop(action)
  if (action === 'panel') {
    state.open = !(window.matchMedia('(max-width:760px)').matches
      ? document.body.classList.contains('panel-open')
      : !document.body.classList.contains('panel-closed'))
    document.body.classList.toggle('panel-open', state.open)
    document.body.classList.toggle('panel-closed', !state.open)
    return
  }
  if (action === 'inspect') {
    state.inspect = !state.inspect
    $('#map-pop').hidden = true
    if (state.inspect && innerWidth <= 760) {
      document.body.classList.remove('panel-open')
    }
    renderMapControls()
    return
  }
  if (action === 'trace-selected' || action === 'history-retry') {
    const xy = state.focus || pickFeature()?.properties.label
    if (xy) showPlace(state.panel === 'location' ? state.place : null, xy)
    return
  }
  if (action === 'search') return searchDialog()
  if (action === 'dates') return dateDialog()
  if (action === 'sources') return sourcesDialog()
  if (action === 'journeys') return journeysDialog()
  if (action === 'export') return download()
  if (action === 'export-change') return exportChange()
  if (action === 'change') return changeFootprint()
  if (action === 'analytics') return analyticsDialog()
  if (action === 'next-step' || action === 'prev-step')
    return goStep(state.journey, state.step + (action === 'next-step' ? 1 : -1))
  if (action === 'prev' || action === 'next') {
    const n = nextDate(records, state.year, action === 'next' ? 1 : -1)
    if (n) return setYear(n.year)
  }
  if (action === 'play') return togglePlay()
  if (action === 'speed') {
    const playing = !!timer
    stop()
    state.speed = { 1: 2, 2: 0.5, 0.5: 1 }[state.speed]
    renderTimeline()
    if (playing) togglePlay()
  }
}
function bind() {
  document.addEventListener('click', (e) => {
    if (e.target === dialog) {
      dialog.close()
      return
    }
    const b = e.target.closest('button,a')
    if (!b || b.disabled) return
    if (b.dataset.action) {
      run(b.dataset.action)
      return
    }
    if (b.dataset.date) {
      setYear(Number(b.dataset.date.slice(0, 4)), false, b.dataset.date)
      return
    }
    if (b.dataset.year || b.dataset.shift) {
      if (dialog.open) dialog.close()
      setYear(
        b.dataset.year
          ? Number(b.dataset.year)
          : shiftYear(state.year, Number(b.dataset.shift)),
      )
      return
    }
    if(b.dataset.related){const record=catalog.find(c=>c.id===b.dataset.related);if(record)selectResult({...record,type:'Territory',years:[Number(b.dataset.observed)]});return}
    if (b.dataset.result) {
      selectResult(searchItems[Number(b.dataset.result)])
      return
    }
    if (b.dataset.journey) {
      dialog.close()
      goStep(
        journeys.find((j) => j.id === b.dataset.journey),
        0,
      )
      return
    }
    if (b.dataset.step) {
      goStep(state.journey, Number(b.dataset.step))
      return
    }
    if (b.dataset.overlap) {
      const f = state.hits.find((f) => f.properties.id === b.dataset.overlap)
      if (f) {
        state.selected = f.properties.id
        updateMap()
      }
      return
    }
    if (b.dataset.place) {
      choosePoint({
        ...places.find((p) => p.id === b.dataset.place),
        type: 'place',
      })
      return
    }
    if (b.dataset.event) selectEvent(b.dataset.event)
  })
  document.addEventListener('input', (e) => {
    if (e.target.id === 'search-input') searchResults(e.target.value)
    if (e.target.id === 'year-range') {
      const y = civil(Number(e.target.value))
      setYear(y)
    }
  })
  document.addEventListener('change', (e) => {
    if (e.target.id === 'snapshot-select' && e.target.value) {
      dialog.close()
      setYear(Number(e.target.value))
    }
    if (e.target.id === 'compare-year') {
      state.otherYear = Number(e.target.value)
      state.otherDate = null
      loadMap()
    }
    if (e.target.id === 'compare-exact') {
      const date = parseModernDate(e.target.value)
      if (date) {
        state.otherYear = Number(date.slice(0, 4))
        state.otherDate = date
        loadMap()
      }
    }
    if (e.target.id === 'compare-entity') {
      state.selected = e.target.value
      state.side = state.features.some(
        (f) => f.properties.id === state.selected,
      )
        ? 'a'
        : 'b'
      state.showChange = false
      atlas.showDiff(null)
      updateMap()
    }
    if (e.target.dataset.layer) {
      atlas.layers[e.target.dataset.layer] = e.target.checked
      atlas.repaint()
    }
  })
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'jump-form') return
    e.preventDefault()
    const input = $('#jump').value.trim(),
      date = parseModernDate(input),
      n = date ? Number(date.slice(0, 4)) : parseYear(input)
    if (n === null || n < records[0].year || n > records.at(-1).year) {
      $('#jump-error').textContent =
        `سالی بین ${formatYear(records[0].year)} و ${formatYear(records.at(-1).year)} وارد کنید. در این گاه‌شماری سال صفر وجود ندارد.`
      return
    }
    dialog.close()
    setYear(n, false, date)
  })
  dialog.addEventListener('close', () => {
    modal = ''
  })
  document.addEventListener('keydown', (e) => {
    if (
      e.target.id === 'swipe-grip' &&
      ['ArrowLeft', 'ArrowRight'].includes(e.key)
    ) {
      e.preventDefault()
      setDivider(state.split + (e.key === 'ArrowRight' ? 0.025 : -0.025))
      return
    }
    if (
      dialog.open ||
      ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return
    if (
      e.target.id === 'map' &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    ) {
      e.preventDefault()
      const delta = {
        ArrowLeft: [-75, 0],
        ArrowRight: [75, 0],
        ArrowUp: [0, -75],
        ArrowDown: [0, 75],
      }
      atlas.map.panBy(delta[e.key], { animate: false })
      return
    }
    if (e.key === '/') {
      e.preventDefault()
      searchDialog()
    }
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      const dir = e.key === 'ArrowRight' ? 1 : -1
      if (e.shiftKey) setYear(shiftYear(state.year, dir * 10))
      else run(dir === 1 ? 'next' : 'prev')
    }
    if (
      e.code === 'Space' &&
      !['BUTTON', 'A', 'SUMMARY'].includes(e.target.tagName)
    ) {
      e.preventDefault()
      togglePlay()
    }
    if (e.key === 'Escape') {
      $('#map-pop').hidden = true
      state.inspect = false
      renderMapControls()
    }
  })
  const grip = $('#swipe-grip')
  grip.onpointerdown = (e) => {
    grip.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  grip.onpointermove = (e) => {
    if (!grip.hasPointerCapture(e.pointerId)) return
    const r = $('.canvas').getBoundingClientRect()
    setDivider((e.clientX - r.left) / r.width)
  }
  grip.onpointerup = (e) => {
    if (grip.hasPointerCapture(e.pointerId))
      grip.releasePointerCapture(e.pointerId)
  }
}
async function analyticsDialog() {
  const p = pickFeature()?.properties
  const samples = records.filter(
    (r, i) =>
      i === 0 ||
      i === records.length - 1 ||
      [-500, 100, 800, 1500, 1886, 1950, 2000].includes(r.year),
  )
  const bar = (n, max) => `<i style="width:${(n / max) * 100}%"></i>`
  showModal(
    'analytics',
    'آمار اطلس',
    `<h3>شمار واحدهای ثبت‌شده در نقشه‌ها</h3><div class="bars">${samples.map((r) => `<div><span>${formatYear(r.year)}</span><div>${bar(r.count, Math.max(...samples.map((s) => s.count)))}</div><b>${digits(r.count)}</b></div>`).join('')}</div>
    <p class="note">این شمارش به پوشش و رده‌بندی منابع بستگی دارد. از آن نمی‌توان تعداد واقعی دولت‌ها در هر دوره را نتیجه گرفت.</p><div id="entity-series"></div>`,
  )
  if (!p) return
  const d = entityDossier(p)
  if (p.sourceId !== 'cshapes') {
    const years = catalog.find((c) => c.id === p.id)?.years || []
    $('#entity-series').innerHTML =
      `<h3>${esc(p.name)}</h3><p>${digits(years.length)} نقشهٔ ثبت‌شده${d?.period?.start && d.period.end ? ' · ' + digits(ordinal(d.period.end) - ordinal(d.period.start)) + ' سال بر اساس دوره‌بندی این پرونده' : ''}.</p><div class="date-grid">${years.map((y) => `<button data-year="${y}">${formatYear(y)}</button>`).join('')}</div>`
    return
  }
  const raw = await getFile(
    rec()?.sourceId === 'cshapes' ? rec().detailFile : otherRec().detailFile,
  )
  if (!dialog.open || modal !== 'analytics') return
  const data = raw.features
    .filter((f) => f.properties.id === p.id)
    .map((f) => f.properties)
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom))
  $('#entity-series').innerHTML =
    `<h3>${esc(p.name)} · مشاهدات قلمرویی</h3><p class="note">مساحت‌ها تقریبی‌اند. تفاوت نام پایتخت گاهی فقط به شیوهٔ نگارش آن برمی‌گردد.</p><table><thead><tr><th>آغاز اعتبار</th><th>پایتخت</th><th>مساحت (کیلومتر مربع)</th></tr></thead><tbody>${data.map((x) => `<tr><td>${esc(formatDate(x.validFrom))}</td><td>${esc(mapName(x.capital) || 'نامشخص')}</td><td>${num(x.areaKm2)}</td></tr>`).join('')}</tbody></table>`
}
async function init() {
  const params = new URLSearchParams(location.search)
  const [metadata,names]=await Promise.all([getFile('index.json'),getFile('labels-fa.json')]);setMapNames(names);index={...metadata,sources:metadata.sources.map(s=>({...s,originalTitle:s.title,title:publishers[s.id]}))}
  records = index.snapshots
  byYear = new Map(records.map((r) => [r.year, r]))
  const queryYear = parseYear(params.get('year')),
    compare = parseYear(params.get('compare'))
  if (
    queryYear &&
    queryYear >= records[0].year &&
    queryYear <= records.at(-1).year
  )
    state.year = queryYear
  if (compare && byYear.has(compare)) {
    state.otherYear = compare
    state.mode = 'compare'
  }
  const date = parseModernDate(params.get('date')),
    toDate = parseModernDate(params.get('toDate'))
  if (date) {
    state.year = Number(date.slice(0, 4))
    state.date = date
  }
  if (toDate && state.mode === 'compare') {
    state.otherYear = Number(toDate.slice(0, 4))
    state.otherDate = toDate
  }
  atlas = new AtlasMap($('#map'), {
    pick: onPick,
    point: choosePoint,
    moved: (c, z) => {
      $('#map-position').textContent = coords([c.lng, c.lat])
      if (state.features.length && z >= 4 !== loadedDetail) loadMap()
    },
  })
  $('#map-position').textContent = coords([
    atlas.map.getCenter().lng,
    atlas.map.getCenter().lat,
  ])
  const base = atlas.base(index)
  bind()
  await loadMap()
  await Promise.all([
    base,
    getFile('entities.json').then((data) => {
      catalog = data.map(c=>({...c,name:mapName(c.name),aliases:[c.name,...c.aliases,...c.aliases.map(mapName)]}))
      renderPanel()
    }),
  ])
  document.documentElement.dataset.ready = 'true'
}
init().catch((error) => {
  console.error(error)
  app.innerHTML =
    '<div class="fatal"><h1>اطلس باز نشد</h1><p>اتصال اینترنت را بررسی کنید و دوباره صفحه را باز کنید.</p><button class="outline" onclick="location.reload()">بارگذاری دوباره</button></div>'
})
