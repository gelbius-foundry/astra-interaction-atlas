export default function afterimage({ canvas, desk, invalidate, updateMotion }) {
  desk.innerHTML = `<input type="range" min="0" max="14" value="0" aria-label="Film frame">
    <output></output><select aria-label="Ink"><option>Vermilion</option><option>Cobalt</option><option>Newsprint</option></select>`
  const [scrub, status, ink] = desk.children
  const palettes = [
    ['#ff4a23', '#180e0c', '#ffdab3'],
    ['#1c33ef', '#fffbed', '#11112a'],
    ['#dedccf', '#1b1a18', '#ee3823'],
  ]
  const c = canvas.getContext('2d')
  const sheet = new Image()
  const layers = ['canvas', 'canvas'].map((el) => document.createElement(el))
  function tint() {
    if (!sheet.naturalWidth) return
    layers.forEach((layer, i) => {
      layer.width = sheet.width
      layer.height = sheet.height
      const ctx = layer.getContext('2d')
      ctx.drawImage(sheet, 0, 0)
      const pixels = ctx.getImageData(0, 0, layer.width, layer.height)
      const color = parseInt(palettes[ink.selectedIndex][i + 1].slice(1), 16)
      const d = pixels.data
      for (let j = 0; j < d.length; j += 4) {
        d[j + 3] = Math.min(255, (d[j] / 255) ** 0.78 * 310)
        d[j] = color >> 16
        d[j + 1] = (color >> 8) & 255
        d[j + 2] = color & 255
      }
      ctx.putImageData(pixels, 0, 0)
    })
    invalidate()
  }
  sheet.onload = tint
  sheet.src = 'assets/gallop.png'
  ink.onchange = tint
  let frame = 2,
    count = 4,
    held = false,
    prev = 0
  function hold(value) {
    held = value
    updateMotion()
    invalidate()
  }
  scrub.oninput = () => {
    frame = Number(scrub.value)
    hold(true)
  }
  return {
    fps: 18,
    get frozen() {
      return held
    },
    resume() {
      hold(false)
    },
    input(kind, x, y) {
      if (kind === 'up') return
      frame = x * 14
      count = Math.round((1 - y) * 7)
      hold(true)
    },
    draw(t) {
      if (!held) frame = (frame + (t - prev) * 9) % 15
      prev = t
      const n = Math.floor(frame)
      status.value = `Frame ${String(n + 1).padStart(2, '0')} / 15`
      scrub.value = n
      const { width: w, height: h } = canvas
      const [paper, color] = palettes[ink.selectedIndex]
      c.fillStyle = paper
      c.fillRect(0, 0, w, h)
      if (!layers[0].width || !sheet.naturalWidth) return
      const size = Math.min(w * 0.88, h * 1.33)
      const cy = h * 0.49
      const shift = size * 0.035
      for (let i = count; i >= 0; i--) {
        c.globalAlpha = i === 0 ? 1 : 0.58 * (1 - i / (count + 1)) + 0.13
        c.drawImage(
          layers[+!!i],
          ((n + 15 - i) % 15) * 300,
          0,
          300,
          180,
          (w - size) * 0.5 + shift * (count * 0.42 - i),
          cy - size * 0.3,
          size,
          size * 0.6,
        )
      }
      c.globalAlpha = 1
      c.fillStyle = color
      for (let i = 0; i < 75; i++) {
        c.globalAlpha = i % 5 === 0 ? 0.85 : 0.38
        c.fillRect(w * (0.06 + (0.88 * i) / 74), h * 0.905, w * 0.0014, h * (i % 5 === 0 ? 0.024 : 0.009))
      }
      c.globalAlpha = 1
      c.fillRect(w * (0.06 + (0.88 * n * 5) / 74) - 3, h * 0.88, 7, h * 0.06)
      // Fine horizontal lines mimic the tooth of a print.
      c.globalAlpha = 0.095
      for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1)
      c.globalAlpha = 1
    },
  }
}
