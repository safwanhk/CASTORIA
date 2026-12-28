import * as THREE from "three";

/**
 * Real-material textures, painted by the graphics card when the villa loads.
 * One stack of tiling layers. Each holds everything a surface needs:
 *   rg = normal map · b = brightness (0.5 is neutral) · a = roughness
 * The order must match the layer numbers in blender/surface.py.
 */
const LAYERS = [
  "concrete", "wood", "planks", "stone", "tiles",
  "metal", "fabric", "rock", "leaf", "plain", "water",
];

export const WATER_LAYER = LAYERS.indexOf("water");

/** Metres covered by one repeat, by layer. Planks and tiles follow the floor grid. */
export const LAYER_METRES = [2.6, 1.5, 2.45, 2.2, 2.45, 1.1, 0.42, 3.2, 0.5, 1.3, 14];

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform int uLayer;
  uniform float uSize;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // Repeats every 'per' cells, so the texture tiles without a seam
  float noise(vec2 p, vec2 per) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 a = mod(i, per), b = mod(i + 1.0, per);
    return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x),
               mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
  }
  float fbm(vec2 uv, vec2 per, int oct) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < oct; i++) {
      v += a * noise(uv * per, per);
      per *= 2.0;
      a *= 0.5;
      uv = fract(uv + 0.37);
    }
    return v;
  }
  float ridge(vec2 uv, vec2 per) {
    return 1.0 - abs(noise(uv * per, per) * 2.0 - 1.0);
  }
  // Distance-based groove between cells: 0 in the joint, 1 on the face
  float joint(vec2 cell, float w) {
    vec2 e = min(cell, 1.0 - cell);
    return smoothstep(w * 0.35, w, min(e.x, e.y));
  }
  float grain(vec2 uv, float seed) {
    float bend = fbm(uv, vec2(2.0, 3.0), 3);
    float rings = sin((uv.x * 14.0 + bend * 3.4 + seed) * 6.2831853);
    return 0.55 + 0.18 * rings * noise(uv * vec2(4.0, 2.0), vec2(4.0, 2.0))
      + 0.45 * (fbm(uv, vec2(96.0, 4.0), 3) - 0.45);
  }

  // x = height, y = brightness, z = roughness
  vec3 surface(vec2 uv) {
    uv = fract(uv);
    float fine = fbm(uv, vec2(64.0), 3);
    float broad = fbm(uv, vec2(3.0), 5);
    if (uLayer == 0) { // polished architectural concrete, faint panel joints
      float pits = smoothstep(0.80, 0.93, noise(uv * 90.0, vec2(90.0)));
      float j = joint(fract(uv * vec2(1.0, 2.0)) , 0.011);
      return vec3(0.35 * fine + 0.5 * broad - 0.35 * pits + 0.8 * j,
                  0.5 + 0.55 * (broad - 0.48) + 0.16 * (fine - 0.45) - 0.1 * pits - 0.2 * (1.0 - j),
                  0.48 + 0.55 * (broad - 0.45) + 0.2 * pits);
    }
    if (uLayer == 1) {
      float g = grain(uv, 0.0);
      return vec3(g * 0.7, 0.5 + 0.62 * (g - 0.55), 0.62 - 0.35 * (g - 0.5));
    }
    if (uLayer == 2) { // boards, each its own piece of timber
      float row = floor(uv.x * 12.0);
      float slide = hash(vec2(row, 7.0));
      float along = fract(uv.y + slide) * 2.0;
      float id = hash(vec2(row, floor(along) + 3.0));
      vec2 cell = vec2(fract(uv.x * 12.0), fract(along));
      vec2 e = min(cell, 1.0 - cell) * vec2(1.0, 6.0);
      float j = smoothstep(0.015, 0.055, min(e.x, e.y));
      float g = grain(fract(uv + vec2(id, id * 3.7)), id * 5.0);
      return vec3(g * 0.35 + 1.1 * j, 0.5 + 0.5 * (g - 0.55) + 0.3 * (id - 0.5) - 0.26 * (1.0 - j),
                  0.34 + 0.3 * (0.6 - g) + 0.4 * (1.0 - j) + 0.12 * id);
    }
    if (uLayer == 3 || uLayer == 4) { // veined marble; 4 is laid as tiles
      vec2 cell = uv * 4.0;
      vec2 id = floor(cell);
      float j = uLayer == 4 ? joint(fract(cell), 0.02) : 1.0;
      vec2 q = uLayer == 4 ? fract(uv + vec2(hash(id), hash(id + 9.0))) : uv;
      vec2 warp = vec2(fbm(q, vec2(4.0), 4), fbm(fract(q + 0.41), vec2(4.0), 4)) - 0.47;
      float vein = pow(ridge(fract(q + warp * 0.55), vec2(3.0)), 15.0);
      vein += 0.55 * pow(ridge(fract(q + warp * 0.8 + 0.2), vec2(6.0)), 18.0);
      float cloud = fbm(fract(q + warp * 0.3), vec2(5.0), 4);
      return vec3(0.9 * j + 0.05 * fine, 0.46 + 0.42 * (cloud - 0.46) + 0.3 * vein - 0.24 * (1.0 - j),
                  0.16 + 0.22 * cloud + 0.55 * (1.0 - j) + 0.1 * fine);
    }
    if (uLayer == 5) { // brushed metal with a few smudges
      float brush = fbm(uv, vec2(4.0, 220.0), 2);
      return vec3(brush * 0.3, 0.5 + 0.22 * (brush - 0.38), 0.26 + 0.24 * brush + 0.34 * (broad - 0.45));
    }
    if (uLayer == 6) { // woven cloth
      vec2 t = uv * 40.0;
      float over = mod(floor(t.x) + floor(t.y), 2.0);
      vec2 c = sin(fract(t) * 3.14159265);
      float weave = mix(c.x * (0.6 + 0.4 * c.y), c.y * (0.6 + 0.4 * c.x), over);
      return vec3(weave * 0.9 + 0.3 * fine, 0.5 + 0.24 * (weave - 0.6) + 0.3 * (broad - 0.47), 0.92);
    }
    if (uLayer == 7) {
      float r = ridge(uv, vec2(3.0)) * 0.5 + ridge(uv, vec2(7.0)) * 0.3 + ridge(uv, vec2(17.0)) * 0.2;
      return vec3(r * 3.2 + fine * 1.2, 0.5 + 0.7 * (r - 0.55) + 0.3 * (fine - 0.45), 0.86);
    }
    if (uLayer == 8) {
      float rib = abs(fract(uv.y * 14.0 + abs(uv.x - 0.5) * 6.0) - 0.5);
      return vec3(rib * 0.8, 0.46 + 0.18 * rib + 0.5 * (broad - 0.47), 0.48);
    }
    if (uLayer == 9) return vec3(0.3 * fine, 0.5 + 0.12 * (fine - 0.45) + 0.16 * (broad - 0.47), 0.4 + 0.25 * broad);
    // Lake surface: crossing ripples; brightness doubles as large soft noise
    float w = ridge(fract(uv + 0.05 * broad), vec2(5.0, 7.0)) * 0.5 + fbm(uv, vec2(9.0), 4) * 1.2;
    return vec3(w * 3.0, 0.5 + 1.2 * (broad - 0.47), 0.1);
  }

  void main() {
    float e = 1.0 / uSize;
    vec3 s = surface(vUv);
    float dx = surface(vUv + vec2(e, 0.0)).x - surface(vUv - vec2(e, 0.0)).x;
    float dy = surface(vUv + vec2(0.0, e)).x - surface(vUv - vec2(0.0, e)).x;
    vec3 n = normalize(vec3(-dx, -dy, 0.42));
    gl_FragColor = vec4(n.xy * 0.5 + 0.5, clamp(s.y, 0.0, 1.0), clamp(s.z, 0.05, 1.0));
  }
`;

/** Paint every layer once. Takes one frame; the result lives on the graphics card. */
export function paintLayers(gl: THREE.WebGLRenderer, size: number) {
  const target = new THREE.WebGLArrayRenderTarget(size, size, LAYERS.length, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()),
  });
  const material = new THREE.ShaderMaterial({
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: FRAG,
    uniforms: { uLayer: { value: 0 }, uSize: { value: size } },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const camera = new THREE.Camera();
  const before = gl.getRenderTarget();
  LAYERS.forEach((_, i) => {
    material.uniforms.uLayer.value = i;
    gl.setRenderTarget(target, i);
    gl.render(quad, camera);
  });
  gl.setRenderTarget(before);
  quad.geometry.dispose();
  material.dispose();
  return target;
}
