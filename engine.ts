import * as T from 'three'
import * as C from 'cannon-es'
import { room, bayX, rowY, shelfZ, binX, binZ } from './room'
import { spine, cover } from './art'
import { rows, weight, seed, color, rowOf, type Book } from './library'
type Mode = 'Orbit' | 'Walk' | 'Shelf' | 'Toss'
type Action = (name: string, value?: any) => void
const clamp = T.MathUtils.clamp
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
function dispose(o: T.Object3D) {
  o.traverse((m) => {
    if (m instanceof T.Mesh) {
      m.geometry.dispose()
      for (const a of Array.isArray(m.material) ? m.material : [m.material]) {
        a.map?.dispose()
        a.dispose()
      }
    }
  })
}
const labels: Record<string, string> = {
  lamp: 'Toggle lighting',
  banker: 'Toggle lighting',
  clock: 'Toggle lighting',
  pc: 'Open catalogue',
  chair: 'Currently reading',
  bin: 'Play Paper Toss',
  table: 'Surprise me',
}
export function build(el: HTMLCanvasElement, send: Action) {
  const renderer = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.025, 32)
  const env = room(scene)
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    debug && /SwiftShader|llvmpipe|Basic Render Driver/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  if (software) env.sun.shadow.mapSize.set(1024, 1024)
  const ray = new T.Raycaster(),
    pointer = new T.Vector2()
  let width = 1,
    height = 1,
    dirty = true,
    shadow = true,
    night = 0,
    light = 0
  let mode: Mode = 'Orbit',
    yaw = 0,
    pitch = 0,
    distance = 6.66,
    walkFov = 55,
    page = 0,
    row = 0,
    slide = 0
  const walkPos = vec(0, 1.56, 2.7),
    goal = vec(),
    target = vec(),
    rotation = new T.Euler(0, 0, 0, 'YXZ')
  const keys = new Set<string>(),
    pointers = new Map<number, number[]>()
  let hover: T.Object3D | null = null,
    selected: T.Group | null = null,
    bookYaw = 0,
    bookPitch = 0
  const library = new T.Group()
  scene.add(library)
  let reading = new Set<Book>()
  const objects = new Map<Book, T.Group>(),
    boxes: T.Object3D[] = [],
    props = Object.values(env.actions)
  for (const [action, p] of Object.entries(env.actions)) p.userData.action = action
  // Put the first topics at eye level, then fill the remaining rows.
  function shelfPosition(index: number) {
    const slot = [5, 1, 9, 6, 2, 10, 4, 0, 8, 7, 3, 11][index % 12]
    return { x: bayX(Math.floor(slot / 4)), y: rowY(slot % 4) }
  }
  function load(n: number) {
    page = n
    send('page', page)
    dispose(library)
    library.clear()
    objects.clear()
    boxes.length = 0
    rows.slice(n * 12, n * 12 + 12).forEach((list, index) => {
      const { x, y } = shelfPosition(index)
      const total = list.reduce((s, b) => s + weight(b), 0)
      const display = list.length <= 3
      let left = x - (Math.min(total * 0.123, 1.155) + (list.length - 1) * 0.0028) / 2
      list.forEach((b, i) => {
        const w = weight(b) * Math.min(0.123, 1.155 / total),
          h = display ? 0.408 : 0.307 + (seed(b) % 120) * 0.00098,
          d = display ? 0.288 : 0.282 + (seed(b) % 50) / 1000
        const o = new T.Group(),
          cloth = new T.MeshLambertMaterial({ color: color(b) }),
          paper = new T.MeshLambertMaterial({ color: 0xfbe8c8 })
        const m = new T.Mesh(new T.BoxGeometry(w - 0.003, h, d), [
          display
            ? cover(b, () => {
                dirty = true
              })
            : cloth,
          cloth,
          paper,
          paper,
          spine(b),
          paper,
        ])
        m.castShadow = m.receiveShadow = true
        o.add(m)
        const ribbon = new T.Mesh(
          new T.BoxGeometry(0.022, 0.091, 0.007),
          new T.MeshLambertMaterial({ color: '#df341b' }),
        )
        ribbon.position.set(w * 0.25, h / 2 - 0.018, d / 2 + 0.004)
        ribbon.visible = reading.has(b)
        o.add(ribbon)
        o.position.set(left + w / 2, y + h / 2, shelfZ - d / 2 + 0.028 + ((i * 17) % 9) * 0.004)
        if (display) {
          o.rotation.y = -Math.PI / 2
          o.position.set(x + (i - (list.length - 1) / 2) * 0.35, y + h / 2, shelfZ - w / 2 - 0.04)
          ribbon.position.set(w / 2 + 0.004, h / 2 - 0.018, -d * 0.31)
          ribbon.rotation.y = Math.PI / 2
        }
        o.userData = {
          book: b,
          home: o.position.clone(),
          rest: o.quaternion.clone(),
          cover: display,
          row: n * 12 + index,
          w,
          h,
          d,
        }
        objects.set(b, o)
        library.add(o)
        boxes.push(m)
        left += w + 0.0028
      })
      const hit = new T.Mesh(
        new T.BoxGeometry(1.19, 0.449, 0.08),
        new T.MeshBasicMaterial({ visible: false }),
      )
      hit.position.set(x, y + 0.221, -2.025)
      hit.userData = { row: n * 12 + index }
      library.add(hit)
      boxes.push(hit)
    })
    shadow = dirty = true
  }
  load(0)
  const world = new C.World({ gravity: new C.Vec3(0, -9.82, 0) })
  world.defaultContactMaterial.restitution = 0.37
  function fixed(x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
    const body = new C.Body({
      mass: 0,
      shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)),
      position: new C.Vec3(x, y, z),
    })
    body.quaternion.setFromEuler(0, a, 0)
    world.addBody(body)
  }
  fixed(0, -0.044, 0, 10, 0.1, 12)
  fixed(binX, 0.03, binZ, 0.34, 0.045, 0.34)
  fixed(2.7, 0.91, -1.34, 2.18, 0.108, 1.02)
  fixed(4.04, 1.6, 0, 0.1, 4, 8)
  fixed(0, 1.6, -2.25, 9, 4, 0.1)
  for (let i = 0; i < 20; i++) {
    const a = (Math.PI * i) / 10
    for (let j = 0; j < 3; j++) {
      const radius = 0.19 + j * 0.032
      fixed(binX + radius * Math.sin(a), 0.08 + 0.16 * j, binZ + radius * Math.cos(a), 0.09, 0.165, 0.026, a)
    }
  }
  const body = new C.Body({ mass: 0.09, shape: new C.Sphere(0.067), linearDamping: 0.045 })
  const ball = new T.Mesh(
    new T.IcosahedronGeometry(0.069, 1),
    new T.MeshStandardMaterial({ color: 0xfff7df, flatShading: true }),
  )
  const attr = ball.geometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const pt = vec().fromBufferAttribute(attr, i)
    pt.multiplyScalar(1 + 0.108 * Math.sin(pt.x * 223 + pt.y * 541))
    attr.setXYZ(i, pt.x, pt.y, pt.z)
  }
  scene.add(ball)
  ball.castShadow = true
  ball.visible = false
  let shot = -1,
    scored = false
  function resetBall() {
    if (body.world) world.removeBody(body)
    shot = -1
    scored = false
    ball.visible = mode === 'Toss'
    ball.position.set(2.95, 0.792, 1.67)
    send('aim', null)
    dirty = shadow = true
  }
  function toss(dx: number, dy: number) {
    if (shot >= 0 || dy < 16) return
    body.position.copy(new C.Vec3(2.95, 0.792, 1.67))
    body.velocity.set((dx / height) * 6 + 0.122, 1.68 + (dy / height) * 4, -1.82 - (dy / height) * 2.55)
    body.angularVelocity.set(-7, 4, 2)
    world.addBody(body)
    shot = 0
    send('aim', null)
    send('throw')
  }
  function showTip(o: T.Object3D | null, e?: PointerEvent) {
    if (hover !== o) dirty = true
    hover = o
    el.style.cursor = o ? 'pointer' : mode === 'Toss' ? 'crosshair' : 'grab'
    if (!o || !e) {
      send('tooltip', null)
      return
    }
    const { book, action, row } = o.userData
    send('tooltip', {
      x: e.clientX,
      y: e.clientY,
      text: book?.title || labels[action] || rows[row]?.[0]?.category,
      sub: book?.author,
    })
  }
  function pick(e: PointerEvent) {
    const bounds = el.getBoundingClientRect()
    pointer.set(((e.clientX - bounds.left) / width) * 2 - 1, (-(e.clientY - bounds.top) / height) * 2 + 1)
    ray.setFromCamera(pointer, camera)
    for (const { object } of ray.intersectObjects([...boxes, ...props], true)) {
      let o: T.Object3D | null = object
      while (o && o !== scene) {
        if (o.userData.action || o.userData.row !== undefined) return o
        o = o.parent
      }
    }
    return null
  }
  function switchTo(m: Mode) {
    mode = m
    keys.clear()
    pointers.clear()
    showTip(null)
    send('mode', m)
    resetBall()
    if (m === 'Walk') {
      walkPos.set(0, 1.56, 2.7)
      walkFov = 55
    }
    yaw = pitch = 0
    distance = 6.66
    dirty = true
  }
  function focus(i: number, b?: Book) {
    if (!rows[i]) return
    close()
    if (Math.floor(i / 12) !== page) load(Math.floor(i / 12))
    switchTo('Shelf')
    row = i
    send('row', row)
    slide = b ? objects.get(b)!.userData.home.x - shelfPosition(i).x : 0
    if (b) showTip(objects.get(b)!)
  }

  function inspect(b: Book) {
    close()
    if (Math.floor(rowOf(b) / 12) !== page) focus(rowOf(b), b)
    const o = objects.get(b)!
    const mats = (o.children[0] as T.Mesh).material as T.Material[]
    if (!o.userData.cover) {
      mats[0] = cover(b, () => {
        dirty = true
      })
      o.userData.cover = true
    }
    selected = o
    bookYaw = bookPitch = 0
    dirty = shadow = true
    showTip(null)
  }
  function close() {
    if (selected) {
      selected = null
      dirty = shadow = true
    }
  }
  function activate(o: T.Object3D | null) {
    if (!o) return
    const { action, book, row: i } = o.userData
    showTip(null)
    if (action) {
      send('action', action)
      return
    }
    if (book && (mode === 'Shelf' || mode === 'Walk' || (width > 680 && mode === 'Orbit'))) send('book', book)
    else focus(i, book)
  }
  let downX = 0,
    downY = 0,
    moved = false
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  function zoom(step: number) {
    if (mode === 'Orbit') distance = clamp(distance + step, 3.55, 7.32)
    if (mode === 'Walk') walkFov = clamp(walkFov + step * 12, 31, 78)
    if (mode === 'Shelf') distance = clamp(distance + step * 1.5, 4, 8.5)
    dirty = true
  }
  el.addEventListener(
    'pointerdown',
    (e) => {
      el.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      downX = e.clientX
      downY = e.clientY
      moved = pointers.size > 1
      showTip(null)
    },
    opts,
  )
  el.addEventListener(
    'pointermove',
    (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) {
        if (!selected && mode !== 'Toss' && e.pointerType === 'mouse') showTip(pick(e), e)
        return
      }
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1]
      const other = [...pointers.values()].find((q) => q !== p)
      if (other)
        zoom(
          (Math.hypot(other[0] - p[0], other[1] - p[1]) -
            Math.hypot(other[0] - e.clientX, other[1] - e.clientY)) *
            0.009,
        )
      p[0] = e.clientX
      p[1] = e.clientY
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) moved = true
      if (!moved || other) return
      if (selected) {
        bookYaw += dx * 0.012
        bookPitch = clamp(bookPitch + dy * 0.009, -1.1, 1.1)
      } else if (mode === 'Toss' && shot < 0)
        send('aim', { x: downX, y: downY, dx: e.clientX - downX, dy: e.clientY - downY })
      else if (mode === 'Shelf') slide = clamp(slide - (dx / width) * 0.91, -0.54, 0.54)
      else if (mode === 'Walk') {
        yaw += dx * 0.005
        pitch = clamp(pitch + dy * 0.004, -1.15, 1.05)
      } else {
        yaw = clamp(yaw - dx * 0.003, -0.58, 0.58)
        pitch = clamp(pitch + dy * 0.002, -0.125, 0.23)
      }
      dirty = true
    },
    opts,
  )
  el.addEventListener(
    'pointerup',
    (e) => {
      if (!pointers.delete(e.pointerId) || selected) return
      if (mode === 'Toss') {
        send('aim', null)
        toss(e.clientX - downX, downY - e.clientY)
      } else if (!moved) activate(pick(e))
    },
    opts,
  )
  el.addEventListener(
    'pointercancel',
    () => {
      pointers.clear()
      send('aim', null)
    },
    opts,
  )
  el.addEventListener('pointerleave', () => showTip(null), opts)
  el.addEventListener(
    'wheel',
    (e) => {
      if (!selected) {
        e.preventDefault()
        zoom(clamp(e.deltaY * 0.003, -0.6, 0.6))
      }
    },
    { ...opts, passive: false },
  )
  function key(k: string, on: boolean) {
    if (!['w', 's', 'a', 'd', 'arrowright', 'arrowleft', 'arrowup', 'arrowdown'].includes(k)) return
    if (on) keys.add(k)
    else keys.delete(k)
    dirty = true
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!(e.target instanceof HTMLInputElement) && mode === 'Walk') key(e.key.toLowerCase(), true)
    },
    opts,
  )
  window.addEventListener('keyup', (e) => key(e.key.toLowerCase(), false), opts)
  window.addEventListener('blur', () => keys.clear(), opts)
  function resize() {
    width = el.clientWidth
    height = el.clientHeight
    if (!width || !height) return
    camera.aspect = width / height
    renderer.setPixelRatio(Math.min(devicePixelRatio, software ? 1 : 1.65, Math.max(1, 1750 / width)))
    renderer.setSize(width, height, false)
    dirty = true
  }
  const ro = new ResizeObserver(resize)
  ro.observe(el)
  resize()
  let time = performance.now(),
    raf = 0,
    first = true
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    if (!width || !height || (!dirty && !keys.size && shot < 0)) {
      time = now
      return
    }
    const dt = clamp((now - time) / 1000, 0.001, shot < 0 ? 0.1 : 0.15)
    time = now
    dirty = false
    const t = first || reduced ? 1 : 1 - Math.exp(-dt * 8)
    if (mode === 'Walk' && !selected && keys.size) {
      const pressed = (k: string) => +keys.has(k)
      const v = vec(pressed('d') - pressed('a'), 0, pressed('s') - pressed('w'))
        .normalize()
        .applyAxisAngle(vec(0, 1, 0), yaw)
        .multiplyScalar(dt * 1.88)
      yaw += (pressed('arrowleft') - pressed('arrowright')) * dt * 1.7
      pitch = clamp(pitch + (pressed('arrowup') - pressed('arrowdown')) * dt, -1.15, 1.05)
      const valid = (x: number, z: number) =>
        Math.abs(x) < 3.74 &&
        z > -1.26 &&
        z < 5.6 &&
        !(x < -1.45 && z < 1.43) &&
        !(x > 1.32 && z < 0.43) &&
        Math.hypot(x + 1.17, z - 0.163) > 0.58
      if (valid(walkPos.x + v.x, walkPos.z)) walkPos.x += v.x
      if (valid(walkPos.x, walkPos.z + v.z)) walkPos.z += v.z
    }
    let fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.352, Math.min(0.575, 0.695 / camera.aspect))))
    if (mode === 'Orbit') {
      goal.set(
        clamp(distance * Math.sin(yaw), -3.74, 3.74),
        Math.min(3.3, 2.2 + pitch * distance),
        -1.83 + distance * Math.cos(yaw),
      )
      target.set(-0.095, 1.23, -1.83)
    } else if (mode === 'Walk') {
      goal.copy(walkPos)
      fov = walkFov
    } else if (mode === 'Shelf') {
      const x = shelfPosition(row).x + slide,
        y = shelfPosition(row).y + 0.194
      fov = 40
      goal.set(x, y + 0.06, shelfZ + (clamp(2.09 / camera.aspect, 0.96, 1.54) * distance) / 6.66)
      target.set(x, y, shelfZ)
    } else {
      fov = 46
      goal.set(2.95, 1.54, 3.01)
      target.set(2.99, 0.65, 0.21)
    }
    if (mode === 'Walk') rotation.set(pitch, yaw, 0, 'YXZ')
    else rotation.setFromRotationMatrix(new T.Matrix4().lookAt(goal, target, vec(0, 1, 0)))
    const q = new T.Quaternion().setFromEuler(rotation)
    camera.position.lerp(goal, t)
    camera.quaternion.slerp(q, mode === 'Walk' ? Math.min(1, t * 2) : t)
    camera.fov = T.MathUtils.lerp(camera.fov, fov, t)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (
      camera.position.distanceToSquared(goal) > 0.000001 ||
      camera.quaternion.angleTo(q) > 0.0002 ||
      Math.abs(camera.fov - fov) > 0.002
    )
      dirty = true
    if (Math.abs(light - night) > 0.001 || first) {
      light = T.MathUtils.lerp(light, night, t)
      env.light(light)
      dirty = true
    }
    for (const o of objects.values()) {
      const resetQ = o.userData.rest as T.Quaternion
      const home = o.userData.home as T.Vector3
      if (o === selected) {
        const mobile = width < 740,
          dist = mode === 'Shelf' || mode === 'Walk' ? 0.26 : 1.1
        const scale = dist * Math.tan((camera.fov * Math.PI) / 360) * 2
        const pos = camera.localToWorld(
          vec(
            mobile ? 0 : -Math.min(0.205, 200 / width) * camera.aspect * scale,
            mobile ? scale * 0.184 : 0,
            -dist,
          ),
        )
        const orient = camera.quaternion
          .clone()
          .multiply(new T.Quaternion().setFromEuler(new T.Euler(bookPitch, -1.37 + bookYaw, 0, 'YXZ')))
        o.position.lerp(pos, t)
        o.quaternion.slerp(orient, t)
        const sz =
          (Math.min(mobile ? 0.318 : 0.51, camera.aspect * (mobile ? 0.68 : 0.41)) * scale) / o.userData.h
        o.scale.lerp(vec(sz, sz, sz), t)
        if (
          o.position.distanceTo(pos) > 0.0002 ||
          o.quaternion.angleTo(orient) > 0.0005 ||
          Math.abs(o.scale.x - sz) > 0.001
        )
          dirty = true
      } else {
        const z = home.z + (o === hover && !selected ? 0.072 : 0)
        if (
          Math.abs(o.position.z - z) < 0.0001 &&
          Math.abs(o.scale.x - 1) < 0.0001 &&
          o.position.distanceToSquared(home) < 0.00000001 &&
          o.quaternion.equals(resetQ)
        )
          continue
        const pos = vec(home.x, home.y, z)
        o.position.lerp(pos, Math.min(1, t * 1.75))
        o.quaternion.slerp(resetQ, t)
        o.scale.lerp(vec(1, 1, 1), t)
        if (
          o.position.distanceTo(pos) < 0.0002 &&
          Math.abs(o.scale.x - 1) < 0.001 &&
          o.quaternion.angleTo(resetQ) < 0.001
        ) {
          o.position.copy(pos)
          o.scale.setScalar(1)
          o.quaternion.copy(resetQ)
        } else dirty = true
      }
    }
    if (shot >= 0) {
      world.step(1 / 120, dt, 18)
      shot += dt
      ball.position.copy(body.position)
      ball.quaternion.copy(body.quaternion)
      if (
        !scored &&
        body.position.y < 0.433 &&
        Math.hypot(body.position.x - binX, body.position.z - binZ) < 0.18
      ) {
        scored = true
        send('score')
      }
      if (shot > 2.65 || body.position.z < -2.3) resetBall()
    }
    if (shadow) {
      renderer.shadowMap.needsUpdate = true
      shadow = false
    }
    renderer.render(scene, camera)
    first = false
  }
  tick(time)
  return {
    switchTo,
    focus,
    close,
    inspect,
    zoom,
    key,
    page(n: number) {
      close()
      load(n)
      switchTo('Orbit')
    },
    reading(list: Book[]) {
      reading = new Set(list)
      for (const [b, o] of objects) o.children[1].visible = reading.has(b)
      dirty = true
    },
    night(value: boolean) {
      night = +value
      dirty = true
    },
    pause() {
      keys.clear()
      pointers.clear()
      showTip(null)
    },
    destroy() {
      abort.abort()
      ro.disconnect()
      cancelAnimationFrame(raf)
      env.sun.shadow.dispose()
      dispose(scene)
      renderer.dispose()
    },
  }
}
export type Engine = ReturnType<typeof build>
