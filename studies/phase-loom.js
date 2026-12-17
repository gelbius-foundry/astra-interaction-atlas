// The displacement and chord both sample the same gesture, including on playback.
export default function loom({ canvas, desk, invalidate, resume }) {
  desk.innerHTML = `<select aria-label="Voice"><option>Glass</option><option>Reed</option><option>Chime</option></select>
    <button disabled>Loop gesture</button><output>Ready to play</output>`
  const [voice, loop, status] = desk.children
  const img = new Image()
  const paint = renderer(canvas, img)
  img.onload = invalidate
  img.src = 'assets/loom.webp'
  let audio,
    voices,
    volume,
    filter,
    start,
    notes = [],
    down = false,
    looping = false
  let point = [0.5, 0.5],
    energy = 0
  const chords = [
    [1, 1.5, 2, 3.01],
    [1, 1.25, 1.5, 2],
    [1, 2, 2.998, 4.02],
  ]

  function play(x, y) {
    point = [x, y]
    energy = 1
    if (!window.AudioContext) {
      status.value = 'Audio unavailable'
      return
    }
    if (!audio) {
      audio = new AudioContext()
      volume = audio.createGain()
      volume.gain.value = 0
      volume.connect(audio.destination)
      filter = audio.createBiquadFilter()
      filter.connect(volume)
      voices = chords[0].map(() => {
        const o = audio.createOscillator()
        o.connect(filter)
        o.start()
        return o
      })
    }
    if (audio.state === 'suspended') audio.resume()
    const freq = 82.41 * 2 ** (x * 2),
      at = audio.currentTime
    voices.forEach((o, i) => {
      o.type = voice.selectedIndex === 1 ? 'triangle' : 'sine'
      o.frequency.setTargetAtTime(freq * chords[voice.selectedIndex][i], at, 0.04)
    })
    volume.gain.setTargetAtTime(0.061, at, 0.035)
    filter.frequency.setTargetAtTime(230 + 3400 * (1 - y) ** 2, at, 0.04)
    status.value = `${Math.round(freq)} Hz`
  }
  function release() {
    down = false
    if (audio) volume.gain.setTargetAtTime(0, audio.currentTime, 0.14)
    if (notes.length) {
      status.value = 'Gesture saved'
      loop.disabled = false
    }
  }
  function stop() {
    looping = false
    loop.textContent = 'Loop gesture'
    loop.setAttribute('aria-pressed', false)
    release()
  }
  loop.onclick = () => {
    if (looping) return stop()
    start = performance.now()
    looping = true
    loop.setAttribute('aria-pressed', true)
    loop.textContent = 'Stop loop'
    resume()
    play(...notes[0])
  }
  return {
    input(kind, x, y) {
      if (kind === 'down') {
        stop()
        start = performance.now()
        notes = []
        loop.disabled = true
        down = true
      }
      if (!down) return
      if (notes.length < 4000) notes.push([x, y, performance.now() - start])
      if (kind === 'up') return release()
      play(x, y)
    },
    draw(t) {
      if (looping) {
        const elapsed = (performance.now() - start) % Math.max(400, notes.at(-1)[2])
        play(...(notes.find((n) => n[2] >= elapsed) || notes.at(-1)))
      }
      if (!down && !looping) energy *= 0.91
      if (img.naturalWidth) paint(t, point, energy)
    },
    stop,
    release() {
      if (down) release()
    },
    dispose() {
      audio?.close()
      paint.dispose?.()
    },
  }
}

function renderer(canvas, img) {
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, alpha: false, antialias: false })
  if (!gl) {
    const c = canvas.getContext('2d')
    return (t, [x, y], e) => {
      const w = Math.min(canvas.width, canvas.height * 1.31)
      c.fillStyle = '#000'
      c.fillRect(0, 0, canvas.width, canvas.height)
      c.save()
      c.translate(canvas.width * (0.5 + (x - 0.5) * e * 0.24), canvas.height * (0.48 + (y - 0.5) * e * 0.22))
      c.rotate(0.04 * Math.sin(t) + (x - 0.5) * e)
      c.drawImage(img, -w / 2, -w * 0.375, w, w * 0.75)
      c.restore()
    }
  }
  const program = gl.createProgram()
  function shader(type, source) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
    gl.deleteShader(s)
  }
  shader(
    gl.VERTEX_SHADER,
    `attribute vec2 p;
    void main(){gl_Position=vec4(p,0.,1.);}`,
  )
  shader(
    gl.FRAGMENT_SHADER,
    `precision highp float;
    uniform vec2 size, hand;
    uniform float t, energy;
    uniform sampler2D plate;
    float hash(vec2 p) { return fract(sin(dot(p,vec2(23.52,67.13)))*1754.327); }
    void main(){
      vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
      float w=min(size.x*1.045,size.y*1.31);
      vec2 p=(uv-vec2(.5,.49))*size/w;
      vec2 v=(uv-hand)*size/w;
      float pull=energy*exp(-7.*dot(v,v));
      float a=.04*sin(t*.47+7.*p.x)+.04*cos(t*.64+6.*p.y)+1.8*pull;
      vec2 q=p-.24*pull*(hand-.5);
      q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
      q+=.012*vec2(sin(10.*p.y+t*.84),cos(t*.67+10.*p.x));
      vec2 tex=q*vec2(1.,1.33333)+.5;
      vec2 fade=smoothstep(vec2(0.),vec2(.065),min(tex,1.-tex));
      vec3 col=texture2D(plate,tex).rgb*fade.x*fade.y;
      col*=1.04+.12*sin(12.*q.x+6.*q.y-t)+.48*pull;
      vec2 grid=(p+.006*t*vec2(.29,.6))*42.;
      vec2 cell=floor(grid);
      float z=hash(cell);
      float dust=1.-smoothstep(.0,.016+.041*z,length(fract(grid)-.5));
      col+=dust*z*z*(.5+.4*sin(t*1.3+z*60.))*vec3(.52,.71,1.)*(1.-smoothstep(.28,.51,length(p)));
      col*=smoothstep(.0,.06,min(uv.y,1.-uv.y));
      gl_FragColor=vec4(col,1.);
    }`,
  )
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE)
  const [size, hand, time, energy] = ['size', 'hand', 't', 'energy'].map((n) =>
    gl.getUniformLocation(program, n),
  )
  let ready = false
  function draw(t, pos, e) {
    if (!ready) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
      ready = true
    }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(size, canvas.width, canvas.height)
    gl.uniform2fv(hand, pos)
    gl.uniform1f(time, t)
    gl.uniform1f(energy, e)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  draw.dispose = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  return draw
}
