const stops = ['Bay', 'Union', 'Park', 'Canal', 'Hill', 'East', 'Pier']
const { PI } = Math
const station = (i) => 0.088 + (i * 0.824) / (stops.length - 1)
const level = (i) => [0.6, 0.46, 0.46, 0.61, 0.61, 0.44, 0.44][i]
const ink = '#172d46',
  red = '#e73523',
  paper = '#fbf1d7'

// The map is printed just once per size. Its two inner panels are projected
// in thin strips so streets and rail crease together beneath the labels.
function print(w, h) {
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = h
  const c = sheet.getContext('2d')
  let seed = 763
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const d = Math.min(w, h)
  c.fillStyle = paper
  c.fillRect(0, 0, w, h)
  const unit = d * 0.083
  c.save()
  c.translate(w / 2, h / 2)
  c.rotate(-0.34)
  for (let i = -Math.ceil((w + h) / unit); i < (w + h) / unit; i++) {
    for (let j = -Math.ceil((w + h) / unit); j < (w + h) / unit; j++) {
      const x = i * unit,
        y = j * unit
      if (rand() < 0.13) {
        c.fillStyle = '#a5c590'
        c.fillRect(x, y, unit * 0.9, unit * 0.91)
      } else {
        c.fillStyle = rand() > 0.35 ? '#e2cfaa' : '#e9bd8e'
        for (let n = 0; n < 3; n++)
          for (let k = 0; k < 2; k++) {
            if (rand() > 0.08)
              c.fillRect(x + n * unit * 0.31, y + k * unit * 0.46, unit * 0.28, unit * (0.28 + rand() * 0.15))
          }
      }
    }
  }
  c.restore()
  function line(color, width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  c.beginPath()
  for (let i = 0; i < 5; i++) {
    c.moveTo(w * (i * 0.37 - 0.4), 0)
    c.lineTo(w * (i * 0.37 + 0.02), h)
    c.moveTo(0, h * (i * 0.33 + 0.27))
    c.lineTo(w, h * (i * 0.33 - 0.16))
  }
  line('#fff6df', d * 0.028)
  line('#efb955', d * 0.012)
  c.beginPath()
  c.moveTo(w * 0.65, -50)
  c.bezierCurveTo(w * 0.65, h * 0.29, w * 0.27, h * 0.14, w * 0.43, h * 0.65)
  c.bezierCurveTo(w * 0.54, h * 0.95, w * 0.22, h * 0.63, w * 0.18, h * 1.1)
  line('#fff1d0', d * 0.139)
  line('#70b8d6', d * 0.124)
  line('#9ad0df', d * 0.11)
  for (const [x, y, a] of [
    [0.49, 0.226, -0.6],
    [0.399, 0.49, 1.39],
    [0.327, 0.816, -0.38],
  ]) {
    c.save()
    c.translate(w * x, h * y)
    c.rotate(a)
    c.fillStyle = '#447c9e'
    c.fillRect(-d * 0.023, -d * 0.006, d * 0.046, d * 0.012)
    c.fillStyle = '#fff'
    c.fillRect(-d * 0.012, -d * 0.004, d * 0.01, d * 0.008)
    c.restore()
  }
  for (let i = 1; i < 7; i++) {
    c.fillStyle = '#15283e12'
    c.fillRect((w * i) / 7, 0, 2, h)
    c.fillStyle = '#ffffff90'
    c.fillRect((w * i) / 7 + 2, 0, 2, h)
  }
  const width = Math.max(7, d * 0.021)
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(0, h * level(0))
  for (let i = 0; i < 7; i++) {
    const x = station(i) * w,
      y = level(i) * h
    if (i > 0 && level(i) !== level(i - 1)) {
      c.lineTo(x - w * 0.105, h * level(i - 1))
      c.lineTo(x - w * 0.032, y)
    }
    c.lineTo(x, y)
  }
  c.lineTo(w, h * level(6))
  line(paper, width * 1.96)
  line(ink, width * 1.42)
  line(red, width)
  for (const i of stops.keys()) {
    const x = station(i) * w,
      y = level(i) * h
    c.fillStyle = paper
    c.beginPath()
    c.arc(x, y, width, 0, 2 * PI)
    c.fill()
    line(ink, width * 0.33)
  }
  const pixels = c.getImageData(0, 0, w, h)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (rand() - 0.5) * 21
    for (let k = 0; k < 3; k++) pixels.data[i + k] += grain
  }
  c.putImageData(pixels, 0, 0)
  return sheet
}

export default function fold({ canvas, desk, motion, invalidate }) {
  desk.innerHTML = `<select aria-label="First stop"></select><select aria-label="Second stop"></select>
    <button>Fold map</button><button>Unfold</button><output></output>`
  const [first, second, foldButton, reset, status] = desk.children
  const c = canvas.getContext('2d')
  let sheet,
    a = 1,
    b = 4,
    start,
    candidate,
    progress = 0,
    goal = 0,
    last = 0,
    distance = 0
  for (const select of [first, second]) {
    for (const name of stops) select.add(new Option(name))
    select.onchange = () => {
      start = null
      progress = goal = 0
      sync()
    }
  }
  first.selectedIndex = a
  second.selectedIndex = b
  function saving() {
    return goal ? 4 * (b - a) - 1 : 0
  }
  function sync() {
    const diff = Math.abs(first.selectedIndex - second.selectedIndex)
    foldButton.disabled = !diff
    reset.disabled = !goal && !progress && start == null
    status.value =
      start != null
        ? `From ${stops[start]} · pick a stop`
        : goal
          ? `${24 - saving()} min · saved ${saving()} min`
          : '24 min · Bay to Pier'
    invalidate()
  }
  function foldTo(u, v) {
    if (u === v) return
    first.selectedIndex = u
    second.selectedIndex = v
    a = Math.min(u, v)
    b = Math.max(u, v)
    start = candidate = null
    progress = motion() ? progress : 1
    goal = 1
    distance = 0
    sync()
  }
  function unfold() {
    start = candidate = null
    goal = 0
    if (!motion()) progress = 0
    distance = 0
    sync()
  }
  foldButton.onclick = () => foldTo(first.selectedIndex, second.selectedIndex)
  reset.onclick = unfold
  sync()
  function pick(x) {
    return Math.max(0, Math.min(6, Math.round((((x - 0.035) / 0.93 - 0.088) * 6) / 0.824)))
  }
  function tap(i) {
    if (start == null) {
      start = i
      first.selectedIndex = i
      goal = progress = 0
      sync()
    } else if (start === i) unfold()
    else foldTo(start, i)
  }
  function marker(x, y, r) {
    c.beginPath()
    c.arc(x, y, r, 0, PI * 2)
    c.fillStyle = '#ffdb54'
    c.fill()
    c.strokeStyle = ink
    c.lineWidth = r * 0.21
    c.stroke()
    c.beginPath()
    c.arc(x, y, r * 0.34, 0, PI * 2)
    c.fillStyle = red
    c.fill()
  }
  return {
    fps: 40,
    resize() {
      sheet = null
    },
    stop() {
      progress = goal
      sync()
    },
    input(kind, x) {
      const i = pick(x)
      if (kind === 'down') {
        if (goal) {
          unfold()
          progress = 0
        }
        candidate = i
      } else if (kind === 'move' && candidate != null && i !== candidate) {
        start = candidate
        first.selectedIndex = start
        second.selectedIndex = i
        a = Math.min(start, i)
        b = Math.max(start, i)
        progress = Math.min(0.58, 0.22 + Math.abs(x - (0.035 + station(start) * 0.93)) * 0.65)
        goal = 0
        sync()
      } else if (kind === 'move' && progress && candidate === i) {
        progress = 0
        sync()
      } else if (kind === 'up' && candidate != null) {
        const from = candidate
        candidate = null
        if (i !== from) foldTo(from, i)
        else tap(i)
      }
    },
    key(key) {
      if (key === 'ArrowDown') return unfold()
      if (key === ' ' || key === 'ArrowUp') return foldButton.click()
      second.selectedIndex = (second.selectedIndex + (key === 'ArrowRight' ? 1 : 6)) % 7
      second.onchange()
    },
    draw(t) {
      const { width: W, height: H } = canvas
      const w = Math.round(W * 0.93),
        h = Math.round(H * 0.79),
        d = Math.min(w, h)
      if (!sheet) sheet = print(w, h)
      const dt = Math.min(0.06, t - last)
      last = t
      if (candidate == null && progress !== goal) {
        progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 1.9)
        if (progress === goal) sync()
      }
      const p = progress ** 2 * (3 - 2 * progress)
      const L = station(a) * w,
        R = station(b) * w
      const collapse = (R - L - Math.min(d * 0.089, (R - L) * 0.55)) * p
      const middle = R - L - collapse
      const left = L + collapse / 2,
        right = R - collapse / 2
      const lift = Math.min(d * 0.095, (R - L) * 0.26) * Math.sin(p * 1.75)
      c.fillStyle = ink
      c.fillRect(0, 0, W, H)
      c.save()
      c.translate((W - w) / 2, (H - h) / 2)
      c.shadowColor = '#030d1bab'
      c.shadowBlur = d * 0.04
      c.shadowOffsetY = d * 0.026
      c.fillStyle = paper
      c.fillRect(collapse / 2, 0, w - collapse, h)
      c.shadowColor = 'transparent'
      if (!progress) c.drawImage(sheet, 0, 0)
      else {
        c.drawImage(sheet, 0, 0, L, h, collapse / 2, 0, L, h)
        c.drawImage(sheet, R, 0, w - R, h, right, 0, w - R, h)
        const cols = Math.ceil(middle)
        for (let i = 0; i < cols; i++) {
          const f = i / cols
          const offset = lift * (1 - Math.abs(2 * f - 1))
          c.drawImage(
            sheet,
            L + f * (R - L),
            0,
            (R - L) / cols,
            h,
            left + middle * f,
            -offset,
            middle / cols + 0.7,
            h,
          )
          c.fillStyle = f < 0.5 ? `rgba(255,255,240,${p * 0.4})` : `rgba(12,17,32,${p * 0.56})`
          c.fillRect(left + middle * f, -offset, middle / cols + 0.25, h)
        }
        c.beginPath()
        c.moveTo(left, h)
        c.lineTo(right, h)
        c.lineTo((right + left) / 2, h - lift)
        c.fillStyle = ink
        c.fill()
        if (goal) {
          c.beginPath()
          c.moveTo(left, level(a) * h)
          c.lineTo(right, level(b) * h)
          c.lineWidth = d * 0.026
          c.strokeStyle = ink
          c.stroke()
          c.lineWidth = d * 0.016
          c.strokeStyle = '#ffdb54'
          c.stroke()
        }
      }
      if (start != null)
        marker(station(start) * w + ((start === a ? 1 : -1) * collapse) / 2, level(start) * h, d * 0.034)
      if (progress) {
        marker(left, level(a) * h, d * 0.031)
        marker(right, level(b) * h, d * 0.031)
      }
      c.fillStyle = ink
      c.textAlign = 'center'
      c.lineWidth = d * 0.011
      c.strokeStyle = paper
      c.lineJoin = 'round'
      c.font = `800 ${Math.min(w * 0.036, d * 0.038)}px Manrope, sans-serif`
      for (const [i, name] of stops.entries()) {
        if (p > 0 && i > a && i < b) continue
        const x = station(i) * w + ((i <= a ? 1 : -1) * collapse) / 2
        const side = p && i === a ? -1 : p && i === b ? 1 : 0
        const u = x + side * p * d * 0.033
        const v = level(i) * h + ((side ? side < 0 : i % 2) ? -0.084 : 0.113) * d
        c.strokeText(name, u, v)
        c.fillText(name, u, v)
      }
      // Train runs on the same projected track, bypassing collapsed stops.
      if (candidate == null && progress === goal) {
        // Each ordinary segment costs four minutes. A fold is a one-minute transfer.
        const length = 6 - saving() / 4
        distance = (distance + dt * 0.76) % (length + 0.8)
        const position = Math.min(distance, length)
        if (goal && position >= a && position < a + 0.25) {
          const f = (position - a) * 4
          marker(left + f * middle, (level(a) * (1 - f) + level(b) * f) * h, d * 0.026)
        } else {
          const pos = position + (goal && position >= a + 0.25 ? saving() / 4 : 0)
          const i = Math.min(5, Math.floor(pos)),
            fraction = pos - i
          const y = level(i) + (level(i + 1) - level(i)) * Math.min(1, Math.max(0, (fraction - 0.235) / 0.53))
          const x = station(pos) * w + (goal ? ((pos >= b ? -1 : 1) * collapse) / 2 : 0)
          marker(x, y * h, d * 0.026)
        }
      }
      c.restore()
      c.fillStyle = paper
      c.textAlign = 'left'
      c.font = `${Math.max(11, Math.min(d * 0.04, w * 0.025))}px Plex, monospace`
      c.fillText('M  /  07     BAY — PIER', W * 0.035, H * 0.065)
      c.textAlign = 'right'
      c.fillStyle = '#ffdb54'
      c.fillText(`${24 - saving()} MIN`, W * 0.965, H * 0.065)
    },
  }
}
