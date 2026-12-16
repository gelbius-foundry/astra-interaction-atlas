const { cos, sin, PI } = Math
const goldenAngle = PI * (3 - Math.sqrt(5))
export default function bloom({ canvas, desk, invalidate }) {
  desk.innerHTML = `<output></output><button>Tap a beat</button><button>Start fresh</button>
    <select aria-label="Species"><option>Camellia</option><option>Iris</option><option>Marigold</option></select>`
  const [status, tap, reset, species] = desk.children
  const beats = Array.from({ length: 29 }, (_, i) => 0.55 + 0.4 * cos(i * 1.49))
  const c = canvas.getContext('2d')
  const plate = document.createElement('canvas')
  const g = plate.getContext('2d')
  let last = 0,
    changed = true
  function refresh() {
    changed = true
    invalidate()
  }
  function grow() {
    const now = performance.now()
    if (beats.length === 64) beats.shift()
    beats.push(last ? Math.min(1, (now - last) / 1250) : 0.72)
    last = now
    refresh()
  }
  tap.onclick = grow
  reset.onclick = () => {
    last = 0
    beats.length = 0
    refresh()
  }
  species.onchange = refresh
  function sketch() {
    status.value = `${beats.length} petal${beats.length === 1 ? '' : 's'}`
    const d = (plate.width = plate.height = Math.round(Math.min(canvas.width, canvas.height * 0.995)))
    g.translate(d / 2, d / 2)
    g.scale(d / 1000, d / 1000)
    const hue = [330, 248, 9][species.selectedIndex]
    const glow = g.createRadialGradient(0, 0, 1, 0, 0, 485)
    glow.addColorStop(0, `hsl(${hue},90%,21%)`)
    glow.addColorStop(1, '#00000000')
    g.fillStyle = glow
    g.fillRect(-500, -500, 1000, 1000)
    for (let i = 0; i < beats.length; i++) {
      const k = beats[i]
      const len = (216 + 228 * k) * (0.98 - 0.42 * (i / beats.length) ** 2)
      const width = len * (species.selectedIndex === 1 ? 0.22 : 0.33)
      const tilt = sin(i * 7.2) * len * 0.15
      const tone = hue + 28 * k + 12 * sin(i)
      g.save()
      g.rotate(i * goldenAngle + k * 0.32)
      const petal = g.createLinearGradient(0, -30, 0, -len)
      petal.addColorStop(0, '#140620')
      petal.addColorStop(0.7, `hsla(${tone},83%,48%,.62)`)
      petal.addColorStop(1, `hsla(${tone + 9},98%,75%,.54)`)
      g.fillStyle = petal
      g.beginPath()
      g.moveTo(0, 0)
      for (const sign of [1, -1]) {
        const points = [
          [0, 0],
          [sign * width * 0.36, -len * 0.31],
          [tilt + sign * width * 1.6, -len * 0.93],
          [tilt, -len],
        ]
        if (sign < 0) points.reverse()
        g.bezierCurveTo(...points.slice(1).flat())
      }
      g.fill()
      g.globalCompositeOperation = 'lighter'
      g.lineWidth = 0.87
      for (let j = -90; j <= 90; j++) {
        const f = j / 90
        const curve = width * f
        g.strokeStyle = `hsla(${tone + f * 19},100%,80%,${0.09 + 0.05 * sin(j * 13 + i) + 0.32 * f ** 10})`
        g.beginPath()
        g.moveTo(0, 0)
        g.bezierCurveTo(
          curve * 0.36,
          -len * 0.31,
          tilt + curve * 1.6,
          -len * 0.93,
          tilt,
          -len + sin(f * 12) * 3,
        )
        g.stroke()
      }
      g.restore()
    }
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 470; i++) {
      const angle = i * goldenAngle
      const r = Math.sqrt(i) * (beats.length ? 3.7 : 1.65) * (1 + 0.13 * sin(27 * i))
      g.fillStyle = `hsla(${19 + 25 * cos(i)},98%,68%,${0.75 + 0.21 * sin(i)})`
      g.beginPath()
      g.arc(r * cos(angle), r * sin(angle), 1.5 + 1.25 * sin(i * 1.74), 0, PI * 2)
      g.fill()
    }
  }
  return {
    fps: 24,
    resize: refresh,
    input(kind) {
      if (kind === 'down') grow()
    },
    draw(t) {
      if (changed) {
        sketch()
        changed = false
      }
      const { width: w, height: h } = canvas
      c.fillStyle = '#000'
      c.fillRect(0, 0, w, h)
      c.save()
      c.translate(w / 2, h / 2)
      c.rotate(0.06 * sin(0.42 * t))
      const size = plate.width * (1 + 0.02 * sin(t * 1.6))
      c.drawImage(plate, -size / 2, -size / 2, size, size)
      c.fillStyle = '#ffcc79'
      for (let i = 0; i < 300; i++) {
        const r = size * (0.12 + 0.39 * (0.5 + 0.5 * sin(i * 3.91)))
        const a = i * goldenAngle + 0.04 * t
        c.globalAlpha = 0.46 + 0.44 * sin(t * 1.5 + i * 3)
        c.fillRect(cos(a) * r, sin(a) * r, 1.9, 1.9)
      }
      c.restore()
    },
  }
}
