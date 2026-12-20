import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'

const url = process.env.ATLAS_URL || 'http://127.0.0.1:8080/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const errors = []
const slugs = [
  'phase-loom',
  'afterimage',
  'tidal-memory',
  'glyph-press',
  'night-bloom',
  'elsewhere',
  'fold-city',
  'koi-duet',
]

// Two simultaneous touch contacts exercise the real pointer-capture path.
async function pinch(page, inward = false) {
  const session = await page.context().newCDPSession(page)
  const r = await page.locator('canvas').boundingBox()
  const points = (delta) =>
    [-1, 1].map((sign, i) => ({
      x: r.x + r.width * (0.59 + sign * delta),
      y: r.y + r.height * 0.39,
      id: i + 1,
    }))
  const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', points(inward ? 0.22 : 0.04))
  for (let j = 1; j <= 6; j++) await touch('touchMove', points(0.04 + 0.03 * (inward ? 6 - j : j)))
  await touch('touchEnd', [])
  await session.detach()
}

async function pairWindows(page, click, drag) {
  const opened = page.waitForEvent('popup')
  await click('Pair window')
  const partner = await opened
  partner.on('pageerror', (e) => errors.push(e.message))
  await page.getByText('Amber · windows linked').waitFor()
  await partner.getByText('Jade · windows linked').waitFor()
  await click('Clear trails')
  await partner.waitForSelector('button:disabled:has-text("Play duet")')
  await drag()
  await partner.waitForSelector('button:enabled:has-text("Play duet")')
  await partner.getByRole('button', { name: 'Play duet' }).click()
  await page.getByText('Stop duet').waitFor()
  await click('Stop duet')
  await partner.getByText('Play duet').waitFor()
  await partner.getByText('Clear trails').click()
  await page.waitForSelector('button:disabled:has-text("Play duet")')
  await partner.close()
  await page.getByText('Solo · two fingers').waitFor()
}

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
    slugs.length,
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
    if (i < 5) await drag(i === 2 ? 0.78 : 0.28)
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
      if (!mobile) await click('Resume motion')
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
    } else if (i === 4) {
      await click('Start fresh')
      await click('Tap a beat')
      await page.locator('canvas').press('Space')
      await page.waitForFunction(() => document.querySelector('output').value === '2 petals')
    } else if (i === 5) {
      if (mobile) {
        await pinch(page)
        assert.equal(await text(), 'Bamboo sea · 1 step')
        await pinch(page, true)
      } else {
        const r = await page.locator('canvas').boundingBox()
        await page.mouse.move(r.x + r.width * 0.59, r.y + r.height * 0.39)
        await page.mouse.wheel(0, -120)
        await page.getByText('Bamboo sea · 1 step').waitFor()
        await page.locator('canvas').press('ArrowDown')
      }
      assert.equal(await text(), 'Rings of Io · 0 steps')
      await click('Enter moon')
      assert.equal(await text(), 'Glass reef · 1 step')
      await click('Enter moon')
      assert.equal(await text(), 'The citadel · 2 steps')
      assert.equal(new URL(page.url()).hash, '#study/elsewhere/0mm')
      await page.goBack()
      await page.getByText('Glass reef · 1 step').waitFor()
      await page.goForward()
      await page.getByText('The citadel · 2 steps').waitFor()
      await page.reload({ waitUntil: 'networkidle' })
      assert.equal(await text(), 'The citadel · 2 steps')
      await click('Step back')
      assert.equal(await text(), 'Glass reef · 1 step')
    } else if (i === 6) {
      if (mobile) {
        const r = await page.locator('canvas').boundingBox()
        for (const x of [0.25, 0.75]) await page.touchscreen.tap(r.x + r.width * x, r.y + r.height * 0.5)
      } else await drag(0.46)
      assert.match(await text(), /saved \d+ min/)
      await click('Unfold')
      assert.match(await text(), /^24 min/)
      await page.getByLabel('First stop').selectOption('Union')
      await page.getByLabel('Second stop').selectOption('Hill')
      await click('Fold map')
      assert.equal(await text(), '13 min · saved 11 min')
    } else {
      if (!mobile) await pairWindows(page, click, drag)
      else await pinch(page)
      if (!mobile) await drag()
      await click('Play duet')
      await click('Stop duet')
      await click('Clear trails')
      assert.ok(await page.getByText('Play duet').isDisabled())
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
  await page.waitForURL('**/#koi-duet')
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForSelector('body[data-art="koi-duet"]')
  await page.locator('.latest').click()
  await page.waitForSelector('body[data-art="elsewhere"]')
  await page.close()
}
try {
  await check(1366, 768, false)
  await check(390, 844, true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
