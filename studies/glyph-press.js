// Backward mapping: sample the unmoved ink for every output pixel. A pull
// is a pair of separable Gaussian fields, so even sharp folds leave no gaps.
export default function press({ canvas, desk, invalidate }) {
  desk.innerHTML = `<input type="text" aria-label="Poster text" maxlength="8" value="WARP">
    <select aria-label="Paper"><option>Acid</option><option>Blush</option><option>Ivory</option></select>
    <button>Undo</button><button>Flatten</button>`
  const [word, paper, undo, reset] = desk.children
  const c = canvas.getContext('2d')
  const pulls = [
    [0.34, 0.26, 0.24, -0.19],
    [0.64, 0.73, -0.16, 0.21],
  ]
  let source,
    drag,
    changed = true,
    prev
  function refresh() {
    changed = true
    undo.disabled = reset.disabled = pulls.length === 0
    invalidate()
  }
  function typeset() {
    const { width: w, height: h } = canvas
    c.fillStyle = ['#cef84a', '#ff99bd', '#ede9d7'][paper.selectedIndex]
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#10110d'
    c.save()
    const text = word.value.toUpperCase().trim() || 'WARP'
    c.font = `${Math.round(h * 0.87)}px Anton, sans-serif`
    const bounds = c.measureText(text)
    const size = Math.min(w * 0.85, h * 1.67)
    const height = Math.min(h * 0.63, w * 0.62)
    c.translate((w - size) / 2, (h + height) / 2)
    c.scale(size / bounds.width, height / (bounds.actualBoundingBoxAscent || h))
    c.fillText(text, 0, 0)
    c.restore()
    source = c.getImageData(0, 0, w, h)
    refresh()
  }
  document.fonts.load('48px Anton').then(typeset)
  word.oninput = paper.onchange = typeset
  undo.onclick = () => {
    pulls.pop()
    refresh()
  }
  reset.onclick = () => {
    pulls.length = 0
    refresh()
  }
  function field(size, center, scale) {
    return Float32Array.from({ length: size }, (_, i) => Math.exp(-(((i / size - center) * scale) ** 2)))
  }
  return {
    resize() {
      source = null
      refresh()
    },
    input(kind, x, y) {
      if (kind === 'down') {
        if (pulls.length >= 8) pulls.shift()
        prev = [x, y]
        drag = [x, y, 0.055, -0.08]
        pulls.push(drag)
      } else if (kind === 'move' && drag) {
        drag[0] = x
        drag[1] = y
        drag[2] = x - prev[0]
        drag[3] = y - prev[1]
      } else drag = null
      refresh()
    },
    draw() {
      if (!source) typeset()
      if (!changed) return
      changed = false
      const { width: w, height: h } = canvas
      const pixels = new Uint32Array(source.data.buffer)
      const out = c.createImageData(w, h)
      const dst = new Uint32Array(out.data.buffer)
      const dx = new Float32Array(w * h),
        dy = new Float32Array(w * h)
      for (const [u, v, a, b] of pulls) {
        const xf = field(w, u, 5.3),
          yf = field(h, v, 3.15)
        for (let y = 0; y < h; y++) {
          if (yf[y] < 0.001) continue
          const row = y * w
          for (let x = 0; x < w; x++) {
            const d = xf[x] * yf[y]
            dx[row + x] += d * a * w
            dy[row + x] += d * b * h
          }
        }
      }
      for (let i = 0; i < dst.length; i++) {
        const x = (i % w) - Math.round(dx[i]),
          y = Math.floor(i / w) - Math.round(dy[i])
        dst[i] = x >= 0 && x < w && y >= 0 && y < h ? pixels[y * w + x] : pixels[0]
      }
      c.putImageData(out, 0, 0)
      c.fillStyle = '#10110d'
      for (const x of [0.05, 0.95])
        for (const y of [0.08, 0.92]) {
          c.fillRect(w * x - 1, h * y - 10, 2, 20)
          c.fillRect(w * x - 10, h * y - 1, 20, 2)
        }
    },
  }
}
