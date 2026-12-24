import * as C from 'cannon-es'

// The library only needs a physics world when the first paper ball is thrown.
export function paperToss(binX: number, binZ: number) {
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
  fixed(2.689, 0.917, -1.332, 2.18, 0.108, 1.02, -0.092)
  fixed(3.393, 0.48, -1.267, 0.61, 0.79, 0.87, -0.092)
  fixed(2.06, 0.595, -0.175, 0.68, 0.16, 0.68, 0.24)
  fixed(2.14, 1.012, 0.145, 0.774, 0.24, 0.085, 0.24)
  fixed(2.66, 1.45, -1.473, 1.068, 0.694, 0.045, -0.172)
  fixed(-0.38, 1.4, -1.89, 4, 2.8, 0.62)
  fixed(-2.42, 0.65, 0.52, 1.51, 0.76, 1.15, 0.37)
  fixed(-0.96, 0.67, 0.49, 0.72, 0.075, 0.72)
  fixed(-4.04, 1.6, 0, 0.1, 4, 8)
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

  world.addBody(body)
  return {
    body,
    launch(dx: number, dy: number) {
      body.position.set(2.95, 0.792, 1.67)
      body.velocity.set(dx * 6 + 0.122, 1.68 + dy * 4, -1.82 - dy * 2.55)
      body.angularVelocity.set(-7, 4, 2)
      body.quaternion.set(0, 0, 0, 1)
    },
    step(dt: number) {
      world.step(1 / 120, dt, 18)
      return (
        body.velocity.y < 0 &&
        body.position.y < 0.433 &&
        Math.hypot(body.position.x - binX, body.position.z - binZ) < 0.18
      )
    },
  }
}
