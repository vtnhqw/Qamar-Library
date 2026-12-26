import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFileSync, existsSync } from 'node:fs'

const books = JSON.parse(readFileSync(new URL('./books.json', import.meta.url), 'utf8'))
assert.equal(new Set(books.map((b) => b.id)).size, books.length, 'Duplicate book ids')
assert.ok(
  books.length && books.every((b) => b.id && b.category && b.title && b.author),
  'Incomplete book records',
)
for (const b of books) {
  for (const image of [b.cover, b.backCover, b.spine]) {
    if (image?.startsWith('/covers/')) assert.ok(existsSync('public' + image), 'Missing ' + image)
  }
}
const sample = books.at(-1)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const p = await browser.newPage({
    viewport: { width: 980, height: 660 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  })
  p.setDefaultTimeout(75000)
  const errors = []
  const requests = new Set()
  p.on('request', (req) => requests.add(new URL(req.url()).pathname))
  p.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.status() + ' ' + res.url())
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const button = (name) => p.getByRole('button', { name, exact: true }).first()
  const click = async (name) => {
    await button(name).click()
  }
  await p.goto(server.resolvedUrls.local[0])
  await p.locator('.dock').waitFor()
  await p.locator('.app.night').waitFor()
  for (const asset of [
    'kl-day',
    'kl-night',
    'district-day',
    'district-night',
    'leaf',
    'walnut',
    'plaster',
    'linen',
  ]) {
    assert.ok(existsSync('public/room/' + asset + '.webp'), 'Missing room image file ' + asset)
    assert.ok(requests.has('/room/' + asset + '.webp'), 'Missing room texture ' + asset)
  }
  assert.equal(
    await p.locator('link[rel=icon]').getAttribute('href'),
    await p.locator('.brand img').getAttribute('src'),
  )
  assert.ok(await p.locator('.brand img').evaluate((i) => i.naturalWidth > 0))
  await p.emulateMedia({ colorScheme: 'light' })
  await button('Night mode').waitFor()
  await p.emulateMedia({ colorScheme: 'dark' })
  await button('Day mode').waitFor()
  await click('Day mode')
  await click('View')
  await click('Zoom in')
  await click('Hide controls')
  assert.equal(await p.locator('.dock').count(), 0)
  await p.keyboard.press('Escape')
  await button('View').waitFor()
  await click('More options')
  const options = p.getByRole('dialog', { name: 'Library options' })
  await options.getByRole('button', { name: 'Night mode' }).click()
  await options.getByRole('button', { name: 'Day mode' }).click()
  await click('Rain')
  await p.getByLabel('Volume').fill('21')
  await click('Fireplace')
  assert.equal(await p.getByLabel('Volume').inputValue(), '21')
  await click('Off')
  await click('Currently reading')
  await p.locator('.readingList').waitFor()
  if (await p.locator('.markReading').count()) {
    await p.locator('.markReading').first().click()
    await p.locator('.readingPage').first().waitFor()
    await p.locator('.readingBook').first().click()
    await click('Unread')
    await click('Close')
  }
  await click('3D Room')
  console.log('View controls, ambience and armchair passed')
  await click('Shelves')
  await p.locator('.line').first().hover()
  assert.ok(
    await p
      .locator('.line')
      .first()
      .evaluate((e) => parseFloat(getComputedStyle(e).borderRadius) >= 16),
  )
  assert.ok(await p.locator('.modal').evaluate((el) => el.scrollHeight === el.clientHeight))
  if ((await p.locator('.shelvesPanel .line').count()) <= 3)
    assert.ok(await p.locator('.panelBody').evaluate((el) => el.scrollHeight === el.clientHeight))
  await p.keyboard.press('Escape')
  console.log('Device theme, manual override, logo and shelves passed')
  assert.ok(
    books.every((b) => !b.backCover || !requests.has(b.backCover)),
    'Rear photos loaded before inspection',
  )
  await click('Catalogue')
  assert.equal(await p.locator('article').count(), books.length)
  await p.keyboard.press('Control+k')
  assert.ok(await p.locator('.filters input').evaluate((el) => el === document.activeElement))
  await click('iMac view')
  const desktop = p.locator('.desktop')
  await desktop.waitFor()
  const monitor = await desktop.boundingBox()
  assert.ok(Math.abs(monitor.width / monitor.height - 16 / 9) < 0.001, 'Display aspect ratio')
  assert.ok(monitor.y > (await p.locator('.room').boundingBox()).y + monitor.width * 0.025, 'Top bezel')
  assert.ok(
    books
      .filter((b) => b.category === books[0].category)
      .slice(0, 11)
      .every((b) => !b.spine || requests.has(b.spine)),
    'Spine photos requested',
  )
  await click('Night mode')
  assert.equal(await desktop.evaluate((el) => getComputedStyle(el).colorScheme), 'dark')
  await click('Day mode')
  const topic = p.getByLabel('Topic', { exact: true })
  await topic.selectOption(sample.category)
  assert.equal(await p.locator('article').count(), books.filter((b) => b.category === sample.category).length)
  await p.locator('.filters input').fill('no matching book 3940')
  await click('Clear filters')
  assert.equal(await desktop.count(), 1)
  await p.getByLabel('Reading status', { exact: true }).selectOption('Unread')
  await click('Full catalogue')
  assert.equal(await desktop.count(), 0)
  assert.equal(await p.getByLabel('Reading status', { exact: true }).inputValue(), 'Unread')
  await p.getByLabel('Reading status', { exact: true }).selectOption('')
  await p.locator('.filters input').fill(sample.title)
  await click('iMac view')
  await desktop.waitFor()
  assert.equal(await p.locator('.filters input').inputValue(), sample.title)
  assert.equal(await p.locator('.catalog').count(), 1)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForFunction(() => document.querySelector('.desktop')?.clientWidth < 390)
  await click('Filters')
  assert.ok(await topic.isVisible())
  await click('Full catalogue')
  await p.setViewportSize({ width: 980, height: 660 })
  console.log('iMac filters, full catalogue and resizing passed')
  await p.locator('article').last().locator('.item').click()
  await click('Reading')
  const savedPage = String(Math.min(42, sample.pages ?? 42))
  await p.getByLabel('Current page').fill(savedPage)
  await click('Bookmark page')
  await button('Go to page ' + savedPage).waitFor()
  await p.locator('.card .top button').first().click()
  await click('Find on shelf')
  await button(sample.category).waitFor()
  await click('Catalogue')
  assert.equal(await p.locator('.toast').count(), 0)
  assert.equal(await p.locator('.filters input').inputValue(), sample.title)
  await p.locator('article .item').last().click()
  await click('Find on shelf')
  await button(sample.category).waitFor()
  console.log('Catalogue to shelf passed')
  await click('Room')
  await click('Walk')
  // Turn around to face the rear entrance.
  await p.mouse.move(800, 370)
  await p.mouse.down()
  await p.mouse.move(172, 355)
  await p.mouse.up()
  await p.mouse.move(490, 366)
  await p.getByText('Open door', { exact: true }).waitFor()
  await p.mouse.click(490, 366)
  await p.mouse.move(494, 366)
  await p.getByText('Close door', { exact: true }).waitFor()
  await p.mouse.click(494, 366)
  await p.mouse.move(490, 366)
  await p.getByText('Open door', { exact: true }).waitFor()
  console.log('Door opens and closes from Walk')
  await p.keyboard.press('w')
  await click('Orbit')
  await click('Games')
  await p.locator('.line').first().click()
  await p.mouse.move(485, 510)
  await p.mouse.down()
  await p.mouse.move(485, 300, { steps: 2 })
  await p.mouse.up()
  await p.locator('.banner b').filter({ hasText: '1 / 1' }).waitFor()
  console.log('Paper Toss scored')
  await click('Exit game')
  await click('Games')
  await p.locator('.line').last().click()
  await p.locator('.banner').waitFor()
  await click('End hunt')
  await click('Night mode')
  await click('Day mode')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.reload()
  await p.locator('.dock').waitFor()
  await click('Walk')
  await p.getByText('Hold an arrow to move. Drag to look.').waitFor()
  await button('Move forward').click()
  assert.equal(await p.locator('.banner').count(), 0)
  await click('Orbit')
  await click('Catalogue')
  assert.ok(!(await topic.isVisible()))
  await click('Filters')
  await topic.selectOption(sample.category)
  await click('Filters')
  await p.locator('.filters input').fill(sample.title)
  const item = p.locator('article').last()
  assert.equal(await item.locator('[data-status]').getAttribute('data-status'), 'Reading')
  assert.match(await item.innerText(), new RegExp('Page ' + savedPage))
  assert.equal(await item.locator('.liked').count(), Number(!sample.favorite))
  await item.locator('.item').click()
  assert.equal(await p.getByLabel('Current page').inputValue(), savedPage)
  await button('Go to page ' + savedPage).waitFor()
  await click('Close')
  await click('3D Room')
  await click('Catalogue')
  assert.equal(await topic.inputValue(), sample.category)
  assert.equal(await p.locator('.filters input').inputValue(), sample.title)
  console.log('Browser persistence passed')
  await click('3D Room')
  await click('Shelves')
  assert.ok((await p.locator('.topicIcon').count()) >= new Set(books.map((b) => b.category)).size)
  await p.locator('.line').first().click()
  const firstTopic = books.filter((b) => b.category === books[0].category)
  if (firstTopic.length <= 3) {
    await button(books[0].category).waitFor()
    await p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await p.mouse.click(firstTopic.length === 2 ? 82 : 195, 466)
    await p.locator('.card').waitFor({ timeout: 15000 })
    const selectedTitle = await p.locator('.card h2').innerText()
    assert.ok(firstTopic.some((b) => b.title === selectedTitle))
    const rear = firstTopic.find((b) => b.title === selectedTitle)?.backCover
    await click('Back cover')
    if (rear) assert.ok(requests.has(rear), 'Missing rear photo request')
    await click('Front cover')
  }
  assert.deepEqual(errors, [])
  console.log('Mobile navigation passed')
} finally {
  await browser?.close()
  server.httpServer.close()
}
