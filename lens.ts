import * as T from 'three'

// Keep the scene linear until the final pass. Reuse its depth and mip chain
// for contact shading and light scatter without redrawing any geometry.
export function lens(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, lowPower: boolean) {
  const size = new T.Vector2()
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  if (!hdr) renderer.toneMapping = T.ACESFilmicToneMapping
  const target = hdr
    ? new T.WebGLRenderTarget(1, 1, {
        type: T.HalfFloatType,
        depthTexture: new T.DepthTexture(1, 1),
        minFilter: T.LinearMipmapLinearFilter,
        generateMipmaps: true,
        samples: Math.min(lowPower ? 2 : 4, renderer.capabilities.maxSamples),
      })
    : null
  const shade = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, format: T.RedFormat })
  const vertexShader = `
    varying vec2 coord;
    void main(){
      coord = uv;
      gl_Position = vec4(position.xy, 0., 1.);
    }`
  const occlusion = new T.ShaderMaterial({
    uniforms: {
      depth: { value: target?.depthTexture },
      size: { value: size },
      clip: { value: new T.Vector2(camera.near, camera.far) },
      focal: { value: 1 },
    },
    defines: { PAIRS: lowPower ? 7 : 12 },
    depthTest: false,
    depthWrite: false,
    vertexShader,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D depth;
      uniform vec2 size, clip;
      uniform float focal;
      float distanceToEye(vec2 uv) {
        float d = texture2D(depth, uv).r;
        return clip.x * clip.y / mix(clip.y, clip.x, d);
      }
      // Opposing samples cancel the slope on the floor and other flat surfaces.
      // Restrict the range to avoid dark halos behind distant silhouettes.
      float contact() {
        float center = distanceToEye(coord);
        float angle = 6.28318 * fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec2 dir = vec2(cos(angle), sin(angle));
        float scale = center / focal;
        float width = clamp(.26 / scale, 9., 44.);
        float sum = 0.;
        for (int i = 0; i < PAIRS; i++) {
          float s = (float(i) + .5) / float(PAIRS);
          float radius = 2.4 + s*s*width;
          vec2 offset = dir * radius / size;
          vec2 h = center - vec2(distanceToEye(coord+offset), distanceToEye(coord-offset));
          vec2 slope = h / (radius*scale);
          vec2 weight = 1. - smoothstep(vec2(.035),vec2(.44),abs(h));
          vec2 coverage = slope * inversesqrt(1. + slope*slope);
          sum += max(0., dot(coverage,weight) - .12);
          dir = mat2(.36236,.93204,-.93204,.36236) * dir;
        }
        return max(.33, 1. - 1.55 * sum / float(PAIRS));
      }
      void main() {
        gl_FragColor = vec4(vec3(contact()), 1.);
      }`,
  })
  const filter = new T.ShaderMaterial({
    uniforms: {
      frame: { value: target?.texture },
      shadow: { value: shade.texture },
      size: { value: size },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D frame, shadow;
      uniform vec2 size;
      void main(){
        vec3 color = textureLod(frame, coord, 0.).rgb;
        vec3 local = textureLod(frame, coord, 3.7).rgb;
        vec3 wide = textureLod(frame, coord, 5.8).rgb;
        vec3 glow = .52 * local + .48 * wide;
        // Bilinear taps on a half-resolution mask suppress the sampling grain.
        vec2 d = vec2(1.44) / size;
        float ao = texture2D(shadow,coord+d).r + texture2D(shadow,coord-d).r
                 + texture2D(shadow,coord+vec2(-d.x,d.y)).r
                 + texture2D(shadow,coord+vec2(d.x,-d.y)).r;
        color *= .25 * ao;
        color += .15 * max(glow - .29, vec3(0.));
        vec2 corner = coord - .5;
        color *= 1.01 - .87 * dot(corner, corner);

        // Smooth highlight roll-off with cooler shadow detail.
        color = max(color, vec3(0.));
        color = (color * (1.74 * color + .134)) / (color * (1.56 * color + .71) + .14);
        float luma = dot(color, vec3(.2126,.7152,.0722));
        color = mix(vec3(luma), color, 1.025);
        color += vec3(.002,.004,.007) * (1. - smoothstep(0., .36, luma));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), filter)
  quad.frustumCulled = false
  const screen = new T.Camera()
  return {
    render(scene: T.Scene) {
      if (!target) return renderer.render(scene, camera)
      renderer.getDrawingBufferSize(size)
      target.setSize(size.x, size.y)
      shade.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2))
      occlusion.uniforms.focal.value = 0.5 * size.y * camera.projectionMatrix.elements[5]
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      quad.material = occlusion
      renderer.setRenderTarget(shade)
      renderer.render(quad, screen)
      quad.material = filter
      renderer.setRenderTarget(null)
      renderer.render(quad, screen)
    },
    dispose() {
      target?.dispose()
      quad.geometry.dispose()
      shade.dispose()
      occlusion.dispose()
      filter.dispose()
    },
  }
}
