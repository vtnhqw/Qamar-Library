import * as T from 'three'
import type { paperToss } from './toss'
import { room, bayX, rowY, shelfZ, binX, binZ, doorZ, floorPlant, readingLamp } from './room'
import { lens } from './lens'
import { spine, cover, rearJacket } from './art'
import { rows, weight, thickness, seed, color, rowOf, type Book } from './library'
type Mode = 'Mac' | 'Orbit' | 'Walk' | 'Shelf' | 'Toss'
type Action = (name: string, value?: any) => void
const clamp = T.MathUtils.clamp
const homeDistance = 7.04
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
  clock: 'Local time',
  pc: 'Use iMac',
  chair: 'Currently reading',
  bin: 'Play Paper Toss',
  table: 'Surprise me',
  door: 'Open door',
}
export function build(el: HTMLCanvasElement, send: Action) {
  const renderer = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.025, 32)

  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    debug && /SwiftShader|llvmpipe|Basic Render Driver/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const lowPower = !!software || innerWidth < 700
  const view = lens(renderer, camera, lowPower)
  const env = room(scene, renderer, lowPower, () => {
    dirty = true
  })
  const ray = new T.Raycaster(),
    pointer = new T.Vector2()
  let width = 1,
    height = 1,
    dirty = true,
    shadow = true,
    night = Number(!!el.closest('.night')),
    light = night
  const openingAngle = 0.22
  let mode: Mode = 'Orbit',
    yaw = openingAngle,
    pitch = 0,
    distance = homeDistance,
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
  const slotOrder = [5, 1, 9, 6, 2, 10, 4, 0, 8, 7, 3, 11]
  function shelfPosition(index: number) {
    const slot = slotOrder[index % 12]
    return { x: bayX(Math.floor(slot / 4)), y: rowY(slot % 4) }
  }
  function load(n: number) {
    page = n
    send('page', page)
    dispose(library)
    library.clear()
    objects.clear()
    boxes.length = 0
    env.ornaments.forEach((o) => (o.visible = true))
    rows.slice(n * 12, n * 12 + 12).forEach((list, index) => {
      env.ornaments[slotOrder[index]].visible = false
      const { x, y } = shelfPosition(index)
      const display = list.length <= 3
      const sizes = list.map((b) => {
        const h = b.heightMm
          ? Math.min(0.41, b.heightMm * 0.00172)
          : display
            ? 0.408
            : 0.307 + (seed(b) % 120) * 0.00098
        const d =
          b.widthMm && b.heightMm
            ? (h * b.widthMm) / b.heightMm
            : display
              ? 0.288
              : 0.282 + (seed(b) % 50) / 1000
        const mm = thickness(b)
        const w = mm ? Math.max(0.012, (mm * h) / (b.heightMm || 229)) : weight(b) * 0.061
        return { h, d, w }
      })
      const total = sizes.reduce((s, b) => s + b.w, 0)
      const fit = Math.min(1, 1.155 / total)
      let left = x - (total * fit + (list.length - 1) * 0.0028) / 2
      list.forEach((b, i) => {
        const { h, d } = sizes[i],
          w = sizes[i].w * fit
        const o = new T.Group(),
          cloth = new T.MeshLambertMaterial({ color: color(b) }),
          paper = new T.MeshLambertMaterial({ color: 0xfbe8c8 })
        const board = Math.min(w * 0.22, b.hardcover ? 0.0045 : 0.0018)
        const m = new T.Mesh(new T.BoxGeometry(board, h, d), [
          display
            ? cover(b, () => {
                dirty = true
              })
            : cloth,
          cloth,
          cloth,
          cloth,
          cloth,
          cloth,
        ])
        m.position.x = (w - board) / 2
        m.castShadow = m.receiveShadow = true
        o.add(m)
        const back = new T.Mesh(new T.BoxGeometry(board, h, d), cloth)
        back.position.x = -w + board
        m.add(back)
        const paperBlock = new T.Mesh(new T.BoxGeometry(w - 2 * board, h - 0.007, d - 0.008), paper)
        paperBlock.position.x = -m.position.x
        m.add(paperBlock)
        const binding = new T.Mesh(new T.BoxGeometry(w + 0.0005, h, 0.004), [
          cloth,
          cloth,
          cloth,
          cloth,
          spine(b, w / h, () => {
            dirty = true
          }),
          cloth,
        ])
        binding.position.set(-m.position.x, 0, d / 2 - 0.001)
        m.add(binding)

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
        inspectionLight(o, 0.02 + 0.15 * light)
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
  let physics: ReturnType<typeof paperToss> | undefined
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
    shot = -1
    scored = false
    ball.visible = mode === 'Toss'
    ball.position.set(2.95, 0.792, 1.67)
    send('aim', null)
    dirty = shadow = true
  }
  async function toss(dx: number, dy: number) {
    if (shot >= 0 || dy < 16) return
    const scale = height
    if (!physics) {
      try {
        const { paperToss } = await import('./toss')
        if (mode !== 'Toss' || abort.signal.aborted || shot >= 0) return
        physics = paperToss(binX, binZ)
      } catch {
        send('notice', 'Paper Toss could not load. Try again.')
        return
      }
    }
    physics.launch(dx / scale, dy / scale)
    shot = 0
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
      text:
        action === 'door' && doorOpen
          ? 'Close door'
          : book?.title || labels[action] || rows[row]?.[0]?.category,
      sub:
        action === 'clock'
          ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : book?.author,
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

  const threshold = doorZ - 0.36
  let doorOpen = false
  let swing = 0
  let macReady = false
  let flight:
    | { start: number; duration: number; position: T.Vector3; orientation: T.Quaternion; fov: number }
    | undefined
  function switchTo(m: Mode, instant = false) {
    // A time-based move makes the last few centimetres predictable on slower GPUs.
    flight =
      m === 'Mac' || (m !== mode && m !== 'Toss') || m === 'Shelf'
        ? {
            start: performance.now(),
            duration: instant ? 0 : m === 'Mac' ? 720 : m === 'Shelf' && mode === 'Shelf' ? 420 : 540,
            position: camera.position.clone(),
            orientation: camera.quaternion.clone(),
            fov: camera.fov,
          }
        : undefined
    mode = m
    env.screen.visible = true
    macReady = false
    keys.clear()
    cancelHold()
    pointers.clear()
    showTip(null)
    send('mode', m)
    resetBall()
    if (m === 'Walk') {
      walkPos.set(0, 1.56, 2.7)
      walkFov = 55
    }
    yaw = m === 'Orbit' ? openingAngle : 0
    pitch = 0
    distance = homeDistance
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

  // Fill from the shelf LEDs keeps the jackets legible, with extra light for inspection.
  function inspectionLight(book: T.Group, intensity: number) {
    book.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh)) return
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (m instanceof T.MeshLambertMaterial && m.map) {
          if (!m.emissiveMap) {
            m.emissiveMap = m.map
            m.needsUpdate = true
          }
          m.emissive.setScalar(intensity)
        }
      }
    })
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
    if (b.backCover && !o.userData.rear) {
      const front = o.children[0]
      const { d, h, w } = o.userData
      const rear = rearJacket(b, d, h, () => {
        if (o === selected) inspectionLight(o, 0.14 + 0.35 * light)
        dirty = true
      })
      rear.position.x = -w / 2 - front.position.x - 0.0006
      front.add(rear)
      o.userData.rear = true
    }
    selected = o
    inspectionLight(o, 0.14 + 0.35 * light)
    o.userData.returning = false
    o.children[0].castShadow = false
    bookYaw = bookPitch = 0
    dirty = shadow = true
    showTip(null)
  }
  function close() {
    if (selected) {
      inspectionLight(selected, 0.02 + 0.15 * light)
      selected.userData.returning = true
      selected = null
      dirty = shadow = true
    }
  }
  function activate(o: T.Object3D | null) {
    if (!o) return
    const { action, book, row: i } = o.userData
    showTip(null)
    if (action === 'door') {
      if (mode === 'Walk' && doorOpen && walkPos.z > threshold) {
        send('notice', 'Step back into the library to close the door')
        return
      }
      doorOpen = !doorOpen
      dirty = true
      return
    }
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
  let holdTimer = 0
  function cancelHold() {
    window.clearTimeout(holdTimer)
  }
  function zoom(step: number) {
    if (mode === 'Orbit') distance = clamp(distance + step, 3.8, 7.42)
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
      cancelHold()
      if (!moved && !selected && e.pointerType === 'touch' && mode !== 'Toss') {
        holdTimer = window.setTimeout(() => {
          const object = pick(e)
          if (object) {
            moved = true
            showTip(object, e)
          }
        }, 480)
      }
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
      cancelHold()
      if (hover) showTip(null)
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
      cancelHold()
      if (e.pointerType === 'touch') showTip(null)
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
      cancelHold()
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
    if (on) {
      if (!keys.size) send('move')
      keys.add(k)
    } else keys.delete(k)
    dirty = true
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!document.querySelector('[role=dialog]') && mode === 'Walk') key(e.key.toLowerCase(), true)
    },
    opts,
  )
  window.addEventListener('keyup', (e) => key(e.key.toLowerCase(), false), opts)
  window.addEventListener('blur', () => keys.clear(), opts)
  function resize() {
    macReady = false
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let lastSecond = -1
  function tick(now: number) {
    const second = Math.floor(Date.now() / 1000)
    if (
      second !== lastSecond &&
      document.visibilityState === 'visible' &&
      !el.parentElement?.classList.contains('hidden')
    ) {
      env.updateClock(new Date())
      lastSecond = second
      if (mode === 'Orbit' || mode === 'Walk') dirty = true
    }
    raf = requestAnimationFrame(tick)
    if (!width || !height || (!dirty && !keys.size && shot < 0)) {
      time = now
      return
    }
    const dt = clamp((now - time) / 1000, 0.001, shot < 0 ? 0.1 : 0.15)
    time = now
    dirty = false
    const t =
      first || reduced.matches || (mode === 'Mac' && !env.screen.visible && !macReady)
        ? 1
        : 1 - Math.exp(-dt * 9)
    if (swing !== Number(doorOpen)) {
      const step = reduced.matches ? 1 : dt / 0.68
      swing = clamp(swing + (doorOpen ? step : -step), 0, 1)
      env.hinge.rotation.y = (T.MathUtils.smoothstep(swing, 0, 1) * Math.PI) / 2
      dirty = shadow = true
    }
    if (mode === 'Walk' && !selected && keys.size) {
      const pressed = (k: string) => +keys.has(k)
      const v = vec(pressed('d') - pressed('a'), 0, pressed('s') - pressed('w'))
        .normalize()
        .applyAxisAngle(vec(0, 1, 0), yaw)
        .multiplyScalar(dt * 1.88)
      yaw += (pressed('arrowleft') - pressed('arrowright')) * dt * 1.7
      pitch = clamp(pitch + (pressed('arrowup') - pressed('arrowdown')) * dt, -1.15, 1.05)
      const valid = (x: number, z: number) => {
        if (z > threshold) {
          const depth = z - doorZ
          if (swing < 1 || depth > 2.16) return false
          if (depth < 0.32) return Math.abs(x) < 0.34
          // The open leaf is on the right in world space, the plant on the left.
          return x < (depth < 1.56 ? 0.34 : 1.25) && x > -1.25 && Math.hypot(depth - 1.86, x + 0.96) > 0.53
        }
        if (Math.abs(x) > 3.72 || z < -1.29) return false
        // Expand each footprint by the walker's clearance, in its own local axes.
        const outside = (cx: number, cz: number, yaw: number, halfW: number, halfD: number) => {
          const dx = x - cx,
            dz = z - cz,
            c = Math.cos(yaw),
            s = Math.sin(yaw)
          return Math.abs(dx * c - dz * s) > halfW + 0.19 || Math.abs(dx * s + dz * c) > halfD + 0.19
        }
        return (
          outside(-2.42, 0.52, 0.37, 0.76, 0.64) &&
          outside(2.689, -1.332, -0.092, 1.09, 0.51) &&
          Math.hypot(x - floorPlant.x, z - floorPlant.z) > 0.52 &&
          Math.hypot(x - readingLamp.x, z - readingLamp.z) > 0.53 &&
          Math.hypot(x - 2.06, z + 0.175) > 0.63 &&
          Math.hypot(x - binX, z - binZ) > 0.45 &&
          Math.hypot(x + 0.96, z - 0.49) > 0.6
        )
      }
      if (valid(walkPos.x + v.x, walkPos.z)) walkPos.x += v.x
      if (valid(walkPos.x, walkPos.z + v.z)) walkPos.z += v.z
    }
    let fov: number
    if (mode === 'Mac') {
      // Keep the full housing and stand in frame. The lens is parallel to the glass.
      const frameWidth = Math.min(width * 0.91, height * 0.956)
      const depth = 1310
      const panelWidth = env.screen.geometry.parameters.width
      fov = T.MathUtils.radToDeg(2 * Math.atan((panelWidth * height) / (2 * depth * frameWidth)))
      goal.copy(env.screen.localToWorld(vec(0, -103, depth)))
    } else if (mode === 'Orbit') {
      // In portrait, look across the bookcase with room for the left window.
      // Pan the target as well as turning to reach the chair and desk.
      const portrait = 1 - T.MathUtils.smoothstep(camera.aspect, 0.58, 1.2)
      const angle = yaw + portrait * 0.309
      const radius = distance + portrait * 0.196
      const halfHeight = clamp(0.757 / camera.aspect, 0.352, Math.max(0.577, 0.266 / camera.aspect))
      fov = T.MathUtils.radToDeg(2 * Math.atan(halfHeight))
      goal.set(
        clamp(radius * Math.sin(angle), -3.74, 3.74),
        clamp(2.32 - 0.12 * portrait + pitch * distance, 1.77, 3.27),
        -1.83 + radius * Math.cos(angle),
      )
      const pan = clamp((yaw - openingAngle) * 10, -2.6, 3.8)
      target.set(-0.38 + portrait * (pan - 0.52), 1.22 + 0.12 * portrait, -1.83)
    } else if (mode === 'Walk') {
      goal.copy(walkPos)
      fov = walkFov
    } else if (mode === 'Shelf') {
      const x = shelfPosition(row).x + slide,
        y = shelfPosition(row).y + 0.194
      fov = 40
      goal.set(
        x,
        y + 0.06,
        shelfZ +
          (clamp(
            2.09 / camera.aspect,
            0.96,
            camera.aspect < 0.85 ? Math.min(2.32, 1.04 / camera.aspect) : 1.54,
          ) *
            distance) /
            homeDistance,
      )
      target.set(x, y, shelfZ)
    } else {
      fov = 46
      goal.set(2.95, 1.54, 3.01)
      target.set(2.99, 0.65, 0.21)
    }
    if (mode === 'Mac') rotation.setFromQuaternion(env.screen.getWorldQuaternion(new T.Quaternion()), 'YXZ')
    else if (mode === 'Walk') rotation.set(pitch, yaw, 0, 'YXZ')
    else rotation.setFromRotationMatrix(new T.Matrix4().lookAt(goal, target, vec(0, 1, 0)))
    const q = new T.Quaternion().setFromEuler(rotation)
    if (flight) {
      const u = !flight.duration || reduced.matches ? 1 : clamp((now - flight.start) / flight.duration, 0, 1)
      const ease = u * u * (3 - 2 * u)
      camera.position.lerpVectors(flight.position, goal, ease)
      camera.quaternion.slerpQuaternions(flight.orientation, q, ease)
      camera.fov = T.MathUtils.lerp(flight.fov, fov, ease)
      if (u === 1) flight = undefined
      else dirty = true
    } else {
      camera.position.lerp(goal, t)
      camera.quaternion.slerp(q, mode === 'Walk' ? Math.min(1, t * 2) : t)
      camera.fov = T.MathUtils.lerp(camera.fov, fov, t)
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (
      camera.position.distanceToSquared(goal) > 0.000001 ||
      camera.quaternion.angleTo(q) > 0.0002 ||
      Math.abs(camera.fov - fov) > 0.002
    )
      dirty = true
    if (mode === 'Mac' && !macReady && !flight) {
      // Measure the actual projected display after the camera lands, including on resize.
      const { width: w, height: h } = env.screen.geometry.parameters
      const a = env.screen.localToWorld(vec(-w / 2, h / 2)).project(camera)
      const b = env.screen.localToWorld(vec(w / 2, -h / 2)).project(camera)
      env.screen.visible = false
      send('desktop', {
        left: ((1 + a.x) * width) / 2,
        top: ((1 - a.y) * height) / 2,
        width: ((b.x - a.x) * width) / 2,
        height: ((a.y - b.y) * height) / 2,
      })
      macReady = true
    }
    if (light !== night || first) {
      light = reduced.matches ? night : T.MathUtils.lerp(light, night, 1 - Math.exp(-dt * 14))
      if (Math.abs(light - night) < 0.005) light = night
      env.light(light)
      for (const book of objects.values())
        inspectionLight(book, book === selected ? 0.14 + 0.35 * light : 0.02 + 0.15 * light)
      if (light !== night) dirty = true
    }
    for (const o of objects.values()) {
      const resetQ = o.userData.rest as T.Quaternion
      const home = o.userData.home as T.Vector3
      if (o === selected) {
        const mobile = width <= 740 && (height > 460 || width < height),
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
          !o.userData.returning &&
          o.quaternion.equals(resetQ)
        )
          continue
        const pos = vec(home.x, home.y, z)
        if (o.children[0].castShadow && Math.abs(o.position.z - z) > 0.0001) shadow = true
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
          if (o.userData.returning) {
            o.userData.returning = false
            o.children[0].castShadow = true
            shadow = true
          }
        } else dirty = true
      }
    }
    if (shot >= 0 && physics) {
      const inside = physics.step(dt)
      shot += dt
      shadow = true
      ball.position.copy(physics.body.position)
      ball.quaternion.copy(physics.body.quaternion)
      if (!scored && inside) {
        scored = true
        send('score')
      }
      if (shot > 2.65 || physics.body.position.z < -2.3) resetBall()
    }
    if (shadow) {
      renderer.shadowMap.needsUpdate = true
      shadow = false
    }
    view.render(scene)
    first = false
  }
  tick(time)
  return {
    switchTo,
    focus,
    close,
    inspect,
    flip(showBack: boolean) {
      if (selected) {
        bookPitch = 0
        bookYaw = showBack ? Math.PI : 0
        dirty = true
      }
    },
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
      if (night === +value) return
      night = +value
      env.redraw()
    },
    pause() {
      cancelHold()
      keys.clear()
      pointers.clear()
      showTip(null)
    },
    destroy() {
      cancelHold()
      abort.abort()
      ro.disconnect()
      cancelAnimationFrame(raf)
      view.dispose()
      env.dispose()
      dispose(scene)
      renderer.dispose()
    },
  }
}
export type Engine = ReturnType<typeof build>
