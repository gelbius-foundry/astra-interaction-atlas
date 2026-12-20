// Screen-printed landscapes. Portals are laid out in the same coordinates
// for drawing, gesture hit testing and the animated camera.
const palettes = [
  ['#100c2e', '#422263', '#ee5251', '#ffb856', '#ffef94', '#ff4727', '#391745', '#0e0a24'],
  ['#473561', '#cb7496', '#ffbd91', '#fce3a0', '#ff7946', '#e53539', '#702042', '#230f2d'],
  ['#052034', '#086782', '#26d7bb', '#98f6d7', '#effcc8', '#48edc5', '#056880', '#021c37'],
  ['#250b38', '#7c3775', '#ef696f', '#ffaf63', '#ffecbd', '#ffbd8a', '#4c214f', '#180a24'],
]
const { PI, sin, cos } = Math
export function orbs(w, h, id) {
  const d = Math.min(w, h)
  const x = [0.59, 0.39, 0.58, 0.43][id]
  return [
    [w * x, h * 0.39, d * 0.258],
    [w * (x > 0.5 ? 0.224 : 0.78), h * 0.208, d * 0.068],
  ]
}
export function paintWorld(w, h, id) {
  const plate = document.createElement('canvas')
  plate.width = w
  plate.height = h
  const c = plate.getContext('2d'),
    d = Math.min(w, h)
  const [night, middle, light, rim, sun, shadow, hills, ink] = palettes[id]
  const [[x, y, r], [mx, my, mr]] = orbs(w, h, id)
  let seed = 312 + id
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function gradient(top, bottom, ...colors) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, PI * 2)
    c.fill()
  }
  function poly(color, ...points) {
    c.fillStyle = color
    c.beginPath()
    for (const [u, v] of points) c.lineTo(u, v)
    c.closePath()
    c.fill()
  }
  function stroke(color, width, ...points) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    for (const [u, v] of points) c.lineTo(u, v)
    c.stroke()
  }
  c.fillStyle = gradient(0, h * 0.84, night, middle, light, rim)
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 1200; i++) {
    const u = rand() * w,
      v = rand() * h * 0.7,
      s = rand() ** 5 * d * 0.002 + 0.35
    dot(u, v, s, '#fff8d5ba')
    if (i % 65 === 0) {
      stroke('#fff4d7', 1, [u - 4, v], [u + 4, v])
      stroke('#fff4d7', 1, [u, v - 7], [u, v + 7])
    }
  }
  const halo = c.createRadialGradient(x, y, r * 0.85, x, y, r * 1.9)
  halo.addColorStop(0, shadow + 'ba')
  halo.addColorStop(1, shadow + '00')
  dot(x, y, r * 2, halo)
  dot(mx, my, mr, gradient(my - mr, my + mr, '#fffad1', rim))
  dot(x, y, r, gradient(y - r, y + r, sun, shadow))
  c.save()
  c.clip()
  c.translate(x, y)
  c.rotate(id === 0 ? -0.31 : 0.04)
  for (let i = 0; i < 90; i++) {
    c.fillStyle = rand() > 0.4 ? '#ffd29542' : '#25163817'
    c.fillRect(-r, (rand() * 2 - 1) * r, r * 2, rand() ** 5 * r * 0.047)
  }
  c.restore()
  if (id === 0) {
    c.save()
    c.translate(x, y)
    c.rotate(-0.31)
    for (let i = 0; i < 100; i++) {
      const radius = r * (1.21 + rand() * 0.74)
      if (radius > 1.55 * r && radius < 1.67 * r) continue
      const start = Math.acos(r / radius)
      c.beginPath()
      c.ellipse(0, 0, radius, radius * 0.13, 0, -start, PI + start)
      c.strokeStyle = ['#ffa880af', '#ffda9a99', '#63123459', '#ff6b4f77'][i % 4]
      c.lineWidth = 0.8 + rand() * r * 0.009
      c.stroke()
    }
    c.restore()
  }
  // Each layer has its own line of relief and atmospheric haze.
  for (let layer = 0; layer < 5; layer++) {
    const top = h * (0.605 + layer * 0.084)
    const tone = [light, middle, hills, night, ink][layer]
    const phase = rand() * 50
    let rough = 0
    c.fillStyle = gradient(top - h * 0.18, top + h * 0.22, tone, layer < 3 ? rim : ink)
    c.beginPath()
    c.moveTo(0, h)
    for (let u = 0; u < w + 2; u += 2) {
      const a = u / w
      rough = rough * 0.965 + (rand() - 0.5) * 0.014
      const v =
        top -
        h * (0.32 * (2 * a - 1) ** 4 + 0.045 * sin(a * 12 + phase) + 0.025 * sin(a * 32 + phase) + rough)
      c.lineTo(u, v)
    }
    c.lineTo(w, h)
    c.fill()
    if (id === 1 && layer > 1) {
      for (let i = 0; i < 130; i++) {
        const u = w * rand()
        const v = top + h * (0.1 + rand() * 0.15 - 0.32 * ((2 * u) / w - 1) ** 4)
        const s = d * (0.06 + rand() * 0.18)
        for (let j = 0; j < 5; j++) {
          const b = v - s * j * 0.14,
            k = s * (0.16 - 0.023 * j)
          poly(tone, [u - k, b], [u, b - s * 0.46], [u + k, b])
        }
      }
    }
    if (id === 3 && layer > 0) {
      for (let i = 0; i < 55; i++) {
        const u = w * rand(),
          size = d * (0.015 + 0.048 * rand())
        const v = top - h * rand() * 0.12
        const high = size * (1 + rand() * 3)
        c.fillStyle = tone
        c.fillRect(u, v, size, h)
        poly(tone, [u, v], [u + size * 0.5, v - high * 0.5], [u + size, v])
        stroke(tone, 1, [u + size * 0.5, v], [u + size * 0.5, v - high])
        c.fillStyle = rim
        for (let j = 0; j < 4; j++)
          if (rand() > 0.45) c.fillRect(u + size * 0.3, v + j * size * 0.4, size * 0.12, size * 0.24)
      }
    }
  }
  if (id === 2) {
    for (let i = 0; i < 15; i++) {
      const u = w * rand(),
        v = h * (0.51 + 0.5 * rand()),
        s = d * (0.015 + rand() * 0.055)
      c.save()
      c.translate(u, v)
      c.rotate(0.6 * sin(i))
      c.fillStyle = gradient(-s, s * 0.3, '#ffedb8', '#f9959e8f')
      c.beginPath()
      c.ellipse(0, 0, s, s * 0.86, 0, PI, PI * 2)
      c.fill()
      for (let j = -6; j <= 6; j++) {
        c.beginPath()
        for (let k = 0; k < 60; k++) c.lineTo(s * (j * 0.14 + 0.09 * sin(k * 0.24 + j)), k * s * 0.05)
        c.strokeStyle = '#ffdda793'
        c.lineWidth = 0.9
        c.stroke()
      }
      c.restore()
    }
  } else {
    // A tiny pilgrim and a winding path establish scale.
    const u = w * 0.36,
      v = h * 0.738
    poly(
      ink,
      [0, h],
      [0, h * 0.72],
      [u * 0.5, v + h * 0.048],
      [u, v],
      [u + d * 0.104, v + d * 0.012],
      [u + d * 0.023, h],
      [0, h],
    )
    for (let i = 0; i < 23; i++) {
      const a = i / 23,
        b = (i + 1) / 23
      const center = (t) => u + d * (t * 0.2 + 0.17 * sin(t * 5) * t)
      const width = (t) => d * (0.016 + t * t * 0.24)
      poly(
        i % 2 ? shadow : rim,
        [center(a) - width(a), v + a * (h - v)],
        [center(a) + width(a), v + a * (h - v)],
        [center(b) + width(b), v + b * (h - v)],
        [center(b) - width(b), v + b * (h - v)],
      )
    }
    dot(u, v - d * 0.065, d * 0.011, ink)
    poly(
      ink,
      [u - d * 0.01, v - d * 0.055],
      [u + d * 0.009, v - d * 0.055],
      [u + d * 0.018, v],
      [u - d * 0.02, v],
    )
    poly(
      '#ff5032',
      [u, v - d * 0.05],
      [u - d * 0.041, v - d * 0.055],
      [u - d * 0.08, v - d * 0.034],
      [u - d * 0.036, v - d * 0.046],
      [u, v - d * 0.044],
    )
  }
  const pixels = c.getImageData(0, 0, w, h)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (rand() - 0.5) * 28
    for (let k = 0; k < 3; k++) pixels.data[i + k] += grain
  }
  c.putImageData(pixels, 0, 0)
  return plate
}
