import { chromium } from '@playwright/test'
import { performance } from 'node:perf_hooks'

const url = process.argv[2] || 'http://127.0.0.1:49128/chronoatlas/'
const browser = await chromium.launch()
const runs = []
try {
  for (let i = 0; i < 5; i++) {
    const context = await browser.newContext({viewport:{width:1440,height:900}})
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(url)
    await page.waitForSelector('html[data-ready=true]')
    const ready = await page.evaluate(() => performance.now())
    const bytes = await page.evaluate(() => performance.getEntriesByType('resource').reduce((n,r)=>n+r.encodedBodySize,0))
    let start = performance.now()
    await page.getByRole('button',{name:'نقشهٔ بعدی'}).click()
    await page.waitForFunction(()=>document.querySelector('#map-status').textContent.includes('۲۰۰ م.'))
    const switchMs = performance.now()-start
    await page.getByRole('button',{name:/جست‌وجو در اطلس/}).click()
    await page.getByRole('searchbox').fill('آکرا')
    start = performance.now()
    await page.locator('[data-result="0"]').click()
    await page.waitForSelector('.history-list')
    const cityMs = performance.now()-start
    if(errors.length) throw Error(errors.join('\n'))
    runs.push({readyMs:Math.round(ready),snapshotMs:Math.round(switchMs),cityMs:Math.round(cityMs),encodedResourceBytes:bytes})
    await context.close()
  }
  const median = key => runs.map(r=>r[key]).sort((a,b)=>a-b)[2]
  console.log(JSON.stringify({url,runs,medians:Object.fromEntries(Object.keys(runs[0]).map(k=>[k,median(k)]))},null,2))
} finally { await browser.close() }
