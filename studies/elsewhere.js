import { paintWorld, orbs } from './worlds.js'

const names = ['Rings of Io', 'Bamboo sea', 'Glass reef', 'The citadel']
// Each world has two doors. Store which door was taken, not just the
// destination, so reversing a zoom emerges from exactly the same opening.
const paths = [
  [1, 2],
  [3, 2],
  [0, 3],
  [2, 0],
]

export default function elsewhere({ canvas, desk, invalidate, motion, setPath }) {
  desk.innerHTML = `<button>Step back</button><output></output><button>Enter sun</button><button>Enter moon</button>`
  const [back, label, sun, moon] = desk.children
  const c = canvas.getContext('2d')
  const contacts = new Map(),
    history = [],
    cache = new Map()
  let world = 0,
    selected = 0,
    animation,
    pinch,
    anchor,
    amount = 0,
    locked = false

  // The leading digit identifies the oldest retained scene. The rest are
  // choices, so even a route with loops is reversible after sharing/reload.
  function path() {
    const root = history[0]?.world ?? world
    if (!history.length && !root) return ''
    return root + history.map(({ door }) => (door ? 'm' : 's')).join('')
  }
  function restorePath(code) {
    if (code === path()) return
    const previous = path() || '0'
    const from = world
    const last = history.at(-1)
    const route = /^[0-3][sm]{0,64}$/.test(code) ? code : '0'
    world = Number(route[0])
    history.length = 0
    for (const choice of route.slice(1)) {
      const door = choice === 'm' ? 1 : 0
      history.push({ world, door })
      world = paths[world][door]
    }
    const reverse = previous.slice(0, -1) === route
    const forward = route.slice(0, -1) === previous
    animation = null
    if (canvas.width === cache.get(from)?.width && motion() && (reverse || forward)) {
      const door = reverse ? last.door : history.at(-1).door
      animation = { from, door, reverse, start: performance.now(), progress: 0 }
    }
    amount = selected = 0
    sync()
  }
  function sync() {
    back.disabled = !history.length
    label.value = `${names[world]} · ${history.length} ${history.length === 1 ? 'step' : 'steps'}`
    sun.title = names[paths[world][0]]
    moon.title = names[paths[world][1]]
    invalidate()
  }
  function plate(id) {
    if (!cache.has(id)) cache.set(id, paintWorld(canvas.width, canvas.height, id))
    return cache.get(id)
  }
  function closest(x, y) {
    const [a, b] = orbs(canvas.width, canvas.height, world)
    const distance = ([u, v, r]) => Math.hypot(x * canvas.width - u, y * canvas.height - v) - r
    return distance(a) < distance(b) ? 0 : 1
  }
  function travel(door, reverse = false, progress = 0) {
    if (reverse && !history.length) return
    const from = world
    if (reverse) {
      const last = history.pop()
      world = last.world
      door = last.door
    } else {
      if (history.length === 64) history.shift()
      history.push({ world, door })
      world = paths[from][door]
    }
    plate(world)
    animation = motion() ? { from, door, reverse, start: performance.now(), progress } : null
    amount = selected = 0
    setPath(path())
    sync()
  }
  back.onclick = () => travel(0, true)
  sun.onclick = () => travel(0)
  moon.onclick = () => travel(1)
  // Keep browser zoom and page scrolling outside the focused instrument.
  let lastWheel = -Infinity
  canvas.onwheel = (e) => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      document.activeElement !== canvas ||
      !document.body.classList.contains('open')
    )
      return
    const gap = e.timeStamp - lastWheel
    lastWheel = e.timeStamp
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
    e.preventDefault()
    if (gap < 240 || animation || contacts.size) return
    travel(closest(e.offsetX / canvas.clientWidth, e.offsetY / canvas.clientHeight), e.deltaY > 0)
  }
  sync()

  function zoom(outer, inner, door, p) {
    const { width: w, height: h } = canvas
    const [x, y, r] = orbs(w, h, outer)[door]
    const size = Math.hypot(w, h) * 0.55
    const k = Math.pow(size / r, p)
    const cx = x + (w / 2 - x) * p,
      cy = y + (h / 2 - y) * p
    c.drawImage(plate(outer), cx - x * k, cy - y * k, w * k, h * k)
    c.save()
    c.beginPath()
    c.arc(cx, cy, r * k, 0, Math.PI * 2)
    c.clip()
    const scale = 0.38 + 0.62 * p
    c.globalAlpha = Math.min(1, p * 5)
    // Fill the aperture even on very wide screens where the scaled child
    // would otherwise expose a straight horizontal edge during the zoom.
    const iw = Math.max(w * scale, Math.min(2 * r * k, w + 2 * Math.abs(cx - w / 2)))
    const ih = Math.max(h * scale, Math.min(2 * r * k, h + 2 * Math.abs(cy - h / 2)))
    c.drawImage(plate(inner), cx - iw / 2, cy - ih / 2, iw, ih)
    c.restore()
  }
  function span() {
    const [[x, y], [u, v]] = [...contacts.values()]
    return Math.hypot((u - x) * canvas.width, (v - y) * canvas.height)
  }
  return {
    fps: 30,
    path,
    restorePath,
    resize() {
      cache.clear()
    },
    stop() {
      animation = null
      invalidate()
    },
    key(key) {
      if (key === 'ArrowDown') back.click()
      else if (key === 'ArrowRight' || key === 'ArrowLeft') selected = 1 - selected
      else travel(selected)
    },
    input(kind, x, y, id) {
      if (kind === 'down') {
        contacts.set(id, [x, y])
        if (contacts.size === 1) {
          selected = closest(x, y)
          anchor = y
          locked = false
          animation = null
        } else {
          pinch = span()
          const [[x1, y1], [x2, y2]] = [...contacts.values()]
          selected = closest((x1 + x2) / 2, (y1 + y2) / 2)
        }
        amount = 0
      } else if (kind === 'move' && !locked) {
        contacts.set(id, [x, y])
        const delta =
          contacts.size === 2
            ? ((span() - pinch) / Math.min(canvas.width, canvas.height)) * 2
            : (anchor - y) * 1.9
        amount = Math.max(history.length ? -1 : 0, Math.min(1, delta))
      } else if (kind === 'up' || kind === 'cancel') {
        if (!locked && kind === 'up') {
          if (Math.abs(amount) > 0.19) travel(selected, amount < 0, Math.abs(amount))
          else if (contacts.size === 1 && Math.abs(y - anchor) < 0.045) travel(selected)
        }
        amount = 0
        contacts.delete(id)
        locked = true
      }
    },
    draw(t) {
      if (animation) {
        const { from, door, reverse, start, progress } = animation
        const u = Math.min(1, (performance.now() - start) / 880)
        const p = progress + (1 - progress) * u * u * (3 - 2 * u)
        if (u < 1) return reverse ? zoom(world, from, door, 1 - p) : zoom(from, world, door, p)
        animation = null
      }
      if (amount > 0) return zoom(world, paths[world][selected], selected, amount)
      if (amount < 0) {
        const last = history.at(-1)
        return zoom(last.world, world, last.door, 1 + amount)
      }
      c.drawImage(plate(world), 0, 0)
      const d = Math.min(canvas.width, canvas.height)
      orbs(canvas.width, canvas.height, world).forEach(([x, y, r], i) => {
        const s = Math.max(10, d * 0.028)
        c.save()
        c.translate(x, y)
        c.strokeStyle = '#fffbee'
        c.lineWidth = Math.max(1.4, d * 0.002)
        c.beginPath()
        c.arc(0, 0, r + d * (0.018 + 0.007 * Math.sin(t * 2)), 0, Math.PI * 2)
        c.globalAlpha = i === selected ? 0.83 : 0.4
        c.stroke()
        c.globalAlpha = 1
        c.beginPath()
        c.arc(0, 0, s, 0, Math.PI * 2)
        c.fillStyle = '#110e27ac'
        c.fill()
        c.stroke()
        c.beginPath()
        c.moveTo(-s / 2, 0)
        c.lineTo(s / 2, 0)
        c.moveTo(0, -s / 2)
        c.lineTo(0, s / 2)
        c.stroke()
        c.restore()
      })
    },
  }
}
