import * as T from 'three'

// The downtown and residential panoramas wrap around the same world axis.
// Angular scale stays constant across each photo, including the outer panes.
export function skyline(invalidate: () => void) {
  const loader = new T.TextureLoader()
  const maps = ['kl-day', 'kl-night', 'district-day', 'district-night'].map((name) => {
    const map = loader.load('/room/' + name + '.webp', invalidate)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  })
  const material = new T.ShaderMaterial({
    uniforms: {
      day: { value: maps[0] },
      night: { value: maps[1] },
      suburbsDay: { value: maps[2] },
      suburbsNight: { value: maps[3] },
      blend: { value: 0 },
    },
    vertexShader: `
      varying vec3 point;
      varying vec2 pane;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        point = world.xyz;
        pane = uv;
        gl_Position = projectionMatrix * viewMatrix * world;
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      varying vec3 point;
      varying vec2 pane;
      uniform sampler2D day, night, suburbsDay, suburbsNight;
      uniform float blend;

      // Intersect the viewing ray with a vertical cylinder. Translation
      // moves nearby rooftops more than distant towers, with a fixed horizon.
      vec2 cylinder(vec3 viewRay, float radius) {
        vec3 direction = viewRay / length(viewRay.xz);
        float along = dot(cameraPosition.xz, direction.xz);
        float travel = sqrt(radius*radius + along*along - dot(cameraPosition.xz,cameraPosition.xz)) - along;
        vec3 p = cameraPosition + direction * travel;
        return vec2(atan(-p.z, -p.x), (p.y - 1.56) / radius);
      }

      vec3 district(vec2 uv) {
        return mix(texture2D(suburbsDay,uv).rgb, texture2D(suburbsNight,uv).rgb, blend);
      }

      void main() {
        vec3 ray = normalize(point - cameraPosition);
        vec2 city = cylinder(ray, 480.);
        vec2 center = vec2(.76 + (city.x - .79) / 1.68, .678 + city.y * 1.79);
        vec3 downtown = mix(texture2D(day,center).rgb, texture2D(night,center).rgb, blend);

        // The two ends of the second photo meet the western and eastern
        // edges of KLCC. The cut in its middle is hidden behind downtown.
        float side = city.x > .35 ? (city.x - .949) / 3.08 : 1. + (city.x + .244) / 3.08;
        vec2 hills = vec2(side, .652 + city.y);
        // Keep a short join on the buildings and a wider blend through clouds.
        float feather = mix(.013,.137,smoothstep(.487,.715,center.y));
        float edge = min(center.x, 1. - center.x);
        float core = smoothstep(.001,feather,edge);
        float altitude = smoothstep(.08,.92,city.y);
        vec3 blue = mix(vec3(.08,.26,.59), vec3(.002,.007,.04), blend) * (1. - .6*altitude);
        downtown = mix(downtown, blue, smoothstep(.888,1.,center.y));
        vec3 suburbs = mix(district(hills), blue, smoothstep(.84,1.,hills.y));

        // Continue into the residential treetops below the apartment. Use
        // the supplied panoramas instead of an unavailable ground image.
        vec2 nearby = cylinder(ray, 180.);
        vec3 foreground = district(vec2(clamp(side, .01, .99),
          .025 + .085 * exp(min(0., nearby.y + .3))));
        downtown = mix(foreground, downtown, smoothstep(.014,.086,center.y));
        suburbs = mix(foreground, suburbs, smoothstep(.014,.086,hills.y));
        vec3 color = mix(suburbs, downtown, core);
        color *= mix(1.48,1.15,blend);
        color += mix(vec3(.014,.019,.024),vec3(.001,.002,.006),blend);

        // The glass picks up the ceiling light and a soft grazing reflection.
        vec3 n = normalize(cross(dFdx(point), dFdy(point)));
        vec3 reflected = reflect(ray,n);
        vec3 toLight = vec3(-1.87,3.44,-.44) - point;
        float alignment = max(dot(reflected,normalize(toLight)), 0.);
        float miss = (1. - alignment) * dot(toLight,toLight);
        float fresnel = pow(1. - abs(dot(ray,n)), 4.);
        color += vec3(1.,.74,.48) * (.016 + .055 * blend + .09 * fresnel)
               * (exp(-miss * 13.) + .25 * exp(-miss * 2.));
        color += mix(vec3(.084,.102,.125),vec3(.056,.031,.02),blend) * fresnel;
        vec2 border = min(pane, 1. - pane);
        color *= .75 + .25 * smoothstep(0.,.018,min(border.x,border.y));
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  material.addEventListener('dispose', () => maps.forEach((t) => t.dispose()))
  return material
}
