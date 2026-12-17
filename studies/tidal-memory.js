const { sin, cos, PI } = Math
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const rgb = (a) => `rgb(${a.join(',')})`
function noise(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export default function tide({ canvas, desk, invalidate }) {
  desk.innerHTML = `<output></output><input aria-label="Tide phase" type="range" min="0" max="100" value="72">
    <button>Recall mark</button><button>Clear water</button>`
  const [status, range, recall, clear] = desk.children
  const c = canvas.getContext('2d')
  const ground = document.createElement('canvas')
  const g = ground.getContext('2d')
  let phase = 0.72,
    sky,
    horizon,
    sunX,
    reflected,
    base,
    recallIndex = 0
  const strokes = []
  function landscape() {
    const { width: w, height: h } = canvas
    ground.width = w
    ground.height = h
    const daylight = sin(PI * phase)
    horizon = 0.66 - 0.15 * phase
    const line = horizon * h
    sunX = (0.12 + 0.76 * phase) * w
    const sunY = (0.47 - daylight * 0.245) * h
    const radius = Math.min(h, w) * 0.12
    const grad = g.createLinearGradient(0, 0, 0, line)
    const skyColor = mix([10, 15, 57], [252, 151, 113], daylight)
    const mist = mix([95, 84, 152], [255, 225, 169], daylight)
    grad.addColorStop(0, rgb(skyColor))
    grad.addColorStop(0.82, rgb(mist))
    grad.addColorStop(1, rgb(mix(mist, [240, 151, 138], 0.38)))
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#fff3c4'
    g.shadowColor = '#ffdeb0'
    g.shadowBlur = radius * 0.7
    g.beginPath()
    g.arc(sunX, sunY, radius, 0, 2 * PI)
    g.fill()
    g.shadowBlur = 0
    const rand = noise(137)
    base = mix([6, 15, 41], [24, 75, 106], daylight)
    reflected = mix([116, 123, 175], [255, 195, 140], daylight)
    const water = g.createLinearGradient(0, line, 0, h)
    water.addColorStop(0, rgb(mix(reflected, base, 0.35)))
    water.addColorStop(0.28, rgb(mix(reflected, base, 0.8)))
    water.addColorStop(1, rgb(mix(base, [0, 18, 51], 0.65)))
    g.fillStyle = water
    g.fillRect(0, line, w, h - line)
    for (let l = 0; l < 7; l++) {
      const tone = mix(mist, [3, 20, 49], 0.26 + 0.118 * l)
      tone[2] += Math.round(32 * sin((l / 6) * PI))
      g.fillStyle = rgb(tone)
      const floor = line + l ** 2 * 0.0046 * h
      g.beginPath()
      g.moveTo(0, floor)
      let rough = 0
      for (let x = 0; x <= w; x++) {
        const u = x / w
        rough = rough * 0.94 + (rand() - 0.5) * 0.004
        const ridge =
          0.046 * sin(11 * u + 4 * l) +
          0.024 * sin(19 * u + l * 5) +
          0.009 * sin(51 * u + l) +
          0.005 * cos(98 * u + l * 3) +
          rough
        const bank = l % 2 === 0 ? u : 1 - u
        const valley = l < 3 ? 0.22 - 0.06 * l : 0.23 - 0.083 * (l - 3) - bank * 0.39
        const y = floor - h * Math.max(0, valley + ridge)
        g.lineTo(x, y)
      }
      g.lineTo(w, floor)
      g.fill()
    }
    // Grain stays on the paper while the reflections move.
    const pixels = g.getImageData(0, 0, w, h)
    for (let j = 0; j < pixels.data.length; j += 4) {
      const d = (rand() - 0.5) * 18
      for (let k = 0; k < 3; k++) pixels.data[j + k] += d
    }
    g.putImageData(pixels, 0, 0)
  }
  function sync() {
    range.value = phase * 100
    status.value = `Tide ${Math.round(phase * 100)}% · ${strokes.length} mark${strokes.length === 1 ? '' : 's'}`
    recall.disabled = clear.disabled = strokes.length === 0
  }
  sync()
  function set(value) {
    phase = value
    base = null
    sync()
    invalidate()
  }
  range.oninput = () => set(range.value / 100)
  recall.onclick = () => set(strokes[recallIndex++ % strokes.length].phase)
  clear.onclick = () => {
    strokes.length = 0
    set(phase)
  }
  return {
    fps: 24,
    resize() {
      base = null
    },
    input(kind, x, y) {
      if (kind === 'up') return
      if (kind === 'down') {
        sky = y < horizon
        if (!sky) {
          if (strokes.length >= 36) strokes.shift()
          strokes.push({ phase, points: [] })
          sync()
        }
      }
      if (sky) set(x)
      else if (strokes.length && strokes.at(-1).points.length < 900)
        strokes.at(-1).points.push([x, Math.max(y, horizon)])
    },
    draw(t) {
      if (!base) landscape()
      const { width: w, height: h } = canvas
      c.drawImage(ground, 0, 0)
      const rand = noise(452)
      for (let i = 0; i < 1550; i++) {
        const depth = rand(),
          u = rand(),
          speed = rand()
        const x = w * u + sin(t * speed + depth * 48) * w * 0.008
        const y = h * (horizon + depth * (1 - horizon))
        if (depth < 0.24 && (u < 0.3 - depth || u > 0.8 + depth)) continue
        const light = Math.exp(-(((x - sunX) / w / (0.06 + depth * 0.06)) ** 2))
        c.fillStyle = light > 0.55 ? '#fff3bc' : '#ffd9ad'
        c.globalAlpha = (0.06 + light * 0.68) * (1 + sin(speed * 8 + t * 1.5)) * 0.5
        c.fillRect(x, y, w * (0.002 + 0.034 * depth) * speed, Math.max(1, h * 0.003 * depth))
      }
      c.shadowBlur = 12
      c.shadowColor = c.strokeStyle = c.fillStyle = '#fff6cb'
      c.lineWidth = 3
      c.lineCap = 'round'
      for (const mark of strokes) {
        c.globalAlpha = Math.exp(-(((phase - mark.phase) * 12) ** 2))
        c.beginPath()
        for (const [x, y] of mark.points) c.lineTo(x * w, y * h + sin(x * 34 + t * 2) * 3)
        c.stroke()
        for (let i = 0; i < mark.points.length; i += 4) {
          const [x, y] = mark.points[i]
          c.beginPath()
          c.ellipse(
            x * w,
            y * h + sin(x * 34 + t * 2) * 3,
            ((12 + 8 * sin(t * 2 + x * 20)) * w) / 700,
            4,
            0,
            0,
            PI * 2,
          )
          c.stroke()
        }
      }
      c.shadowBlur = 0
      c.globalAlpha = 1
    },
  }
}
