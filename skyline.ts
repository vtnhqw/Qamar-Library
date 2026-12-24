import * as T from 'three'
import { paint, rand, type C } from './art'

// Project the same two layers through both panes. The nearer rooftops
// shift against the distant skyline as the viewer moves.
function panorama(night: boolean, near: boolean) {
  const w = 4096,
    h = 1536
  const material = paint(
    2560,
    960,
    (c: C) => {
      c.scale(0.625, 0.625)
      const r = rand(430)
      if (!near) {
        const sky = c.createLinearGradient(0, 0, 0, 1030)
        const tones = night
          ? ['#040a29', '#152265', '#783f98', '#df679c', '#ff9a82']
          : ['#368adc', '#82cdf9', '#ffe1bc', '#ffae84', '#ec927b']
        ;[0, 0.41, 0.68, 0.81, 1].forEach((t, i) => sky.addColorStop(t, tones[i]))
        c.fillStyle = sky
        c.fillRect(0, 0, w, h)
        for (let j = 0; j < 1700; j++) {
          const x = r() * w,
            y = r() * 680,
            s = r() * 2.6
          if (night) {
            c.fillStyle = 'rgba(224,241,255,' + (1 - y / 740) * 0.94 + ')'
            c.fillRect(x, y, s, s)
          }
        }
        {
          const x = 1935,
            y = night ? 570 : 610
          const glow = c.createRadialGradient(x, y, 26, x, y, 240)
          glow.addColorStop(0, night ? '#b7caff77' : '#fffbd6fc')
          glow.addColorStop(1, '#ffc09500')
          c.fillStyle = glow
          c.fillRect(x - 240, y - 240, 480, 480)
          c.fillStyle = night ? '#f0f6ff' : '#fffde0'
          c.beginPath()
          c.arc(x, y, night ? 33 : 51, 0, 7)
          c.fill()
        }
        for (let j = 0; j < 40; j++) {
          const x = r() * w,
            y = 340 + r() * 370
          c.fillStyle = night ? '#af91fa12' : '#fff9ee38'
          for (let k = 0; k < 9; k++) {
            c.beginPath()
            c.ellipse(x + r() * 255, y + r() * 15, 10 + r() * 88, 1 + r() * 11, 0, 0, 7)
            c.fill()
          }
        }
        for (let l = 0; l < 3; l++) {
          c.fillStyle = night ? ['#7e519e', '#544585', '#393a71'][l] : ['#ddadac', '#b298ac', '#8387a5'][l]
          c.beginPath()
          c.moveTo(0, h)
          for (let x = 0; x <= w; x += 4)
            c.lineTo(
              x,
              714 +
                l * 39 +
                45 * Math.sin(x / 115 + l * 4) +
                25 * Math.sin(x / 67) +
                10 * Math.sin(x / 19 + l) +
                r() * 6,
            )
          c.lineTo(w, h)
          c.fill()
        }
      }
      const palette = night
        ? ['#29255a', '#202052', '#101a3e', '#17183d', '#142442']
        : ['#8496b9', '#7188a8', '#506e8b', '#435978', '#54648a']
      for (let layer = near ? 2 : 0; layer < (near ? 3 : 2); layer++) {
        let x = -10
        while (x < w) {
          const width = Math.round((near ? 65 : 18 + layer * 14) * (1 + r() * 1.4))
          const y = Math.round(
            (near ? 994 : 755 + layer * 65) - r() * (near ? 115 : 140) - (r() > 0.84 ? 102 : 0),
          )
          const neon = ['#26f6ff', '#ff60c5', '#ae95ff', '#ffbb70'][Math.floor(r() * 4)]
          const front = width * 0.73
          c.fillStyle = palette[layer + Math.floor(r() * 2)]
          c.fillRect(x, y, width, h - y)
          c.fillRect(x + width * 0.17, y - 13, width * 0.49, 14)
          c.fillStyle = night ? '#08113088' : '#273b5566'
          c.fillRect(x + front, y, width - front, h - y)
          if (r() > 0.61) {
            const mast = 26 + r() * 83
            c.fillRect(x + front / 2, y - mast, 2, mast)
            c.fillStyle = night ? '#ff5979' : '#ffffff'
            c.fillRect(x + front / 2 - 1, y - mast, 4, 4)
          }
          const spacing = near ? 13 : 7
          for (let v = y + 7; v < h; v += spacing) {
            for (let u = x + 4; u < x + width - 5; u += spacing) {
              let val = r()
              c.fillStyle = night
                ? val > 0.89
                  ? neon
                  : val > 0.73
                    ? '#ffdbc2'
                    : val > 0.25
                      ? '#607bba55'
                      : '#080d2844'
                : val > 0.75
                  ? '#ffe7ca99'
                  : '#b5e4ff48'
              c.fillRect(u, v, spacing * 0.65, spacing * 0.42)
            }
          }
          if (r() > 0.48) {
            c.save()
            c.fillStyle = night ? neon : '#ffdac1'
            if (night) {
              c.shadowBlur = 13
              c.shadowColor = neon
            }
            c.fillRect(x, y, front, 3)
            c.fillRect(x + front - 3, y, 3, 74 + width)
            c.restore()
          }
          x += width + Math.floor(r() * 12)
        }
      }
    },
    false,
  )
  const texture = material.map!
  material.dispose()
  texture.wrapS = T.RepeatWrapping
  return texture
}
export function skyline() {
  const maps = [panorama(false, false), panorama(true, false), panorama(false, true), panorama(true, true)]
  const material = new T.ShaderMaterial({
    uniforms: {
      day: { value: maps[0] },
      night: { value: maps[1] },
      dayNear: { value: maps[2] },
      nightNear: { value: maps[3] },
      blend: { value: 0 },
    },
    vertexShader: `varying vec3 point;
 void main(){vec4 world=modelMatrix*vec4(position,1.);point=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader: `varying vec3 point;
 uniform sampler2D day,night,dayNear,nightNear;
 uniform float blend;
 vec2 projectSky(vec3 ray,float distanceOut){
 vec3 p=point+ray*distanceOut;
 float a=atan(p.x,-p.z);
 return vec2(.73+a*.26,.53+atan(p.y-1.55,length(p.xz))*.69);
 }
 void main(){
 vec3 ray=normalize(point-cameraPosition);
 vec2 farUV=projectSky(ray,60.);
 vec2 closeUV=projectSky(ray,5.);
 vec4 back=mix(texture2D(day,farUV),texture2D(night,farUV),blend);
 vec4 front=mix(texture2D(dayNear,closeUV),texture2D(nightNear,closeUV),blend);
 gl_FragColor=vec4(mix(back.rgb,front.rgb,front.a),1.);
 #include <colorspace_fragment>
 }`,
  })
  material.addEventListener('dispose', () => maps.forEach((t) => t.dispose()))
  return material
}
