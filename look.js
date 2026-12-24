// The live view in the headset on the home page: a cube picture of the altar's
// terrace, five times of day, drawn with WebGL. Without it the still picture stays.
(() => {
  const box = document.querySelector('.look'), data = document.getElementById('look-data')
  if (!box || !data) return
  const { times, spots, start } = JSON.parse(data.textContent)
  const visor = box.querySelector('.visor'), still = visor.querySelector('img')
  const hint = box.querySelector('.hint'), layer = box.querySelector('.spots')
  const canvas = document.createElement('canvas')
  const asked = { antialias: false, alpha: false, powerPreference: 'low-power' }
  const gl = canvas.getContext('webgl2', asked) || canvas.getContext('webgl', asked) // 2 filters across the cube's edges
  if (!gl) return
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 760px)')
  const size = narrow.matches ? 1024 : 1536
  const RAD = Math.PI / 180

  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s }
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform samplerCube a,b;uniform float mixed;uniform vec2 lens;uniform mat3 turn;
void main(){vec3 d=turn*vec3(v*lens,1.);gl_FragColor=vec4(mix(textureCube(a,d).rgb,textureCube(b,d).rgb,mixed),1.);}`))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(program, 0, 'p')
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
  const at = name => gl.getUniformLocation(program, name)
  const U = { a: at('a'), b: at('b'), mixed: at('mixed'), lens: at('lens'), turn: at('turn') }
  gl.uniform1i(U.a, 0); gl.uniform1i(U.b, 1)

  // One picture per time of day: right, left, up / down, front, back.
  const loaded = {}
  const load = i => loaded[i] ||= (async () => {
    const img = new Image()
    img.src = `img/look/${times[i].id}-${size}.webp`
    await img.decode()
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v)
    const cut = document.createElement('canvas')
    cut.width = cut.height = size
    const c = cut.getContext('2d')
    for (let f = 0; f < 6; f++) {
      c.drawImage(img, (f % 3) * (size + 16) + 8, (f / 3 | 0) * (size + 16) + 8, size, size, 0, 0, size, size) // 8 pixels of gutter
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture)
      gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cut)
      await new Promise(r => setTimeout(r))
    }
    if (gl.getError()) throw new Error('texture')
    return texture
  })().catch(e => { delete loaded[i]; throw e })

  // Looking: yaw to the right and pitch up, in degrees; both follow their goals.
  const home = narrow.matches ? { yaw: 0, pitch: 7 } : { yaw: 0, pitch: 7 }
  let yaw = home.yaw, pitch = home.pitch, toYaw = yaw, toPitch = pitch
  let now, next, mixed = 0, touched = false, seen = false, running = false, last = 0, clock = 0
  let lensX = 1, lensY = 1, wide = 0, high = 0

  function measure() {
    wide = visor.clientWidth; high = visor.clientHeight
    const dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(wide * dpr); canvas.height = Math.round(high * dpr)
    // About 95 degrees across on a wide screen; on a phone the height decides.
    lensX = Math.tan((wide > high * 1.6 ? 95 : 72) / 2 * RAD); lensY = lensX * high / wide
  }
  const limit = () => Math.max(0, 62 - Math.atan(lensY) / RAD)

  function draw() {
    const cy = Math.cos(yaw * RAD), sy = Math.sin(yaw * RAD), cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(U.lens, lensX, lensY)
    gl.uniformMatrix3fv(U.turn, false, [cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp])
    gl.uniform1f(U.mixed, next ? mixed * mixed * (3 - 2 * mixed) : 0)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, now)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_CUBE_MAP, next || now)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    for (const s of marks) {
      const a = (s.yaw - yaw) * RAD, p = s.pitch * RAD
      const x = Math.sin(a) * Math.cos(p), z0 = Math.cos(a) * Math.cos(p), y0 = Math.sin(p)
      const z = z0 * cp + y0 * sp, y = y0 * cp - z0 * sp
      const left = (x / z / lensX + 1) / 2 * wide, top = (1 - y / z / lensY) / 2 * high
      const shown = z > .1 && left > 40 && left < wide - 40 && top > 26 && top < high - 30
      s.el.classList.toggle('off', !shown)
      if (shown) { s.el.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`; s.el.classList.toggle('west', left > wide * .62) }
    }
  }

  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || 0)
    last = t
    if (!touched && !calm.matches) { clock += dt; toYaw = home.yaw + Math.sin(clock * .16) * 14 }
    const pull = calm.matches ? 1 : 1 - Math.exp(-dt * 9)
    yaw += (toYaw - yaw) * pull; pitch += (toPitch - pitch) * pull
    if (next) { mixed += calm.matches ? 1 : dt / 1.1; if (mixed >= 1) { now = next; next = null; mixed = 0 } }
    draw()
    running = seen && !document.hidden && (next || (!touched && !calm.matches) || Math.abs(toYaw - yaw) + Math.abs(toPitch - pitch) > .02)
    if (running) requestAnimationFrame(frame)
  }
  function wake() { if (!running && now && seen) { running = true; last = performance.now(); requestAnimationFrame(frame) } }
  function touch() { if (!touched) { touched = true; toYaw = yaw; box.classList.add('touched') } }

  // What there is to see: a dot with a name; pressed, it says more.
  const marks = spots.map(s => {
    const el = document.createElement('button')
    el.type = 'button'
    el.innerHTML = '<i></i><span><b></b><em hidden></em></span>'
    el.querySelector('b').textContent = s.name
    el.querySelector('em').textContent = s.text
    el.setAttribute('aria-expanded', 'false')
    el.addEventListener('click', () => {
      const open = el.getAttribute('aria-expanded') !== 'true'
      marks.forEach(m => tell(m.el, open && m.el === el))
      touch(); toYaw = yaw + turnTo(s.yaw + (narrow.matches ? 16 : 8) - yaw); toPitch = clamp(s.pitch * .5); wake()
    })
    el.addEventListener('focus', () => { if (el.matches(':focus-visible') && el.classList.contains('off')) { touch(); toYaw = yaw + turnTo(s.yaw - yaw); toPitch = clamp(s.pitch * .5); wake() } })
    layer.append(el)
    return { ...s, el }
  })
  const tell = (el, open) => { el.setAttribute('aria-expanded', open); el.querySelector('em').hidden = !open }
  const turnTo = d => ((d + 180) % 360 + 360) % 360 - 180
  const clamp = p => Math.max(-limit(), Math.min(limit(), p))

  // Drag to look; on a touch screen up and down still scroll the page.
  let from = null
  visor.addEventListener('pointerdown', e => {
    if (e.button) return
    touch(); from = { x: e.clientX, y: e.clientY, yaw: toYaw, pitch: toPitch }
    visor.setPointerCapture(e.pointerId); visor.classList.add('held')
  })
  visor.addEventListener('pointermove', e => {
    if (!from) return
    const degrees = 2 * Math.atan(lensX) / RAD / wide
    toYaw = from.yaw - (e.clientX - from.x) * degrees
    if (e.pointerType !== 'touch') toPitch = clamp(from.pitch + (e.clientY - from.y) * degrees)
    wake()
  })
  for (const end of ['pointerup', 'pointercancel']) visor.addEventListener(end, () => { from = null; visor.classList.remove('held') })
  visor.addEventListener('keydown', e => {
    const step = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]
    if (!step) return
    e.preventDefault(); touch(); toYaw += step[0]; toPitch = clamp(toPitch + step[1]); wake()
  })

  // The time of day
  let wanted = start
  async function choose(i) {
    wanted = i
    box.classList.add('loading')
    try {
      const texture = await load(i)
      if (wanted !== i) return
      if (next) { now = mixed > .5 ? next : now }
      next = texture; mixed = 0
      visor.setAttribute('aria-label', `${times[i].alt} ${visor.dataset.how}`)
      wake()
    } catch { /* offline: the picture stays as it is */ }
    if (wanted === i) box.classList.remove('loading')
  }
  box.querySelectorAll('.times input').forEach((input, i) => {
    input.addEventListener('change', () => { box.style.setProperty('--at', i); choose(i) })
    input.parentElement.addEventListener('pointerenter', () => load(i).catch(() => {}))
  })

  new ResizeObserver(() => { measure(); toPitch = clamp(toPitch); if (now) draw() }).observe(visor)
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextlost', () => { canvas.remove(); box.classList.remove('live') })
  let begun = false
  new IntersectionObserver(async ([entry]) => {
    seen = entry.isIntersecting
    if (seen && !begun) {
      begun = true
      try { now = await load(start) } catch { return }
      measure(); draw()
      still.after(canvas)
      visor.setAttribute('role', 'application'); visor.tabIndex = 0
      visor.setAttribute('aria-label', `${times[start].alt} ${visor.dataset.how}`)
      box.classList.add('live')
      const others = () => times.reduce((before, _, i) => before.then(() => load(i)).catch(() => {}), Promise.resolve())
      if (!navigator.connection?.saveData && !narrow.matches) setTimeout(others, 1500)
    }
    wake()
  }, { rootMargin: '100px' }).observe(visor)
})()
