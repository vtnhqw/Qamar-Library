import * as T from 'three'

// For static furniture we can measure clearance once, looking up from the receiving
// surface. Nearby geometry blocks more of the sky than a distant shelf or tabletop.
// Store this in the indirect-light channel, separate from directional lamp shadows.
export function bakeContacts(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  receivers: T.Mesh[],
  resolution: number,
  radius: number,
) {
  scene.updateMatrixWorld(true)
  const bounds = new T.Box3().setFromObject(receivers[0])
  const center = bounds.getCenter(new T.Vector3())
  const span = bounds.getSize(new T.Vector3())
  const height = bounds.max.y
  const margin = 0.012
  const camera = new T.OrthographicCamera(
    -span.x / 2,
    span.x / 2,
    span.z / 2,
    -span.z / 2,
    0,
    radius + margin,
  )
  camera.up.set(0, 0, 1)
  camera.position.set(center.x, height - margin, center.z)
  camera.lookAt(center.x, height + 1, center.z)

  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide })
  const elevations = new T.WebGLRenderTarget(resolution, resolution)
  const result = new T.WebGLRenderTarget(resolution, resolution, { depthBuffer: false })
  const filter = new T.ShaderMaterial({
    uniforms: {
      heights: { value: elevations.texture },
      reach: { value: new T.Vector2(radius / span.x, radius / span.z) },
      offset: { value: margin / radius },
    },
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D heights;
      uniform vec2 reach;
      uniform float offset;
      void main() {
        float center = texture2D(heights,coord).r;
        float blocked = 0.;
        // A sunflower spiral samples all directions, densely near each foot.
        float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec2 dir = vec2(cos(angle),sin(angle));
        for (int i=0; i<48; i++) {
          float t=(float(i)+0.5)/48.;
          float r=.009 + t*t;
          float h=(1.-texture2D(heights,coord+dir*reach*r).r)*(1.+offset)-offset;
          blocked += 1.-smoothstep(.10*r, min(.98,2.9*r+.01), h);
          dir = mat2(-.73736888,.67549029,-.67549029,-.73736888)*dir;
        }
        gl_FragColor=vec4(vec3(max(.08,1.-blocked*(1.82/48.)-.14*center*center)),1.);
      }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), filter)
  quad.frustumCulled = false
  const previousTarget = renderer.getRenderTarget()
  const previousMaterial = scene.overrideMaterial
  const hidden: T.Mesh[] = []
  scene.traverseVisible((o) => {
    if (o instanceof T.Mesh && (!o.castShadow || receivers.includes(o))) hidden.push(o)
  })
  try {
    hidden.forEach((o) => (o.visible = false))
    scene.overrideMaterial = depth
    renderer.setRenderTarget(elevations)
    renderer.render(scene, camera)
    renderer.setRenderTarget(result)
    renderer.render(quad, camera)
  } finally {
    renderer.setRenderTarget(previousTarget)
    scene.overrideMaterial = previousMaterial
    hidden.forEach((o) => (o.visible = true))
    quad.geometry.dispose()
    filter.dispose()
    elevations.dispose()
    depth.dispose()
  }

  result.texture.channel = 1
  const v = new T.Vector3()
  for (const mesh of receivers) {
    const pos = mesh.geometry.getAttribute('position')
    const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
      uv.setXY(i, (v.x - bounds.min.x) / span.x, (v.z - bounds.min.z) / span.z)
    }
    mesh.geometry.setAttribute('uv1', uv)
    if (mesh.material instanceof T.MeshLambertMaterial || mesh.material instanceof T.MeshStandardMaterial)
      mesh.material.aoMap = result.texture
  }
  return result
}
