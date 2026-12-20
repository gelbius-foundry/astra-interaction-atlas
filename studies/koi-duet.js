const { cos, sin, PI } = Math
const tau = 2 * PI
const colors = ['#ff8045', '#9feee3']
const names = ['Amber', 'Jade']

// Each koi has a curved spine. Fins, scales and markings are drawn in its
// local coordinates, so they bend with the body instead of rotating as a stamp.
function fish(c, index, t, angle, size) {
  c.save()
  c.rotate(angle)
  c.scale(size / 100, size / 100)
  const pearl = index ? '#a7efe0' : '#fff0d6',
    paint = index ? '#08717a' : '#fa4416'
  const bend = (x) => sin(x * 0.054 - t * 3.2) * x * x * 0.002 - 0.08 * x
  const width = (x) => Math.sqrt(Math.max(0, 1 - ((x - 41) / 59) ** 2)) * (22 - x * 0.18)
  const at = (x, y = 0) => [-x, bend(x) + y]
  function path(points, fill, stroke, weight = 1) {
    c.beginPath()
    for (const p of points) c.lineTo(...p)
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.lineWidth = weight
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function fin(x, y, length, spread, start) {
    c.save()
    c.translate(...at(x, y))
    c.rotate(start)
    const points = []
    for (let i = 0; i <= 38; i++) {
      const a = i / 38
      const l = length * (1 - 0.33 * sin(a * PI) + 0.04 * sin(a * 21))
      const z = (a - 0.5) * spread
      const p = [-l * cos(z), l * sin(z) + length * 0.16 * sin(t * 3 + a)]
      points.push(p)
      path([[0, 0], [-l * 0.36, p[1] * 0.52], p], null, pearl + '90', 0.42)
    }
    path([[0, 0], ...points], pearl + '46', pearl + '70', 0.6)
    c.restore()
  }
  fin(85, 0, 62, 1.04, -Math.atan((bend(86) - bend(84)) / 2) * 0.7)
  for (const side of [-1, 1]) {
    fin(42, side * 9, 27, 0.73, -side * 0.63)
    fin(12, side * 13, 33, 0.92, -side * (1 + 0.14 * sin(t * 4)))
  }
  const outline = []
  for (let x = -18; x <= 100; x++) outline.push(at(x, width(x)))
  for (let x = 100; x >= -18; x--) outline.push(at(x, -width(x)))
  c.save()
  c.shadowColor = '#000b'
  c.shadowBlur = size * 0.12
  c.shadowOffsetY = size * 0.08
  path(outline, pearl)
  c.shadowColor = 'transparent'
  c.clip()
  for (const [x, y, r] of [
    [-4, 0, 10],
    [18, 11, 13],
    [34, -8, 15],
    [49, 4, 11],
    [67, -4, 9],
    [79, 2, 6],
  ]) {
    const points = []
    for (let i = 0; i <= 60; i++) {
      const a = (tau * i) / 60,
        k = r * (1 + 0.12 * sin(a * 5 + x) + 0.08 * sin(a * 8))
      points.push(at(x + k * cos(a), y + k * sin(a)))
    }
    path(points, paint)
  }
  for (let i = 0; i < 17; i++) {
    const x = 11 + i * 4.3
    for (let j = -5; j <= 5; j++) {
      const y = (j + (i % 2) / 2) * 4
      path([at(x, y - 2), at(x + 1.8, y), at(x, y + 2)], null, '#87664a66', 0.48)
      path([at(x + 0.7, y - 2), at(x + 2.5, y), at(x + 0.7, y + 2)], null, '#fffff79e', 0.48)
    }
  }
  const shade = c.createLinearGradient(0, -21, 0, 21)
  shade.addColorStop(0, '#07192091')
  shade.addColorStop(0.48, '#ffffe824')
  shade.addColorStop(1, '#151b3194')
  c.fillStyle = shade
  c.fillRect(-110, -44, 140, 88)
  c.restore()
  for (const side of [-1, 1]) {
    const [x, y] = at(-6, side * 10)
    c.beginPath()
    c.arc(x, y, 2.4, 0, tau)
    c.fillStyle = '#1b1c27'
    c.fill()
    c.beginPath()
    c.arc(x + 0.6, y - 0.6, 0.8, 0, tau)
    c.fillStyle = '#fff'
    c.fill()
    path([at(-13, side * 5), at(-20, side * 9), at(-22, side * 15)], null, pearl, 0.6)
  }
  c.restore()
}

function pond(w, h) {
  const bg = document.createElement('canvas')
  bg.width = w
  bg.height = h
  const c = bg.getContext('2d')
  const wash = c.createRadialGradient(w * 0.48, h * 0.45, 1, w * 0.48, h * 0.45, w * 0.78)
  wash.addColorStop(0, '#135058')
  wash.addColorStop(0.53, '#062c32')
  wash.addColorStop(1, '#030e16')
  c.fillStyle = wash
  c.fillRect(0, 0, w, h)
  let seed = 7543
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 1100; i++) {
    const x = rand() * w,
      y = rand() * h
    c.strokeStyle = i % 4 ? '#88dfcf0b' : '#020b1b11'
    c.beginPath()
    for (let j = 0; j < 90; j++) {
      const u = x + j * w * 0.002
      c.lineTo(u, y + sin((u / w) * 10 + (y / h) * 4) * h * 0.08)
    }
    c.stroke()
  }
  for (let i = 0; i < 850; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = ((0.5 + rand() ** 12 * 5) * Math.min(w, h)) / 520
    c.fillStyle = i % 3 ? '#ffdb897a' : '#d9ffff55'
    c.beginPath()
    c.ellipse(x, y, r * 1.3, r * 0.55, rand() * PI, 0, tau)
    c.fill()
  }
  return bg
}

// Travel by distance, not pointer event count. The two trails have different
// lengths but meet their endpoints on the same beat, in either window.
function swimmer(path, phase) {
  const lengths = path.map(([x, y, start], i) =>
    !i || start ? 0 : Math.hypot(x - path[i - 1][0], y - path[i - 1][1]),
  )
  const total = lengths.reduce((sum, v) => sum + v, 0)
  if (!total) return
  let remaining = (total * (1 - cos(phase * tau))) / 2
  for (let i = 1; i < path.length; i++) {
    if (lengths[i] > 0 && remaining <= lengths[i]) {
      const f = remaining / lengths[i]
      const [x, y] = path[i - 1]
      const dx = path[i][0] - x,
        dy = path[i][1] - y
      return [x + dx * f, y + dy * f, Math.atan2(dy, dx) + (phase > 0.5 ? PI : 0)]
    }
    remaining -= lengths[i]
  }
}

export default function duet({ canvas, desk, invalidate, resume, motion }) {
  desk.innerHTML = `<button>Pair window</button><output></output><button disabled>Play duet</button><button>Clear trails</button>`
  const [pair, label, play, clear] = desk.children
  const c = canvas.getContext('2d')
  const contacts = new Map()
  const koi = [0, 1].map(() => ({ path: [], head: null, angle: 0 }))
  let bg,
    channel,
    role = 0,
    connected = false,
    timeout,
    epoch = 0,
    independent = false
  const room = new URL(location.href).searchParams.get('pond')
  const supported = typeof BroadcastChannel !== 'undefined'
  function send(data) {
    channel?.postMessage(data)
  }
  function playback(time) {
    epoch = time
    play.textContent = epoch ? 'Stop duet' : 'Play duet'
    play.setAttribute('aria-pressed', !!epoch)
    invalidate()
  }
  play.onclick = () => {
    if (!epoch) resume()
    playback(epoch ? 0 : Date.now())
    send({ kind: 'play', time: epoch })
  }
  function canPlay() {
    play.disabled = !koi.some((k) =>
      k.path.some(([x, y, begin], i) => i && !begin && (k.path[i - 1][0] !== x || k.path[i - 1][1] !== y)),
    )
  }
  function sync() {
    label.value = connected ? `${names[role]} · windows linked` : 'Solo · two fingers'
    pair.textContent = channel ? 'Unpair' : 'Pair window'
    invalidate()
  }
  function clearInk() {
    for (const k of koi) {
      k.path = []
      k.head = null
    }
    playback(0)
    canPlay()
  }
  function stroke(i, x, y, begin) {
    if (epoch) playback(0)
    const k = koi[i]
    if (k.head && !begin) {
      const dx = (x - k.head[0]) * canvas.width,
        dy = (y - k.head[1]) * canvas.height
      if (Math.hypot(dx, dy) > 1) k.angle = Math.atan2(dy, dx)
    }
    k.head = [x, y]
    k.path.push([x, y, begin])
    if (k.path.length > 600) k.path.shift()
    canPlay()
    invalidate()
  }
  function leave() {
    clearTimeout(timeout)
    send({ kind: 'leave' })
    channel?.close()
    channel = null
    role = 0
    connected = false
    contacts.clear()
    window.removeEventListener('pagehide', leave)
    sync()
  }
  function link(id, index) {
    role = index
    channel = new BroadcastChannel('astra-pond-' + id)
    window.addEventListener('pagehide', leave)
    channel.onmessage = ({ data }) => {
      if (data.kind === 'leave') {
        leave()
        return
      }
      if (data.kind === 'hello' || data.kind === 'welcome') {
        clearTimeout(timeout)
        if (data.kind === 'hello') send({ kind: 'welcome', koi, epoch })
        else {
          data.koi.forEach((value, i) => Object.assign(koi[i], value))
          canPlay()
          if (motion()) playback(data.epoch)
        }
        contacts.clear()
        connected = true
        sync()
      } else if (data.kind === 'clear') clearInk()
      else if (data.kind === 'play' && motion()) playback(data.time)
      else if (data.kind === 'stroke') stroke(1 - role, data.x, data.y, data.begin)
    }
    sync()
    label.value = 'Connecting…'
    if (role === 1) send({ kind: 'hello' })
    timeout = setTimeout(() => {
      leave()
      label.value = 'Pairing timed out · try again'
    }, 8000)
  }
  pair.onclick = () => {
    if (channel) return leave()
    const id = crypto.randomUUID()
    const url = new URL(location.href)
    url.searchParams.set('pond', id)
    url.hash = 'study/koi-duet'
    link(id, 0)
    const partner = window.open(url, '_blank', 'popup,width=820,height=720')
    if (!partner) {
      leave()
      label.value = 'Allow pop-ups or use two fingers'
    }
  }
  clear.onclick = () => {
    clearInk()
    send({ kind: 'clear' })
  }
  if (!supported || !crypto.randomUUID) pair.remove()
  sync()
  if (room && supported) {
    const url = new URL(location.href)
    url.searchParams.delete('pond')
    history.replaceState(null, '', url)
    link(room, 1)
  }
  return {
    fps: 32,
    dispose: leave,
    stop() {
      playback(0)
    },
    resize() {
      bg = null
    },
    input(kind, x, y, id) {
      if (kind === 'down') {
        if (connected && contacts.size) return
        independent = contacts.size > 0
        contacts.set(id, contacts.size ? 1 - contacts.values().next().value : role)
      }
      if (!contacts.has(id)) return
      if (kind === 'cancel' || kind === 'up') {
        contacts.delete(id)
        return
      }
      const i = contacts.get(id)
      const begin = kind === 'down'
      stroke(i, x, y, begin)
      if (connected) send({ kind: 'stroke', x, y, begin })
      else if (!independent) stroke(1 - i, 1 - x, 1 - y, begin)
    },
    draw(t) {
      const { width: w, height: h } = canvas,
        d = Math.min(w, h)
      if (!bg) bg = pond(w, h)
      c.drawImage(bg, 0, 0)
      c.lineCap = 'round'
      for (const [i, k] of koi.entries()) {
        const a = t * 0.43 + i * PI + 0.74
        const rx = Math.min(w * 0.26, d * 0.37),
          ry = Math.min(h * 0.25, d * 0.28)
        const point = (u) => [w / 2 + rx * cos(u), h / 2 + ry * sin(u)]
        const [u, v] = k.head ? [k.head[0] * w, k.head[1] * h] : point(a)
        const heading = k.head ? k.angle : Math.atan2(ry * cos(a), -rx * sin(a))
        const trail = k.head
          ? k.path.map(([u, v, start]) => [u * w, v * h, start])
          : Array.from({ length: 100 }, (_, j) => point(a - (99 - j) * 0.027))
        const pose = epoch && k.head ? swimmer(trail, ((Date.now() - epoch) % 6000) / 6000) : null
        const [x, y, direction] = pose || [u, v, heading]
        for (let j = 1; j < trail.length; j++) {
          const [u, v, breakHere] = trail[j]
          if (breakHere) continue
          const weight = j / trail.length
          c.beginPath()
          c.moveTo(trail[j - 1][0], trail[j - 1][1])
          c.lineTo(u, v)
          c.strokeStyle = colors[i]
          c.globalAlpha = 0.12 * weight
          c.lineWidth = d * 0.043
          c.stroke()
          c.globalAlpha = 0.9 * weight
          c.lineWidth = 1 + d * 0.007 * weight
          c.stroke()
        }
        c.globalAlpha = 1
        for (let j = 0; j < 5; j++) {
          const progress = (j / 5 + t * 0.23) % 1
          c.beginPath()
          c.arc(x, y, d * (0.04 + 0.22 * progress), 0, tau)
          c.strokeStyle = colors[i]
          c.globalAlpha = (1 - progress) * 0.52
          c.lineWidth = 1.2
          c.stroke()
        }
        c.globalAlpha = 1
        c.save()
        c.translate(x, y)
        fish(c, i, t + i * 1.37, direction, d * 0.292)
        c.restore()
      }
    },
  }
}
