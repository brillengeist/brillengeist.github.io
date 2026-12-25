// The headset on the home page: cube pictures from the three pieces, drawn with
// WebGL. Turn fast, or change the world, and the picture tears into red and cyan
// like the ghost in the logo. Without WebGL the still picture stays.
{
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// The ghost: its eyes follow the pointer, and it twitches once when the world changes.
const ghost = document.querySelector('.ghost')
let twitching
function twitch() {
  if (!ghost || calm.matches) return
  clearTimeout(twitching)
  ghost.classList.remove('twitch'); ghost.getBoundingClientRect(); ghost.classList.add('twitch')
  twitching = setTimeout(() => ghost.classList.remove('twitch'), 700)
}
function gaze(x, y) { ghost?.style.setProperty('--ex', `${(x * 17).toFixed(1)}px`); ghost?.style.setProperty('--ey', `${(y * 9).toFixed(1)}px`) }
if (ghost && !calm.matches) addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return
  const r = ghost.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * .45
  const far = Math.max(1, Math.hypot(x, y) / 260)
  gaze(x / 260 / far, y / 260 / far)
}, { passive: true })

// The clips play while they are on screen, and each has a button to stop it.
for (const clip of document.querySelectorAll('.clip')) {
  const video = clip.querySelector('video'), button = clip.querySelector('button')
  let wanted = !calm.matches
  const say = () => { button.textContent = video.paused ? 'Play' : 'Pause' }
  button.hidden = false
  video.onplay = video.onpause = say
  button.onclick = () => { wanted = video.paused; wanted ? video.play().catch(() => {}) : video.pause() }
  new IntersectionObserver(all => { const at = all.at(-1); at.isIntersecting && wanted ? video.play().catch(() => {}) : video.pause() }, { threshold: .35 }).observe(clip)
}

headset()

function headset() {
  const box = document.querySelector('.look'), data = document.getElementById('look-data')
  if (!box || !data) return
  const worlds = JSON.parse(data.textContent)
  const visor = box.querySelector('.visor'), still = visor.querySelector('img'), stillAlt = still.alt
  const layer = box.querySelector('.spots'), status = box.querySelector('.say')
  const tabs = [...box.querySelectorAll('.worlds input')], lines = [...box.querySelectorAll('.times')]
  const canvas = document.createElement('canvas')
  const asked = { antialias: false, alpha: false, powerPreference: 'low-power' }
  const gl = canvas.getContext('webgl2', asked) || canvas.getContext('webgl', asked) // 2 filters across the cube's edges
  if (!gl) return box.classList.add('plain')
  const narrow = matchMedia('(max-width: 760px)')
  const size = narrow.matches ? 1024 : 1536
  const RAD = Math.PI / 180

  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s }
  const program = gl.createProgram()
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'))
  // tear: 0 to 1 over a change of world. Every slice jumps to the new one at its own moment.
  // split: how far red and cyan stand apart, from how fast the head turns.
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;
uniform samplerCube a,b;uniform float mixed,tear,split,seed;uniform vec2 lens;uniform mat3 turnA,turnB;
float r(float n){return fract(sin(n*91.7+seed*17.3)*4375.5);}
vec3 see(vec2 at,float m){vec3 d=vec3(at*lens,1.);return mix(textureCube(a,turnA*d).rgb,textureCube(b,turnB*d).rgb,m);}
void main(){vec2 at=v;float m=mixed,s=split;
if(tear>0.){float y=v.y*.5+.5,row=floor(y*9.+r(floor(y*4.))*2.),fine=floor(y*31.);float k=sin(tear*3.14159);
float t=floor(tear*9.);float jump=(r(row+t*3.)-.5)*k*.5+(r(fine+t)>.86?(r(fine+t+7.)-.5)*k*.7:0.);
at.x+=jump;m=step(.15+.7*r(row+50.),tear);s+=k*(.02+abs(jump)*.16);}
vec3 c=see(at,m);if(abs(s)>.0008){c.r=see(at+vec2(s,0.),m).r;vec3 o=see(at-vec2(s,0.),m);c.gb=o.gb;}
gl_FragColor=vec4(c,1.);}`))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return box.classList.add('plain')
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const U = {}
  for (const name of ['a', 'b', 'mixed', 'tear', 'split', 'seed', 'lens', 'turnA', 'turnB']) U[name] = gl.getUniformLocation(program, name)
  gl.uniform1i(U.a, 0); gl.uniform1i(U.b, 1)

  // One picture per moment: right, left, up / down, front, back.
  const loaded = {}
  const file = id => `img/look/${id}-${size}.webp`
  const load = id => loaded[id] ||= (async () => {
    const img = new Image()
    img.src = file(id)
    await img.decode()
    const texture = gl.createTexture()
    const hold = () => { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture) }
    hold()
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v)
    const cut = document.createElement('canvas')
    cut.width = cut.height = size
    const c = cut.getContext('2d')
    for (let f = 0; f < 6; f++) {
      c.drawImage(img, (f % 3) * (size + 16) + 8, (f / 3 | 0) * (size + 16) + 8, size, size, 0, 0, size, size) // 8 pixels of gutter
      hold()
      gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cut)
      await new Promise(done => setTimeout(done))
    }
    if (gl.getError()) throw new Error('texture')
    texture.id = id
    return texture
  })().catch(error => { delete loaded[id]; throw error })
  // Only what is on screen, or on its way there, stays in the graphics memory.
  const tidy = () => { for (const id in loaded) if (id !== now?.id && id !== next?.id && id !== wanted) { const old = loaded[id]; delete loaded[id]; old.then(t => gl.deleteTexture(t), () => {}) } }

  // Looking: yaw to the right and pitch up, in degrees; both follow their goals.
  let world = worlds[0], moment = world.moments[world.start], wanted = moment.id
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, oldYaw = 0, oldPitch = 0
  let now, next, mixed = 0, tearing = false, seed = 1, split = 0, seen = false, running = false, last = 0, gone = false, marks = []
  let lensX = 1, lensY = 1, wide = 0, high = 0

  function measure() {
    wide = visor.clientWidth; high = visor.clientHeight
    const dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(wide * dpr); canvas.height = Math.round(high * dpr)
    lensX = Math.tan((wide > high * 1.6 ? 95 : 72) / 2 * RAD); lensY = lensX * high / wide // on a phone the height decides
  }
  const limit = () => Math.max(0, 66 - Math.atan(lensY) / RAD)
  const clamp = p => Math.max(-limit(), Math.min(limit(), p))
  const turnTo = d => ((d + 180) % 360 + 360) % 360 - 180

  function aim(where, y, p) {
    const cy = Math.cos(y * RAD), sy = Math.sin(y * RAD), cp = Math.cos(p * RAD), sp = Math.sin(p * RAD)
    gl.uniformMatrix3fv(where, false, [cy, 0, -sy, -sy * sp, cp, -cy * sp, sy * cp, sp, cy * cp])
  }

  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(U.lens, lensX, lensY)
    aim(U.turnA, tearing ? oldYaw : yaw, tearing ? oldPitch : pitch); aim(U.turnB, yaw, pitch)
    gl.uniform1f(U.mixed, next ? mixed * mixed * (3 - 2 * mixed) : 0)
    gl.uniform1f(U.tear, next && tearing ? Math.max(.001, mixed) : 0)
    gl.uniform1f(U.split, split); gl.uniform1f(U.seed, seed)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, now)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_CUBE_MAP, next || now)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD)
    for (const s of marks) {
      const a = (s.yaw - yaw) * RAD, p = s.pitch * RAD
      const x = Math.sin(a) * Math.cos(p), z0 = Math.cos(a) * Math.cos(p), y0 = Math.sin(p)
      const z = z0 * cp + y0 * sp, y = y0 * cp - z0 * sp
      const left = (x / z / lensX + 1) / 2 * wide, top = (1 - y / z / lensY) / 2 * high
      const shown = z > .1 && left > 64 && left < wide - 64 && top > 30 && top < high - 34 && (!s.at || s.at.includes(moment.id)) && !(tearing && next)
      s.el.classList.toggle('off', !shown)
      if (shown) { s.el.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`; s.el.classList.toggle('west', left > wide * .62) }
    }
  }

  function frame(t) {
    if (gone) return
    const dt = Math.min(.05, (t - last) / 1000 || 0)
    last = t
    const pull = calm.matches ? 1 : 1 - Math.exp(-dt * (settling ? 1.6 : 9))
    const before = yaw
    yaw += (toYaw - yaw) * pull; pitch += (toPitch - pitch) * pull
    const speed = calm.matches || !dt || settling ? 0 : (yaw - before) / dt
    split += (Math.max(-.02, Math.min(.02, speed * .00011)) - split) * (1 - Math.exp(-dt * 14))
    if (next) { mixed += calm.matches ? 1 : dt / (tearing ? .62 : 1.1); if (mixed >= 1) { now = next; next = null; mixed = 0; tearing = false; tidy() } }
    draw()
    running = seen && !document.hidden && !!(next || Math.abs(split) > .0008 || Math.abs(toYaw - yaw) + Math.abs(toPitch - pitch) > .02)
    if (running) requestAnimationFrame(frame); else settling = false
  }
  function wake() { if (!running && now && seen && !gone) { running = true; last = performance.now(); requestAnimationFrame(frame) } }
  // On arrival the head turns the last few degrees by itself, and then it is still.
  let settling = false
  function arrive() {
    const [y, p] = moment.home
    toYaw = y; toPitch = clamp(narrow.matches ? p + 3 : p)
    yaw = calm.matches ? toYaw : toYaw + 24; pitch = toPitch
    settling = !calm.matches
  }
  function touch() { settling = false; box.classList.add('touched') }

  // What there is to see: a dot with a name; pressed, it says more.
  const tell = (el, open) => { el.setAttribute('aria-expanded', open); el.querySelector('em').hidden = !open }
  function show() {
    layer.replaceChildren()
    marks = world.spots.map(s => {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'off'
      el.innerHTML = '<i></i><span><b></b><em hidden></em></span>'
      el.querySelector('b').textContent = s.name
      el.querySelector('em').textContent = s.text
      el.setAttribute('aria-expanded', 'false')
      const face = by => { touch(); toYaw = yaw + turnTo(s.yaw + by - yaw); toPitch = clamp(s.pitch * .5); wake() }
      el.onclick = () => {
        const open = el.getAttribute('aria-expanded') !== 'true'
        marks.forEach(m => tell(m.el, open && m.el === el))
        face(narrow.matches ? 16 : 8)
      }
      el.onfocus = () => { if (el.matches(':focus-visible') && el.classList.contains('off')) face(0) }
      if (s.at && !s.at.includes(moment.id)) el.hidden = true
      layer.append(el)
      return { ...s, el }
    })
  }

  // Drag to look; on a touch screen up and down still scroll the page.
  let from = null
  visor.addEventListener('pointerdown', e => {
    if (e.button || from || gone) return
    touch(); from = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: toYaw = yaw, pitch: toPitch }
    visor.setPointerCapture(e.pointerId); visor.classList.add('held')
  })
  visor.addEventListener('pointermove', e => {
    if (from?.id !== e.pointerId) return
    const degrees = 2 * Math.atan(lensX) / RAD / wide
    toYaw = from.yaw - (e.clientX - from.x) * degrees
    if (e.pointerType !== 'touch') toPitch = clamp(from.pitch + (e.clientY - from.y) * degrees)
    wake()
  })
  for (const end of ['pointerup', 'pointercancel']) visor.addEventListener(end, e => { if (from?.id === e.pointerId) { from = null; visor.classList.remove('held') } })
  const step = (y, p) => { touch(); toYaw += y; toPitch = clamp(toPitch + p); wake() }
  visor.addEventListener('keydown', e => {
    const by = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key]
    if (!by || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || gone) return
    e.preventDefault(); step(...by)
  })
  box.querySelector('.back').onclick = () => step(-40, 0)
  box.querySelector('.on').onclick = () => step(40, 0)

  // Another moment fades in; another world tears in.
  function mark() {
    const line = lines.find(l => l.dataset.world === world.id), i = world.moments.indexOf(moment)
    lines.forEach(l => { l.hidden = l !== line })
    line.style.setProperty('--at', i); line.style.setProperty('--sun', moment.sun)
    line.querySelectorAll('input')[i].checked = true
    tabs[worlds.indexOf(world)].checked = true
    document.querySelectorAll('.face > [data-world]').forEach(el => { el.hidden = el.dataset.world !== world.id })
    visor.setAttribute('aria-label', `${world.title}. ${moment.alt} ${visor.dataset.how}`)
  }
  async function go(w, m) {
    wanted = m.id
    status.textContent = ''
    box.classList.add('loading')
    try {
      const texture = await load(m.id)
      if (gone || wanted !== m.id) return
      const other = w !== world
      if (next) { now = mixed > .5 ? next : now }
      oldYaw = yaw; oldPitch = pitch
      world = w; moment = m
      if (now !== texture) { next = texture; mixed = 0; tearing = other && !calm.matches; seed = Math.random() * 9 + 1 } else next = null
      mark()
      if (other) { arrive(); twitch() } else if (!box.classList.contains('touched') || m.id === 'great') { toYaw = yaw + turnTo(m.home[0] - yaw); toPitch = clamp(m.home[1]); settling = !calm.matches }
      show()
      wake()
    } catch {
      if (gone || wanted !== m.id) return
      wanted = moment.id
      mark()
      status.textContent = 'That picture did not load. Check the connection and try again.'
    }
    if (wanted === m.id || wanted === moment.id) box.classList.remove('loading')
  }
  const soon = id => { if (!loaded[id] && !navigator.connection?.saveData) new Image().src = file(id) }
  tabs.forEach((input, i) => {
    const w = worlds[i]
    input.onchange = () => go(w, w.moments[w.start])
    input.parentElement.onpointerenter = () => soon(w.moments[w.start].id)
  })
  lines.forEach(line => line.querySelectorAll('input').forEach((input, i) => {
    const w = worlds.find(x => x.id === line.dataset.world)
    input.onchange = () => go(w, w.moments[i])
    input.parentElement.onpointerenter = () => soon(w.moments[i].id)
  }))

  new ResizeObserver(() => { measure(); toPitch = clamp(toPitch); if (now && !gone) draw() }).observe(visor)
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextlost', () => { // the still picture takes over, and nothing pretends to be live
    gone = true; now = next = null; running = false
    canvas.remove(); box.classList.remove('live', 'loading'); box.classList.add('plain'); layer.replaceChildren(); marks = []
    world = worlds[0]; moment = world.moments[world.start]; mark() // the still picture belongs to the first world
    still.alt = stillAlt
    for (const name of ['role', 'tabindex', 'aria-label']) visor.removeAttribute(name)
  })
  let begun = false
  new IntersectionObserver(async seenNow => {
    const entry = seenNow.at(-1)
    seen = entry.isIntersecting
    if (seen && !begun) {
      begun = true
      for (let tries = 0; !now; tries++) {
        try { now = await load(moment.id) } catch { // the still picture stays, without a gap for the controls
          if (gone) return
          box.classList.add('plain')
          if (tries === 4) return
          await new Promise(done => setTimeout(done, 2000 * 2 ** tries))
        }
      }
      if (gone) return
      box.classList.remove('plain')
      measure(); arrive(); mark(); show(); draw()
      still.after(canvas); still.alt = ''
      visor.setAttribute('role', 'application'); visor.tabIndex = 0
      box.classList.add('live')
      twitch()
    }
    wake()
  }, { rootMargin: '100px' }).observe(visor)
}
}
