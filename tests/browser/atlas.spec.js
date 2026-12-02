import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const shots = process.env.UPDATE_SCREENSHOTS==='1'?'docs/screenshots':'test-results/screenshots'
test.beforeAll(async()=>{await mkdir(shots,{recursive:true})})
test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true',{timeout:30000})
})
test('opens the Roman world, renders terrain and map labels, and exports its citation', async ({
  page,
}) => {
  await expect(
    page.getByRole('heading', { name: 'امپراتوری روم', exact: true }),
  ).toBeVisible()
  await expect(page.locator('.selected-name span').first()).toBeVisible()
  await expect(page.locator('.terrain-image')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await mkdir(shots, { recursive: true })
  await page.screenshot({ path: shots + '/atlas-desktop.png' })
  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'دریافت پرونده و منابع' }).click()
  expect((await dl).suggestedFilename()).toContain('roman-empire')
})
test('enters BCE and CE years, exposes gaps, and navigates to a documented neighbor', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'انتخاب تاریخ' }).click()
  await page.getByLabel('سال یا تاریخ میلادی').fill('۵۰۰ پ.م.')
  await page.getByRole('button', { name: 'نمایش نقشه' }).click()
  await expect(page.locator('#year-title')).toContainText('۵۰۰ پ.م.')
  await page.getByRole('button', { name: 'انتخاب تاریخ' }).click()
  await page.getByLabel('سال یا تاریخ میلادی').fill('117')
  await page.getByRole('button', { name: 'نمایش نقشه' }).click()
  await expect(page.locator('#map-notice')).toContainText(
    'برای ۱۱۷ م. نقشهٔ قلمرویی نداریم',
  )
  await expect(page.locator('.selected-name')).toHaveCount(0)
  await page.locator('#map-notice [data-year="200"]').click()
  await expect(page.locator('#map-status')).toContainText('۲۰۰ م.')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#map-status')).toContainText('۱۰۰ م.')
})
test('compares maps, drags the divider, and displays available footprint differences', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'مقایسه', exact: true }).click()
  await expect(page.locator('#compare-year')).toBeVisible()
  await page.locator('#compare-entity').selectOption('roman-empire')
  await page.getByRole('button', { name: 'نمایش تغییرات قلمرو' }).click()
  await expect(page.locator('#change-stats')).toContainText('افزوده')
  const grip = page.locator('#swipe-grip'),
    b = await grip.boundingBox()
  await page.mouse.move(b.x + 10, b.y + 12)
  await page.mouse.down()
  await page.mouse.move(b.x + 110, b.y + 12)
  await page.mouse.up()
  expect(Number(await grip.getAttribute('aria-valuenow'))).toBeGreaterThan(50)
  await page.screenshot({ path: shots + '/comparison.png' })
})
test('searches a modern place and traces the prepared location history', async ({
  page,
}) => {
  await page.getByRole('button', { name: /جست‌وجو در اطلس/ }).click()
  await page.getByRole('searchbox').fill('طهران')
  await page.locator('[data-result="0"]').click()
  await expect(page.locator('#panel h1')).toHaveText('تهران')
  await expect(page.locator('.history-list')).toBeVisible({ timeout: 30000 })
  await expect(page.locator('.history-list')).toContainText(/اشکانی|پارت/)
  await expect(page.locator('.history-list')).toContainText('۲۰۱۹')
})
test('follows a journey into a dated event with a missing territory layer', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'سفرها', exact: true }).click()
  await expect(page.locator('.journey-card')).toHaveCount(7)
  await page.screenshot({ path: shots + '/journeys.png' })
  await page.locator('[data-journey="roman-world"]').click()
  await page.getByRole('button', { name: 'ایستگاه بعدی' }).click()
  await expect(page.locator('#panel')).toContainText('اشغالی کوتاه در کنار دجله')
  await expect(page.locator('#map-notice')).toContainText('۱۱۶ م.')
})
test('renders mobile controls without overflow and opens a readable field guide', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true',{timeout:30000})
  expect((await page.locator('.search-launch').boundingBox()).x).toBeLessThan(
    370,
  )
  await expect(page.locator('#inspector')).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  await page.screenshot({ path: shots + '/atlas-mobile.png' })
  await page.getByRole('button', { name: 'راهنمای نقشه', exact: true }).click()
  await expect(page.locator('#panel h1')).toHaveText('امپراتوری روم')
  await page.getByRole('button', { name: 'بستن راهنمای نقشه' }).click()
  await expect(page.locator('#inspector')).toBeHidden()
})
test('shows exact independence dates in the Accra history and a deep link restores them', async ({
  page,
}) => {
  await page.getByRole('button', { name: /جست‌وجو در اطلس/ }).click()
  await page.getByRole('searchbox').fill('آکرا')
  await page.locator('[data-result="0"]').click()
  await expect(page.locator('.history-list')).toContainText(
    'مستعمره',
  )
  await page.locator('[data-date="1957-03-06"]').click()
  await expect(page.locator('#map-status')).toContainText('۶ مارس ۱۹۵۷')
  await page.reload()
  await expect(page.locator('#map-status')).toContainText('۶ مارس ۱۹۵۷')
})
test('arbitrary coast coordinate checks every source file without a city match', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'لایه‌ها' }).click()
  await page
    .getByRole('button', { name: 'تاریخچهٔ یک نقطه', exact: true })
    .click()
  await page.locator('#map').click({ position: { x: 200, y: 300 } })
  await expect(page.locator('#panel h1')).toHaveText('نقطهٔ انتخابی')
  await expect(page.locator('.history-list button').first()).toBeVisible({
    timeout: 30000,
  })
  await expect(page.locator('.history-list')).toContainText('۲۰۱۹')
})
test('atlas layer toggles, keyboard search, playback speed, pause and source overlay', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'لایه‌ها' }).click()
  await page.getByLabel('مرز و رنگ قلمروها').uncheck()
  await expect(page.locator('.territory-name')).toHaveCount(0)
  await page.getByLabel('مرز و رنگ قلمروها').check()
  await page.getByRole('button', { name: 'لایه‌ها' }).click()
  await page.locator('#speed').click()
  await page.getByRole('button', { name: 'پخش نقشه‌ها' }).click()
  await expect(page.locator('#map-status')).toContainText('۲۰۰ م.')
  await page.getByRole('button', { name: 'توقف پخش' }).click()
  await page.keyboard.press('/')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'منابع', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('CC BY-NC-SA 4.0')
})
test('Persian first visit uses RTL reading order and Gregorian numbers across dialogs',async({page})=>{
  await expect(page.locator('html')).toHaveAttribute('lang','fa')
  await expect(page.locator('html')).toHaveAttribute('dir','rtl')
  const map=await page.locator('#map').boundingBox(),panel=await page.locator('#inspector').boundingBox()
  expect(map.x).toBeGreaterThan(panel.x)
  await expect(page.locator('#map-status')).toContainText('۱۰۰ م.')
  await expect(page.locator('#map .water-name span').first()).not.toContainText(/[A-Za-z]/)
  await page.getByRole('button',{name:'انتخاب تاریخ'}).click()
  await page.getByLabel('سال یا تاریخ میلادی').fill('۱۹۵۷-۰۳-۰۶')
  await page.getByRole('button',{name:'نمایش نقشه'}).click()
  await expect(page.locator('#map-status')).toContainText('۶ مارس ۱۹۵۷')
  await page.getByRole('button',{name:'منابع',exact:true}).click()
  await expect(page.getByRole('dialog')).toContainText('راهنمای فارسی')
})
test('a Roman successor opens on its own observed year',async({page})=>{
  await page.getByText('جزئیات قلمرو',{exact:true}).click()
  const link=page.locator('[data-related="eastern-roman-empire"]').first()
  const year=await link.getAttribute('data-observed')
  await link.click()
  await expect(page).toHaveURL(new RegExp('year='+year))
  await expect(page.locator('#panel h1')).toContainText(/شرقی|بیزانس/)
})

test('finds a documented spelling in the atlas and opens the name review from Sources', async ({page}) => {
  await page.getByRole('button', {name: /جست‌وجو در اطلس/}).click()
  await page.getByRole('searchbox').fill('تمدن جیحون')
  await page.getByRole('button', {name: /تمدن جیحون/}).click()
  await expect(page.locator('#panel h1')).toHaveText('تمدن جیحون')
  await expect(page.locator('#map-status')).toContainText('۲۰۰۰ پ.م.')
  await page.getByRole('button', {name: 'منابع', exact: true}).click()
  const link = page.getByRole('link', {name: 'نام‌نامهٔ فارسی و منابع هر نام'})
  const opened = page.waitForEvent('popup')
  await link.click()
  const report = await opened
  const search = report.getByRole('searchbox')
  await expect(report.getByRole('status')).toContainText('۱٬۸۲۳')
  await search.fill('Oxus')
  await expect(report.locator('article h2')).toHaveText('تمدن جیحون')
  await expect(report.locator('article a')).toHaveAttribute('href', /journal\.richt\.ir/)
  await report.getByLabel('نتیجهٔ بررسی').selectOption('unconfirmed')
  await search.fill('Jukun')
  await expect(report.locator('article')).toContainText('استرالیا')
  await expect(report.locator('article a')).toHaveCount(0)
})

test('the mobile name review searches alternate keyboards and loads additional entries', async ({page}) => {
  await page.setViewportSize({width:390, height:844})
  await page.goto('./name-review.html')
  await expect(page.locator('article')).toHaveCount(40)
  await page.getByRole('button', {name:'نمایش نام‌های بیشتر'}).click()
  await expect(page.locator('article')).toHaveCount(80)
  await page.getByRole('searchbox').fill('كيچوا')
  await expect(page.getByRole('heading', {name:'کیچوا', exact:true})).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.screenshot({path:shots + '/name-review-mobile.png'})
})
