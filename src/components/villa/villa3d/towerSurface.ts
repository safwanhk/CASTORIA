import * as THREE from "three";
import { LAYER_METRES, WATER_LAYER } from "@/components/villa/villa3d/surfaceLayers";
import { BUILDING } from "@/data/venues";

/** Height of the lake under the tower. */
export const WATER_Y = -15.5;

/** Where the moonlight comes from. */
export const MOON = new THREE.Vector3(-0.46, 0.66, 0.6).normalize();

/** Values every surface shares: one object, so one change reaches them all. */
export const shared = {
  uTime: { value: 0 },
  uLayers: { value: null as THREE.Texture | null },
  uMoon: { value: MOON },
  uShadowMap: { value: null as THREE.Texture | null },
  uShadowMatrix: { value: new THREE.Matrix4() },
  uMirror: { value: null as THREE.Texture | null },
  uMirrorMatrix: { value: new THREE.Matrix4() },
  /** x = height of the mirrored plane, y = 1 while the mirror is live */
  uMirrorPlane: { value: new THREE.Vector2(0, 0) },
};

/** Pieces of shader used by the tower, the lake and the mist alike. */
export const COMMON = /* glsl */ `
  precision highp sampler2DArray;
  uniform float uTime;
  uniform sampler2DArray uLayers;
  uniform vec3 uMoon;
  const vec3 MOONLIGHT = vec3(0.50, 0.62, 1.0);

  float n2(vec2 p) { return texture(uLayers, vec3(p, ${WATER_LAYER.toFixed(1)})).b; }

  // Night sky seen in reflections; roughness softens it
  vec3 skyLight(vec3 r, float rough) {
    vec3 c = mix(vec3(0.030, 0.018, 0.105), vec3(0.008, 0.007, 0.038), smoothstep(-0.05, 0.75, r.y));
    c = mix(vec3(0.018, 0.010, 0.065), c, smoothstep(-0.4, 0.05, r.y));
    float m = max(dot(r, uMoon), 0.0);
    c += MOONLIGHT * (pow(m, mix(700.0, 7.0, sqrt(rough))) * mix(5.0, 0.16, sqrt(rough)));
    return c;
  }

  // Mist that pools on the lake and thins with height, drifting slowly.
  // The integral along the view ray is exact for an exponential falloff.
  vec4 mist(vec3 eye, vec3 p) {
    vec3 d = p - eye;
    float len = length(d);
    float k = 0.26;
    float base = float(${WATER_Y.toFixed(1)});
    float a = exp(-k * max(eye.y - base, 0.0)), b = exp(-k * max(p.y - base, 0.0));
    float dy = d.y;
    float sum = abs(dy) < 0.01 ? b : (a - b) / (k * dy);
    float drift = n2(p.xz * 0.011 + uTime * vec2(0.0013, 0.0007)) + n2(p.xz * 0.027 - uTime * vec2(0.0016, 0.001));
    float amount = 1.0 - exp(-max(sum, 0.0) * len * 0.030 * clamp(drift * 2.4 - 1.4, 0.15, 2.0));
    amount = max(amount, 1.0 - exp(-max(len - 170.0, 0.0) * 0.0075));
    // Lit by the building: warm-violet close in, night blue far out
    float near = exp(-length(p.xz) * 0.028);
    vec3 col = mix(vec3(0.010, 0.009, 0.042), vec3(0.075, 0.034, 0.165), near);
    return vec4(col, clamp(amount, 0.0, 0.96));
  }
`;

const VERT = /* glsl */ `
  attribute vec4 color;
  attribute vec4 _surf;
  uniform float uGain;
  uniform float uBob;
  varying vec3 vLight;
  varying vec3 vWorld;
  varying vec3 vPaint;
  varying float vDrop;
  flat varying float vLayer;
  #ifdef HAS_NORMAL
    varying vec3 vN;
  #endif
  void main() {
    vLight = color.rgb * color.rgb * color.a * 8.0 * uGain;
    vPaint = _surf.rgb * _surf.rgb;
    vLayer = floor(_surf.a * 255.0 + 0.5);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vDrop = uBob;
    #ifdef HAS_NORMAL
      vN = mat3(modelMatrix) * normal;
    #endif
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAG = /* glsl */ `
  ${COMMON}
  uniform sampler2D uShadowMap;
  uniform mat4 uShadowMatrix;
  uniform sampler2D uMirror;
  uniform mat4 uMirrorMatrix;
  uniform vec2 uMirrorPlane;
  uniform float uInside;
  uniform float uRoom;
  uniform vec4 uGrid;
  varying vec3 vLight;
  varying vec3 vWorld;
  varying vec3 vPaint;
  varying float vDrop;
  flat varying float vLayer;
  #ifdef HAS_NORMAL
    varying vec3 vN;
  #endif

  const float METRES[${LAYER_METRES.length}] = float[](${LAYER_METRES.map((m) => m.toFixed(2)).join(", ")});

  // Soft moon shadow: the further the thing casting it, the wider the blur
  float moonShadow(vec3 p, vec3 n) {
    vec4 q = uShadowMatrix * vec4(p + n * 0.09, 1.0);
    if (any(lessThan(q.xy, vec2(0.0))) || any(greaterThan(q.xy, vec2(1.0)))) return 1.0;
    float z = q.z - 0.0012;
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    float block = 0.0, hits = 0.0;
    for (int i = 0; i < 5; i++) {
      float a = turn + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 5.0) * 0.012;
      float d = textureLod(uShadowMap, q.xy + vec2(cos(a), sin(a)) * r, 0.0).r;
      if (d < z) { block += d; hits += 1.0; }
    }
    if (hits < 0.5) return 1.0;
    float wide = clamp((z - block / hits) * 0.09, 0.0006, 0.010);
    float lit = 0.0;
    for (int i = 0; i < SHADOW_TAPS; i++) {
      float a = turn + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / float(SHADOW_TAPS)) * wide;
      lit += step(z, textureLod(uShadowMap, q.xy + vec2(cos(a), sin(a)) * r, 0.0).r);
    }
    return lit / float(SHADOW_TAPS);
  }

  // Light focused by the moving lake surface
  float caustics(vec2 p) {
    float t = uTime * 0.35;
    vec2 q = p * 0.42;
    float c = 1.0;
    for (int i = 0; i < 3; i++) {
      float k = t * (1.0 - 0.35 * float(i));
      q += vec2(cos(k - q.x) + sin(k + q.y), sin(k - q.y) + cos(k + q.x)) * 0.62;
      c *= abs(sin(q.x * 1.3) * cos(q.y * 1.3)) + 0.08;
    }
    return pow(1.0 - pow(c, 0.42), 5.0);
  }

  void main() {
    vec3 V = normalize(cameraPosition - vWorld);

    #ifdef GLASS
      vec3 gn = normalize(vN);
      if (dot(gn, V) < 0.0) gn = -gn;
      // Real panes are never perfectly flat
      vec2 warp = (texture(uLayers, vec3(vWorld.xy * 0.13 + vWorld.zz * 0.13, 7.0)).rg - 0.5) * 0.05;
      gn = normalize(gn + vec3(warp.x, warp.y, warp.x));
      float gf = 0.04 + 0.96 * pow(1.0 - clamp(dot(gn, V), 0.0, 1.0), 5.0);
      vec3 gr = skyLight(reflect(-V, gn), 0.03) * mix(3.0, 1.2, uInside);
      gl_FragColor = vec4(gr * (0.35 + gf) + vec3(0.012, 0.010, 0.035), 0.06 + 0.62 * gf);
    #else

    vec3 flatN = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    #ifdef HAS_NORMAL
      vec3 N = normalize(vN);
    #else
      vec3 N = flatN;
    #endif
    if (dot(N, V) < 0.0 && !gl_FrontFacing) N = -N;

    // Textures are laid along the three world axes and blended on curves
    int layer = int(vLayer + 0.5);
    vec3 P = vWorld - vec3(0.0, vDrop, 0.0);
    vec3 W = pow(abs(N), vec3(8.0));
    W /= W.x + W.y + W.z;
    float s = 1.0 / METRES[layer];
    vec2 floorUv = (layer == 2 || layer == 4) ? (P.xz - uGrid.xy) / uGrid.zw * 0.25 : P.xz * s;
    #ifdef FAST
      // One texture, from the axis the surface faces most
      vec2 uvs = P.xy * s;
      W = vec3(0.0, 0.0, 1.0);
      if (abs(N.x) > abs(N.z) && abs(N.x) > abs(N.y)) { uvs = P.zy * s; W = vec3(1.0, 0.0, 0.0); }
      else if (abs(N.y) > abs(N.z)) { uvs = floorUv; W = vec3(0.0, 1.0, 0.0); }
      vec3 wx = dFdx(vWorld) * s, wy = dFdy(vWorld) * s;
      float lod = 0.5 * log2(max(min(dot(wx, wx), dot(wy, wy)) * 3.0, 1e-9)) + LAYER_LOD;
      vec4 tx = textureLod(uLayers, vec3(uvs, vLayer), max(lod, 0.0));
      vec4 ty = tx, tz = tx;
    #else
      vec4 tx = texture(uLayers, vec3(P.zy * s, vLayer));
      vec4 ty = texture(uLayers, vec3(floorUv, vLayer));
      vec4 tz = texture(uLayers, vec3(P.xy * s, vLayer));
    #endif
    vec4 T = tx * W.x + ty * W.y + tz * W.z;
    vec2 bx = tx.rg * 2.0 - 1.0, by = ty.rg * 2.0 - 1.0, bz = tz.rg * 2.0 - 1.0;
    vec3 bump = vec3(0.0, bx.y, bx.x) * W.x + vec3(by.x, 0.0, by.y) * W.y + vec3(bz.x, bz.y, 0.0) * W.z;
    vec3 B = normalize(N + bump * 0.85);

    // Slow stains and wear, so no two walls match
    float wear = n2(P.xz * 0.043 + P.y * 0.031);
    float tone = clamp(T.b * 2.0, 0.0, 2.0) * mix(0.86, 1.14, clamp(wear * 2.0 - 0.5, 0.0, 1.0));
    float rough = clamp(T.a + (wear - 0.5) * 0.25, 0.05, 1.0);
    bool metal = layer == 5;
    vec3 paint = vPaint * tone;

    // Outside: keep lamp spill from burning out, and let some of the violet go
    vec3 baked = vLight;
    if (uRoom < 0.5) {
      baked /= 1.0 + 1.6 * max(max(baked.r, max(baked.g, baked.b)) - 0.22, 0.0);
      baked = mix(vec3(dot(baked, vec3(0.3, 0.5, 0.2))), baked, 0.74);
    }

    // Baked light already carries bounce and contact shadow; relief leans it
    vec3 lamp = normalize(mix(vec3(0.25, 0.8, 0.35), V, 0.35));
    float relief = clamp(1.0 + 1.5 * dot(B - N, lamp), 0.35, 1.8);
    // Grooves and pits gather less light
    float cavity = mix(1.0, smoothstep(0.1, 0.5, T.b), 0.55);
    vec3 light = baked / max(vPaint, vec3(0.012));
    float glowHere = dot(light, vec3(0.3, 0.5, 0.2));
    vec3 col = baked * tone * relief * cavity * (metal ? 0.8 : 1.0);

    // Moon
    float facing = dot(B, uMoon);
    float shade = 0.0;
    #ifdef SCATTER
      shade = moonShadow(vWorld, vec3(0.0));
      // Subsurface scattering: thin leaves glow when lit from behind
      float through = pow(clamp(dot(-V, uMoon) * 0.5 + 0.5, 0.0, 1.0), 3.0);
      col += vPaint * tone * MOONLIGHT * shade * (0.55 * abs(facing) + 1.1 * through * vec3(0.75, 1.0, 0.45)) * uGainMoon;
      col += vPaint * vec3(0.9, 1.0, 0.35) * glowHere * 0.10 * (1.0 - abs(dot(N, V)));
    #else
      if (dot(N, uMoon) > -0.15) {
        shade = moonShadow(vWorld, N);
        // Cloth lets light bleed past the edge of the shadow
        float wrap = layer == 6 ? 0.35 : 0.0;
        col += paint * MOONLIGHT * max((facing + wrap) / (1.0 + wrap), 0.0) * shade * cavity * uGainMoon;
      }
    #endif

    // Reflections, stronger at a glancing angle (Fresnel)
    float nv = clamp(dot(B, V), 0.0, 1.0);
    vec3 f0 = metal ? clamp(vPaint * 2.2 + 0.12, 0.0, 0.9) : vec3(0.04);
    vec3 F = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - nv, 5.0);
    vec3 R = reflect(-V, B);
    // Rooms reflect their own lamps; outside it is the night sky
    float band = 0.35 + 0.9 * smoothstep(-0.1, 0.9, R.y);
    vec3 room = light * 0.30 * band;
    vec3 around = mix(skyLight(R, rough) * 1.6 + light * 0.05, room, uRoom);

    #ifdef MIRROR
      // Planar reflection on polished floors
      if (uMirrorPlane.y > 0.5 && N.y > 0.9 && abs(vWorld.y - uMirrorPlane.x) < 0.07 && uRoom + uInside > 0.5) {
        vec4 m = uMirrorMatrix * vec4(vWorld, 1.0);
        vec2 muv = m.xy / m.w + (B.xz - N.xz) * 0.035;
        vec3 seen = textureLod(uMirror, muv, 0.4 + rough * 5.0).rgb;
        around = seen * 1.5;
        F = max(F, vec3(0.09 * (1.0 - rough))) + 0.35 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0) * (1.0 - rough);
      }
    #endif
    #ifndef SCATTER
      if (layer != 6 && layer != 7) {
        col += around * F * cavity;
        // Moon highlight (GGX)
        vec3 H = normalize(V + uMoon);
        float a2 = pow(max(rough, 0.12), 4.0);
        float nh = max(dot(B, H), 0.0), q = nh * nh * (a2 - 1.0) + 1.0;
        col += MOONLIGHT * F * min(a2 / (3.14159 * q * q), 24.0) * max(facing, 0.0) * shade * uGainMoon * 0.5;
      }
    #endif

    // Rim light traces the silhouette against the night
    float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.5);
    col += vec3(0.16, 0.12, 0.42) * rim * (1.0 - uRoom) * (0.4 + 0.6 * clamp(N.y + 0.4, 0.0, 1.0)) * 0.55;

    // Light thrown up from the water
    float low = smoothstep(-1.0, -4.0, vWorld.y);
    if (low > 0.0) {
      vec2 cp = vWorld.xz + vWorld.y * vec2(0.55, 0.35);
      float up = 0.25 + 0.75 * clamp(-N.y + 0.35, 0.0, 1.0);
      col += (paint + 0.05) * vec3(0.30, 0.62, 1.0) * caustics(cp) * up * low * 1.5;
    }

    vec4 fog = mist(cameraPosition, vWorld);
    col = mix(col, fog.rgb, fog.a * (1.0 - uInside));
    gl_FragColor = vec4(col, 1.0);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const GLOW_VERT = /* glsl */ `
  attribute vec4 color;
  varying vec3 vLight;
  varying vec3 vWorld;
  void main() {
    vLight = color.rgb * color.rgb * color.a * 8.0;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/** Lamps, signs and light lines. Bright enough to spill over into the bloom. */
const GLOW_FRAG = /* glsl */ `
  ${COMMON}
  uniform float uInside;
  varying vec3 vLight;
  varying vec3 vWorld;
  void main() {
    float peak = max(vLight.r, max(vLight.g, vLight.b));
    vec3 col = vLight * mix(0.8, 1.1, smoothstep(1.2, 2.6, peak - 0.8 * min(vLight.r, vLight.b)));
    vec4 fog = mist(cameraPosition, vWorld);
    col = mix(col, fog.rgb, fog.a * 0.6 * (1.0 - uInside));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Brightness of the baked light, by part of the model. */
const GAIN: Record<string, number> = {
  ext: 3.0,
  sky: 2.7,
  rocks: 2.6,
  lift: 2.8,
  cafe: 1.5,
  gym: 2.05,
  villa: 2.35,
};

/** Floor pattern origin and cell size, so tile joints fall where the paint changes. */
function gridFor(part: string) {
  const { x0, x1, z0, z1 } = BUILDING;
  const inset = part === "sky" ? 0.05 : 0.1;
  const cell = part === "sky" ? 0.65 : 0.62;
  const w = x1 - x0 - inset * 2;
  const d = z1 - z0 - inset * 2;
  return new THREE.Vector4(
    x0 + inset,
    z1 - inset,
    w / Math.ceil(w / cell - 1e-6),
    d / Math.ceil(d / cell - 1e-6),
  );
}

export type TowerMaterial = THREE.ShaderMaterial;

export function towerMaterial(
  part: string,
  kind: string,
  room: boolean,
  detail: { taps: number; mirror: boolean; fast: boolean },
): TowerMaterial {
  const glass = kind === "glass";
  const glow = kind === "glow";
  const leaf = kind === "leaf";
  return new THREE.ShaderMaterial({
    vertexShader: glow ? GLOW_VERT : VERT.replace(glass ? /attribute vec4 _surf;/ : /$^/, "const vec4 _surf = vec4(1.0);"),
    fragmentShader: glow
      ? GLOW_FRAG
      : FRAG.replace("uniform float uInside;", "uniform float uInside;\n  uniform float uGainMoon;"),
    defines: {
      SHADOW_TAPS: detail.taps,
      ...(detail.fast ? { FAST: "", LAYER_LOD: "9.0" } : {}),
      ...(glass || kind === "gloss" ? { HAS_NORMAL: "" } : {}),
      ...(glass ? { GLASS: "" } : {}),
      ...(leaf ? { SCATTER: "" } : {}),
      ...(detail.mirror && kind === "gloss" ? { MIRROR: "" } : {}),
    },
    uniforms: {
      ...shared,
      uGain: { value: GAIN[part] * (leaf ? 1.8 : 1) },
      uGainMoon: { value: room ? 1.5 : 1.0 },
      uInside: { value: 0 },
      uRoom: { value: room ? 1 : 0 },
      uBob: { value: 0 },
      uGrid: { value: gridFor(part) },
    },
    transparent: glass,
    depthWrite: !glass,
    side: glass || leaf ? THREE.DoubleSide : THREE.FrontSide,
  });
}

const LAKE_FRAG = /* glsl */ `
  ${COMMON}
  uniform sampler2D uMirror;
  uniform mat4 uMirrorMatrix;
  uniform vec2 uMirrorPlane;
  varying vec3 vWorld;
  void main() {
    vec3 V = normalize(cameraPosition - vWorld);
    float dist = length(cameraPosition - vWorld);
    vec2 p = vWorld.xz;
    float L = ${WATER_LAYER.toFixed(1)};
    vec2 a = texture(uLayers, vec3(p / 14.0 + uTime * vec2(0.011, 0.006), L)).rg;
    vec2 b = texture(uLayers, vec3(p.yx / 23.0 - uTime * vec2(0.006, 0.009), L)).rg;
    vec2 c = texture(uLayers, vec3(p / 5.1 + uTime * vec2(-0.021, 0.015), L)).rg;
    vec2 r = (a + b + c * 0.5) - 1.25;
    vec3 N = normalize(vec3(r.x * 0.16, 1.0, r.y * 0.16));

    float f = 0.03 + 0.97 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    vec3 seen = skyLight(reflect(-V, N), 0.12);
    if (uMirrorPlane.y > 0.5) {
      vec4 m = uMirrorMatrix * vec4(vWorld, 1.0);
      vec4 img = textureLod(uMirror, m.xy / m.w + r * vec2(0.022, 0.045), 1.0);
      seen = mix(seen, img.rgb / max(img.a, 0.05), clamp(img.a, 0.0, 1.0));
    }
    // Deep water, lit from above by the hull
    float under = exp(-dot(p * vec2(0.030, 0.042), p * vec2(0.030, 0.042)));
    vec3 deep = vec3(0.003, 0.007, 0.026) + vec3(0.028, 0.014, 0.085) * under;
    vec3 col = deep + seen * clamp(f * 1.6 + 0.42, 0.0, 1.0);
    // Broken moonlight on the ripples
    vec3 H = normalize(V + normalize(vec3(-0.55, 0.42, -0.72)));
    col += MOONLIGHT * pow(max(dot(N, H), 0.0), 600.0) * 1.1;

    vec4 fog = mist(cameraPosition, vWorld);
    col = mix(col, fog.rgb, fog.a);
    // Melt into the sky at the horizon
    col = mix(col, vec3(0.013, 0.006, 0.066), smoothstep(260.0, 700.0, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const WORLD_VERT = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export function lakeMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: WORLD_VERT,
    fragmentShader: LAKE_FRAG,
    uniforms: { ...shared },
  });
}

/** Sheets of drifting mist between the lake and the hull; stacked, they read as depth. */
export function mistMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: WORLD_VERT,
    fragmentShader: /* glsl */ `
      ${COMMON}
      varying vec3 vWorld;
      void main() {
        vec2 p = vWorld.xz + vWorld.y * vec2(7.0, 3.0);
        float n = n2(p * 0.013 + uTime * vec2(0.0022, 0.0009)) * n2(p * 0.031 - uTime * vec2(0.0012, 0.0024)) * 4.0;
        float r = length(vWorld.xz * vec2(1.0, 1.25));
        float edge = smoothstep(74.0, 26.0, r);
        float a = smoothstep(0.85, 1.55, n) * edge * 0.30;
        vec3 col = mix(vec3(0.03, 0.02, 0.10), vec3(0.13, 0.065, 0.28), exp(-r * 0.035));
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    uniforms: { ...shared },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
