import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
page.on('pageerror', (e) => console.error(e))
await page.goto('http://127.0.0.1:8080/')
await page.waitForSelector('canvas')
for (const a of await page.locator('#rail a').all()) {
  const slug = (await a.getAttribute('href')).slice(1)
  await page.goto('http://127.0.0.1:8080/?plate=' + slug + '#' + slug)
  await page.waitForSelector(`body[data-art=${slug}]`)
  await page.waitForLoadState('networkidle')
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  const jpg = await page.evaluate(() => {
    const src = document.querySelector('canvas')
    const out = document.createElement('canvas')
    out.width = 800
    out.height = 420
    const c = out.getContext('2d')
    const zoom = { 'phase-loom': 1.24, 'night-bloom': 1.52 }[document.body.dataset.art] || 1
    const scale = zoom * Math.max(out.width / src.width, out.height / src.height)
    const w = scale * src.width,
      h = scale * src.height
    c.drawImage(src, (800 - w) / 2, (420 - h) / 2, w, h)
    return out.toDataURL('image/jpeg', 0.94).split(',')[1]
  })
  await writeFile(`assets/${slug}.jpg`, Buffer.from(jpg, 'base64'))
}
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto('http://127.0.0.1:8080/', { waitUntil: 'networkidle' })
await page.screenshot({ path: 'assets/atlas.jpg', quality: 94 })
await browser.close()
