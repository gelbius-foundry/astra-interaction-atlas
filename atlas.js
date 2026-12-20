import loom from './studies/phase-loom.js'
import horse from './studies/afterimage.js'
import tide from './studies/tidal-memory.js'
import press from './studies/glyph-press.js'
import bloom from './studies/night-bloom.js'
import elsewhere from './studies/elsewhere.js'
import fold from './studies/fold-city.js'
import koi from './studies/koi-duet.js'

const studies = [
  {
    title: 'Phase Loom',
    genre: 'Sound & motion',
    color: '#7cdfff',
    create: loom,
    copy: 'A musical instrument woven from light. Drag through the threads to bend sound and form.',
    hint: 'Drag to play',
    guide: 'Drag sideways for pitch, up for brightness. Loop your last gesture to keep it playing.',
  },
  {
    title: 'Afterimage',
    genre: 'Time & motion',
    color: '#ff815f',
    create: horse,
    copy: 'A darkroom for motion. Scrub a gallop back and forth to expose several moments at once.',
    hint: 'Drag to scrub',
    guide: 'Scrub across time. Move up to leave a longer trail, then release to freeze your exposure.',
  },
  {
    title: 'Tidal Memory',
    genre: 'Light & landscape',
    color: '#ffc396',
    create: tide,
    copy: 'A landscape with a memory. Move the sun to turn the tide and watch your marks resurface.',
    hint: 'Drag the sky or water',
    guide: 'Draw on the water, then drag the sky sideways. Each mark reappears at the tide that made it.',
  },
  {
    title: 'Glyph Press',
    genre: 'Kinetic type',
    color: '#d9ff68',
    create: press,
    copy: 'A printing press powered by gravity. Pull letters out of shape and pin the tension in place.',
    hint: 'Drag to stretch',
    guide: 'Drag the type to anchor a stretch. Layer up to eight pulls, then save your poster.',
  },
  {
    title: 'Night Bloom',
    genre: 'Rhythm & growth',
    color: '#ff9bbe',
    create: bloom,
    copy: 'A botanical portrait of your rhythm. Each tap grows a petal shaped by the pause before it.',
    hint: 'Tap to grow',
    guide: 'Tap or press Space in rhythm. Longer pauses grow longer petals. Start fresh for a blank seed.',
  },
  {
    title: 'Elsewhere',
    genre: 'Spatial browsing',
    color: '#ffab6d',
    create: elsewhere,
    copy: 'A story without pages. Travel through a sun or a moon to find another world inside it.',
    hint: 'Tap a world or spread two fingers',
    guide:
      'Tap an orb or spread two fingers to enter. Pinch inward to go back. Share the URL to pass on your route.',
    framed: true,
    multi: true,
  },
  {
    title: 'Fold City',
    genre: 'Paper navigation',
    color: '#ffd663',
    create: fold,
    copy: 'What if you could fold a commute in half? Bring two stations together and ride the shortcut.',
    hint: 'Drag between stations',
    guide:
      'Drag from one stop to another, or tap two stops. The hidden track drops out of your journey. Try a different fold.',
    framed: true,
  },
  {
    title: 'Koi Duet',
    genre: 'Shared gestures',
    color: '#76ebce',
    create: koi,
    copy: 'Two fish, one pond. Paint with both hands, or open a second window and draw across the glass.',
    hint: 'Drag with one or two fingers',
    guide:
      'Drag to steer both koi. Use two fingers or pair a second window to split control. Play the paths together.',
    framed: true,
    multi: true,
  },
]
const $ = (selector) => document.querySelector(selector)
const pad = (n) => String(n).padStart(2, '0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const stage = $('#stage'),
  desk = $('#desk'),
  rail = $('#rail'),
  dialog = $('dialog')
const saveButton = document.createElement('button')
saveButton.textContent = 'Save PNG'
let index,
  open,
  current,
  paused = reduced,
  dirty,
  time = 0,
  last = 0

$('.row h2 span').textContent = pad(studies.length)
for (const [i, s] of studies.entries()) {
  s.slug = s.title.toLowerCase().replace(' ', '-')
  const link = document.createElement('a')
  link.href = '#' + s.slug
  if (i >= 5) link.className = 'new'
  link.innerHTML = `<span class="thumb"><img src="assets/${s.slug}.jpg" alt=""></span><span class="num">${pad(i + 1)}</span>${s.title}`
  rail.append(link)
}

function updateMotion() {
  const stopped = paused || current?.frozen
  const text = stopped ? 'Resume motion' : 'Pause motion'
  $('#motion').setAttribute('aria-label', text)
  $('#motion').title = text
  $('#motion use').setAttribute('href', stopped ? '#play' : '#pause')
  if (paused) current?.stop?.()
}
function selection() {
  const [mode, slug] = location.hash.slice(1).split('/')
  const expanded = mode === 'study'
  return [
    Math.max(
      0,
      studies.findIndex((s) => s.slug === (expanded ? slug : mode)),
    ),
    expanded,
  ]
}
function step(delta) {
  // The hash changes synchronously, but hashchange may trail rapid key presses.
  const [selected, expanded] = selection()
  const study = studies[(selected + delta + studies.length) % studies.length]
  location.hash = (expanded ? 'study/' : '') + study.slug
}
$('#motion').onclick = () => {
  paused = current?.frozen ? false : !paused
  if (!paused) current.resume?.()
  updateMotion()
}
$('#prev').onclick = () => step(-1)
$('#next').onclick = () => step(1)
$('#about').onclick = () => {
  current.stop?.()
  dialog.showModal()
}
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
function invalidate() {
  dirty = true
}

function route() {
  const prev = index
  const wasOpen = open
  ;[index, open] = selection()
  const s = studies[index]
  const path = location.hash.split('/')[2] || ''
  if (prev === index && wasOpen && open && current.restorePath) {
    current.restorePath(path)
    return
  }
  document.body.classList.toggle('open', open)
  document.body.classList.toggle('framed', !!s.framed)
  document.body.dataset.art = s.slug
  document.documentElement.style.setProperty('--accent', s.color)
  document.title = `${s.title} — Astra Interaction Atlas`
  $('.intro')
    .getAnimations()
    .forEach((a) => a.cancel())
  $('#number').textContent = 'Study ' + pad(index + 1)
  $('#genre').textContent = s.genre
  $('h1').textContent = s.title
  $('#copy').textContent = open ? s.guide : s.copy
  $('.hint span').textContent = s.hint
  $('.enter').href = '#study/' + s.slug
  $('#back').href = '#' + s.slug
  if (!reduced)
    $('.intro').animate(
      [
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 350 },
    )
  for (const [i, a] of [...rail.children].entries()) {
    if (i === index) a.setAttribute('aria-current', 'true')
    else a.removeAttribute('aria-current')
  }
  if (!open) {
    const card = rail.children[index]
    rail.scrollTo({
      left: card.offsetLeft - rail.offsetLeft - (rail.clientWidth - card.clientWidth) / 2,
      behavior: reduced ? 'instant' : 'smooth',
    })
  }
  if (prev !== index) {
    current?.dispose?.()
    desk.replaceChildren()
    const canvas = document.createElement('canvas')
    canvas.tabIndex = 0
    canvas.setAttribute('aria-label', s.title + '. ' + s.guide + ' Use arrow keys and Space while focused.')
    stage.replaceChildren(canvas)
    current = s.create({
      canvas,
      desk,
      invalidate,
      updateMotion,
      motion: () => !paused && !dialog.open,
      setPath(path) {
        const hash = '#study/' + s.slug + (path ? '/' + path : '')
        $('.enter').href = hash
        if (open && location.hash !== hash) history.pushState(null, '', hash)
      },
      resume() {
        paused = false
        updateMotion()
      },
    })
    desk.append(saveButton)
    bindPointer(canvas, s.multi)
    time = 0
  } else current.stop?.()
  if (open) current.restorePath?.(path)
  else if (current.path?.()) $('.enter').href += '/' + current.path()
  updateMotion()
  resize()
  if (open) stage.firstChild.focus({ preventScroll: true })
  else stage.firstChild.blur()
}

function resize() {
  const canvas = stage.firstChild
  const w = stage.clientWidth,
    h = stage.clientHeight
  const dpr = Math.min(devicePixelRatio * 1.25, 2, 2100 / Math.max(w, h))
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  current.resize?.()
  invalidate()
}

function bindPointer(canvas, multi) {
  const pointers = new Set()
  let x = 0.5,
    y = 0.5
  function send(event, kind) {
    const r = canvas.getBoundingClientRect()
    x = Math.min(1, Math.max(0, (event.clientX - r.left) / r.width))
    y = Math.min(1, Math.max(0, (event.clientY - r.top) / r.height))
    current.input(kind, x, y, event.pointerId)
    invalidate()
  }
  canvas.onpointerdown = (e) => {
    if (pointers.size >= (multi ? 2 : 1) || e.button !== 0) return
    pointers.add(e.pointerId)
    canvas.setPointerCapture(e.pointerId)
    send(e, 'down')
  }
  canvas.onpointermove = (e) => {
    if (pointers.has(e.pointerId)) send(e, 'move')
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (pointers.delete(e.pointerId)) {
      send(e, e.type === 'pointercancel' && multi ? 'cancel' : 'up')
    }
  }
  canvas.onkeydown = (e) => {
    if (!open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return
    if (e.key !== ' ' && !e.key.startsWith('Arrow')) return
    e.preventDefault()
    e.stopPropagation()
    if (current.key) {
      current.key(e.key)
      invalidate()
      return
    }
    if (!e.repeat) current.input('down', x, y)
    x = Math.min(0.99, Math.max(0.01, x + 0.055 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft'))))
    y = Math.min(0.99, Math.max(0.01, y + 0.055 * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp'))))
    current.input('move', x, y)
    invalidate()
  }
  canvas.onkeyup = (e) => {
    if (current.key) return
    if (!open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return
    if (e.key === ' ' || e.key.startsWith('Arrow')) {
      current.input('up', x, y)
      invalidate()
    }
  }
  canvas.onblur = () => {
    if (!pointers.size) current.release?.()
  }
}
saveButton.onclick = () => {
  const a = document.createElement('a')
  a.download = studies[index].slug + '.png'
  a.href = stage.firstChild.toDataURL()
  a.click()
}
window.onkeydown = (e) => {
  if (dialog.open || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input, select')) return
  if (e.key === 'Escape' && open) $('#back').click()
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'Enter' && !open && !e.target.closest('a,button')) $('.enter').click()
}
function frame(now) {
  requestAnimationFrame(frame)
  if (!dirty && (paused || current.frozen || dialog.open || now - last < 1000 / (current.fps || 40))) return
  if (!paused && !dialog.open) time += Math.min(60, now - last) / 1000
  last = now
  dirty = false
  current.draw(time)
}
window.onhashchange = route
document.onvisibilitychange = () => {
  if (document.hidden) current.stop?.()
}
route()
new ResizeObserver(resize).observe(stage)
requestAnimationFrame(frame)
