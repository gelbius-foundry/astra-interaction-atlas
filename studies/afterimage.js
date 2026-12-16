export default function afterimage({canvas,desk,invalidate,resume}) {
  desk.innerHTML = `<button>Freeze</button>
    <input type="range" min="0" max="14" value="0" aria-label="Film frame">
    <output></output><select aria-label="Ink"><option>Vermilion</option><option>Cobalt</option><option>Newsprint</option></select>`
  const [toggle, scrub, status, ink] = desk.children
  const palettes = [['#ff4a23','#180e0c','#ffdab3'],['#1c33ef','#fffbed','#11112a'],['#dedccf','#1b1a18','#ee3823']]
  const c = canvas.getContext('2d')
  const sheet = new Image()
  const layers = ['canvas','canvas'].map(el => document.createElement(el))
  function tint() {
    if (!sheet.naturalWidth) return
    layers.forEach((layer,i)=>{
      layer.width = sheet.width
      layer.height = sheet.height
      const ctx = layer.getContext('2d')
      ctx.drawImage(sheet,0,0)
      const pixels = ctx.getImageData(0,0,layer.width,layer.height)
      const color = parseInt(palettes[ink.selectedIndex][i+1].slice(1),16)
      const d = pixels.data
      for(let j=0;j<d.length;j+=4){
        d[j+3] = Math.min(255,(d[j]/255)**.78*310)
        d[j] = color>>16
        d[j+1] = (color>>8)&255
        d[j+2] = color&255
      }
      ctx.putImageData(pixels,0,0)
    })
    invalidate()
  }
  sheet.onload = tint
  sheet.src = 'assets/gallop.png'
  ink.onchange = tint
  let frame = 2, count = 4, held = false, prev = 0
  function hold(value) {
    held = value
    toggle.textContent = value ? 'Run film' : 'Freeze'
    invalidate()
  }
  toggle.onclick = () => { if(held) resume(); hold(!held) }
  scrub.oninput = () => { frame = Number(scrub.value); hold(true) }
  return {
    fps: 18,
    input(kind,x,y) {
      if (kind === 'up') return
      frame = x*14
      count = Math.round((1-y)*7)
      hold(true)
    },
    draw(t) {
      if(!held) frame = (frame + (t-prev)*9)%15
      prev = t
      const n = Math.floor(frame)
      status.value = `Frame ${String(n+1).padStart(2,'0')} / 15`
      scrub.value = n
      const {width:w,height:h} = canvas
      const [paper, color] = palettes[ink.selectedIndex]
      c.fillStyle = paper
      c.fillRect(0,0,w,h)
      if (!layers[0].width || !sheet.naturalWidth) return
      const size = Math.min(w*.88,h*1.4)
      const cy = h*.52
      const shift = size*.035
      for(let i=count;i>=0;i--){
        c.globalAlpha = i===0 ? 1 : .58*(1-i/(count+1))+.13
        c.drawImage(layers[+!!i], (n+15-i)%15*300,0,300,180,
          (w-size)*.5 + shift*(count*.42-i),cy-size*.3,size,size*.6)
      }
      c.globalAlpha=1
      c.fillStyle = color
      for(let i=0;i<75;i++) {
        c.globalAlpha=i%5===0 ? .85 : .38
        c.fillRect(w*(.06+.88*i/74),h*.905,w*.0014,h*(i%5===0?.024:.009))
      }
      c.globalAlpha=1
      c.fillRect(w*(.06+.88*n*5/74)-3,h*.88,7,h*.06)
      // Fine horizontal lines mimic the tooth of a print.
      c.globalAlpha=.095
      for(let y=0;y<h;y+=4) c.fillRect(0,y,w,1)
      c.globalAlpha=1
    },
  }
}
