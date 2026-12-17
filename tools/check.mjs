import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'

const url = process.env.ATLAS_URL || 'http://127.0.0.1:8080/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const errors = []
const slugs = ['phase-loom', 'afterimage', 'tidal-memory', 'glyph-press', 'night-bloom']

async function check(width, height, mobile) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: mobile ? 'reduce' : 'no-preference',
  })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.url()}: ${r.status()}`)
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const text = () => page.locator('output').textContent()
  const drag = async (y = 0.32) => {
    const r = await page.locator('canvas').boundingBox()
    const start = { x: r.x + r.width * 0.31, y: r.y + r.height * y }
    if (mobile) return page.touchscreen.tap(start.x, start.y)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(r.x + r.width * 0.69, r.y + r.height * (y + 0.11), { steps: 6 })
    await page.mouse.up()
  }
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForSelector('canvas')
  assert.equal(
    await page.locator('#rail img').evaluateAll((imgs) => imgs.filter((i) => i.naturalWidth === 800).length),
    5,
  )
  assert.equal(
    await page.locator('#motion').getAttribute('aria-label'),
    mobile ? 'Resume motion' : 'Pause motion',
  )
  await click('About')
  await page.keyboard.press('Escape')
  for (const [i, slug] of slugs.entries()) {
    await page.locator('#rail a').nth(i).click()
    await page.waitForSelector(`body[data-art="${slug}"]`)
    assert.equal(await page.locator('#rail [aria-current]').count(), 1)
    await page.locator('.enter').click()
    await page.waitForURL(`**/#study/${slug}`)
    await page.waitForSelector('.open #desk')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await drag(i === 2 ? 0.78 : 0.28)
    if (i === 0) {
      await click('Loop gesture')
      await page.waitForFunction(() => document.querySelector('output').value.includes('Hz'))
      await click('Stop loop')
      assert.equal(await text(), 'Gesture saved')
    } else if (i === 1) {
      await click('Resume motion')
      await click('Pause motion')
      await page.locator('select').selectOption('Cobalt')
      assert.match(await text(), /Frame \d\d \/ 15/)
    } else if (i === 2) {
      await drag(0.2)
      await click('Recall mark')
      await page.waitForFunction(() => document.querySelector('output').value.startsWith('Tide 72% · 1 mark'))
      await click('Clear water')
      assert.ok(await page.getByText('Recall mark').isDisabled())
    } else if (i === 3) {
      await page.locator('input').fill('ASTRA')
      await click('Undo')
      await click('Flatten')
      assert.ok(await page.getByText('Undo').isDisabled())
      await drag()
      assert.ok(await page.getByText('Undo').isEnabled())
    } else {
      await click('Start fresh')
      await click('Tap a beat')
      await page.locator('canvas').press('Space')
      await page.waitForFunction(() => document.querySelector('output').value === '2 petals')
    }
    const promise = page.waitForEvent('download')
    await click('Save PNG')
    const file = await promise
    assert.equal(file.suggestedFilename(), slug + '.png')
    assert.ok((await stat(await file.path())).size > 5000)
    await page.keyboard.press('Escape')
    await page.waitForURL(`**/#${slug}`)
    console.log(`${width}x${height} ${slug} ✓`)
  }
  await click('Next study')
  await page.waitForURL('**/#phase-loom')
  await page.keyboard.press('ArrowLeft')
  await page.waitForURL('**/#night-bloom')
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('body[data-art="night-bloom"]')
  await page.close()
}
try {
  await check(1366, 768, false)
  await check(390, 844, true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
