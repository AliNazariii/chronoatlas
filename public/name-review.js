const query = document.querySelector('#query')
const group = document.querySelector('#group')
const entries = document.querySelector('#entries')
const count = document.querySelector('#count')
const more = document.querySelector('#more')
const number = new Intl.NumberFormat('fa')
const batchSize = 40
const normalize = (text) => text.normalize('NFKD').toLowerCase()
  .replace(/\p{M}/gu, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c]/gu, '')
let names = [], matches = [], shown = 0

function element(tag, text) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

function showBatch() {
  const next = matches.slice(shown, shown + batchSize)
  for (const [name, record] of next) {
    const item = document.createElement('article')
    const original = element('bdi', name)
    original.dir = 'auto'
    const header = document.createElement('header')
    header.append(element('h2', record.fa || record.previous), original)
    item.append(header)
    if (record.status === 'sourced') {
      const link = element('a', record.source)
      link.href = record.url
      const citation = element('p', '')
      citation.append(link)
      item.append(element('p', record.note), citation)
      if (record.previous !== record.fa) item.append(element('small', 'نگارش پیشین · ' + record.previous))
    } else {
      const summary = record.status === 'no-entry'
        ? 'در منابع بررسی‌شده شاهد فارسی کافی پیدا نشد.'
        : 'برای این عارضه تطبیق قابل اتکایی تأیید نشد.'
      item.append(element('p', record.note || summary))
    }
    entries.append(item)
  }
  shown += next.length
  more.hidden = shown >= matches.length
  count.textContent = matches.length
    ? 'نمایش ' + number.format(shown) + ' از ' + number.format(matches.length) + ' نام'
    : 'نامی با این جست‌وجو پیدا نشد.'
}

function outcome(row) {
  if (row.status !== 'sourced') return row.status
  return row.fa === row.previous ? 'confirmed' : 'changed'
}

function filter() {
  const term = normalize(query.value)
  matches = names.filter(([, row, key]) =>
    (group.value === 'all' || group.value === outcome(row)) && key.includes(term))
  shown = 0
  entries.replaceChildren()
  showBatch()
}

try {
  const response = await fetch('./atlas/name-review.json')
  if (!response.ok) throw Error(response.status)
  names = Object.entries(await response.json()).map(([name, row]) =>
    [name, row, normalize([name, row.fa || '', row.previous].join(' | '))])
  // Show documented names first. The source order within each group stays stable.
  names.sort((a, b) => Number(b[1].status === 'sourced') - Number(a[1].status === 'sourced'))
  const totals = {all:names.length}
  for (const [, row] of names) {
    const key = outcome(row)
    totals[key] = (totals[key] || 0) + 1
  }
  for (const option of group.options) {
    option.textContent += ' (' + number.format(totals[option.value] || 0) + ')'
  }
  query.value = new URLSearchParams(location.search).get('q') || ''
  document.querySelector('form').addEventListener('submit', event => { event.preventDefault(); filter() })
  query.addEventListener('input', filter)
  group.addEventListener('change', filter)
  more.addEventListener('click', showBatch)
  filter()
} catch {
  count.textContent = 'نام‌نامه بارگیری نشد. صفحه را دوباره باز کنید یا فایل داده را دریافت کنید.'
}
