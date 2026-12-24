import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'

const books = JSON.parse(readFileSync(new URL('./books.json', import.meta.url), 'utf8'))
assert.equal(new Set(books.map((b) => b.id)).size, books.length, 'Duplicate book ids')
assert.ok(
  books.length && books.every((b) => b.id && b.category && b.title && b.author),
  'Incomplete book records',
)
const sample = books.at(-1)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const p = await browser.newPage({ viewport: { width: 980, height: 660 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(75000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const button = (name) => p.getByRole('button', { name, exact: true }).first()
  const click = async (name) => {
    await button(name).click()
  }
  await p.goto(server.resolvedUrls.local[0])
  await p.locator('.dock').waitFor()
  await click('Catalogue')
  assert.equal(await p.locator('article').count(), books.length)
  await p.locator('.filters input').fill(sample.title)
  await p.locator('article').last().locator('.item').click()
  await click('Reading')
  await p.locator('.card .top button').first().click()
  await click('Find on shelf')
  await button(sample.category).waitFor()
  console.log('Catalogue to shelf passed')
  await click('Room')
  await click('Walk')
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
  await click('Catalogue')
  await p.locator('.filters input').fill(sample.title)
  const item = p.locator('article').last()
  assert.match(await item.innerText(), /Reading/)
  assert.equal(await item.locator('.liked').count(), Number(!sample.favorite))
  console.log('Browser persistence passed')
  await click('3D Room')
  await click('Shelves')
  await p.locator('.line').first().click()
  const firstTopic = books.filter((b) => b.category === books[0].category)
  if (firstTopic.length <= 3) {
    await button(books[0].category).waitFor()
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await p.mouse.click(firstTopic.length === 2 ? 82 : 195, 466)
    await p.locator('.card').waitFor({timeout:15000})
    const selectedTitle = await p.locator('.card h2').innerText()
    assert.ok(firstTopic.some((b) => b.title === selectedTitle))
  }
  assert.deepEqual(errors, [])
  console.log('Mobile navigation passed')
} finally {
  await browser?.close()
  server.httpServer.close()
}
