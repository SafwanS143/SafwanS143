import * as THREE from 'three'

// One small lighting model for everything in the scene, instead of shadow maps.
// The light that matters is the opener's lamp, and what blocks it is one
// rectangle (the opening) with one moving edge (the bottom of the door), so
// where it falls can be worked out exactly, with a soft edge, per pixel. It's
// cheap enough for a phone and never flickers.

export const shared = {
  uGap: { value: 0 }, // height of the door's bottom edge
  uW: { value: 4.8 },
  uH: { value: 2.13 },
  uDepth: { value: 7.4 },
  uRoomW: { value: 6.2 },
  uCeil: { value: 2.9 },
  uTungsten: { value: 1 }, // the lamp seen from outside is warm; inside, your eyes adjust
  uLamp: { value: 1 },
  uFlex: { value: 0 },
  uWash: { value: 0 }, // 1: everything but the rail is the page's own drywall colour
}

const vertex = /* glsl */ `
  #ifdef VERTEX_TINT
    attribute vec3 tint;
    varying vec3 vTint;
  #endif
  #ifdef FLEX
    uniform float uFlex, uW;
  #endif
  varying vec3 vP, vN;
  varying vec2 vUv;
  void main() {
    vec3 p = position;
    #ifdef FLEX
      float k = 2.0 * p.x / uW;
      p.z += uFlex * (1.0 - k * k);
    #endif
    #ifdef VERTEX_TINT
      vTint = tint;
    #endif
    vec4 world = modelMatrix * vec4(p, 1.0);
    vP = world.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const lighting = /* glsl */ `
  precision highp float;
  uniform float uGap, uW, uH, uDepth, uRoomW, uCeil, uTungsten, uLamp, uWash;
  varying vec3 vP, vN;
  varying vec2 vUv;

  vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
  float sat(float x) { return clamp(x, 0.0, 1.0); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  const vec3 TUNGSTEN = vec3(1.0, 0.66, 0.30);
  const vec3 DUSK = vec3(0.030, 0.052, 0.26);
  vec3 lampColour() { return mix(vec3(1.0, 0.985, 0.95), TUNGSTEN, uTungsten); }

  // How much of the lamp at L reaches P through the opening, under the door.
  float through(vec3 P, vec3 L) {
    float t = L.z / (L.z - max(P.z, 0.001));
    vec3 c = mix(L, P, t);
    float soft = 0.006 + 0.045 * max(P.z, 0.0);
    return smoothstep(uGap + soft, uGap - soft, c.y)
         * smoothstep(uW * 0.5 + soft, uW * 0.5 - soft, abs(c.x));
  }

  vec3 outsideLight(vec3 P, vec3 N) {
    vec3 e = DUSK * (0.62 + 0.5 * N.y);
    // Two lamps over the door
    for (int i = 0; i < 2; i++) {
      vec3 L = vec3((i == 0 ? -0.27 : 0.27) * uW, uH + 0.42, 1.25);
      vec3 d = L - P;
      float r2 = dot(d, d);
      float cone = smoothstep(-0.05, 0.5, normalize(d).y);
      e += vec3(1.0, 0.92, 0.76) * (N.y > 0.7 ? 0.55 : 2.5) * cone * max(dot(N, normalize(d)), 0.0) / (1.5 + r2);
    }
    // and the bounce off the pale driveway back up at the door
    float onDoor = step(abs(P.x), uW * 0.5 + 0.02) * step(P.y, uH + 0.02) * step(P.z, 0.02);
    e += vec3(1.0, 0.92, 0.76) * 0.42 * onDoor * max(N.z, 0.0);
    // What gets out under the door
    vec3 A = vec3(0.0, uH + 0.15, -4.6), B = vec3(-uW * 0.2, uH * 0.75, -3.4), C = vec3(uW * 0.2, uH * 0.75, -3.4);
    vec3 toward = normalize(vec3(0.0, uGap * 0.5 + 0.2, -0.6) - P);
    float facing = max(dot(N, toward), 0.0) * 0.75 + 0.25 * max(N.y, 0.0);
    float spill = (through(P, A) + through(P, B) + through(P, C)) / 3.0;
    e += lampColour() * uLamp * spill * facing * 1.05 / (1.0 + 0.07 * P.z * P.z);
    return e;
  }

  vec3 insideLight(vec3 P, vec3 N) {
    vec3 L = vec3(0.0, uCeil - 0.35, -4.4);
    vec3 d = L - P;
    float lamp = (0.35 + 0.65 * max(dot(N, normalize(d)), 0.0)) / (1.0 + 0.055 * dot(d, d));
    // Corners are darker: less of the room can see them.
    float ao = 1.0;
    ao *= 1.0 - 0.34 * exp(-max(P.y, 0.0) * 3.4) * (1.0 - abs(N.y));
    ao *= 1.0 - 0.30 * exp(-max(uCeil - P.y, 0.0) * 3.4) * (1.0 - abs(N.y));
    ao *= 1.0 - 0.32 * exp(-max(uRoomW * 0.5 - abs(P.x), 0.0) * 2.8) * (1.0 - abs(N.x));
    ao *= 1.0 - 0.32 * exp(-max(P.z + uDepth, 0.0) * 2.6) * (1.0 - abs(N.z));
    vec3 e = lampColour() * uLamp * (0.50 + 0.92 * lamp) * ao;
    // Dusk coming in at the door
    float open = sat(uGap / uH);
    e += DUSK * 3.2 * open * exp(P.z * 0.75) * (0.5 + 0.5 * N.z + 0.3 * N.y);
    return e;
  }

  vec3 light(vec3 P, vec3 N) {
    float out_ = smoothstep(-0.30, -0.02, P.z);
    if (N.z < -0.5 && P.z < 0.12) out_ = 0.0;
    return mix(insideLight(P, N), outsideLight(P, N), out_);
  }

  // From outside, the room is only visible through the opening.
  void onlyThroughOpening() {
    if (cameraPosition.z < 0.1 || vP.z > -0.02) return;
    vec3 hit = mix(cameraPosition, vP, cameraPosition.z / (cameraPosition.z - vP.z));
    if (abs(hit.x) > uW * 0.5 + 0.09 || hit.y > uH + 0.12) discard;
  }

  vec4 finish(vec3 c) {
    // Straight up to 0.72, then a soft shoulder.
    vec3 hi = 0.72 + 0.28 * (1.0 - exp(-(c - 0.72) / 0.28));
    c = mix(c, hi, step(0.72, c));
    c = pow(max(c, 0.0), vec3(1.0 / 2.2));
    c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    return vec4(mix(c, vec3(0.9451, 0.9490, 0.9333), uWash), 1.0);
  }
`

function material(fragment, { uniforms = {}, ...options } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, ...uniforms },
    vertexShader: vertex,
    fragmentShader: lighting + fragment,
    ...options,
  })
}

/** Painted or plain surfaces, coloured per vertex. Tints over 1 glow. */
export const plain = (options) =>
  material(
    /* glsl */ `
    varying vec3 vTint;
    void main() {
      onlyThroughOpening();
      vec3 N = normalize(vN);
      if (vTint.r > 1.0) { gl_FragColor = finish(lin(vTint - 1.0) * mix(vec3(1.0), vec3(1.25, 1.0, 0.7), uTungsten)); return; }
      gl_FragColor = finish(lin(vTint) * light(vP, N));
    }`,
    { ...options, defines: { VERTEX_TINT: 1, ...options?.defines } },
  )

/** The painted face of a panel. Its v runs up the whole door, not the panel. */
export const enamel = (map) =>
  material(
    /* glsl */ `
    uniform sampler2D uMap;
    uniform float uPanel, uTilt, uv0;
    void main() {
      onlyThroughOpening();
      vec3 N = normalize(vN);
      float y = vUv.y * uPanel;                       // metres up this panel
      float edge = min(y, uPanel - y);
      // The rolled edge where two panels meet
      float roll = 1.0 - smoothstep(0.0, 0.020, edge);
      float up = y < uPanel * 0.5 ? -1.0 : 1.0;
      vec3 along = vec3(0.0, cos(uTilt), sin(uTilt));
      N = normalize(N + along * up * roll * 0.9);
      vec3 paint = lin(texture2D(uMap, vec2(vUv.x, (vUv.y + uv0) * 0.25)).rgb);
      vec3 c = paint * light(vP, N);
      c *= 1.0 - 0.72 * (1.0 - smoothstep(0.0, 0.006, edge));
      // Enamel: a little of the sky and the lamps on the surface
      vec3 V = normalize(cameraPosition - vP);
      float f = pow(1.0 - sat(dot(N, V)), 4.0);
      c += (DUSK * 1.2 + 0.05 * lampColour() * step(vP.z, -0.05)) * f * 0.6;
      gl_FragColor = finish(c);
    }`,
    {
      uniforms: { uMap: { value: map }, uPanel: { value: 0.5325 }, uTilt: { value: 0 }, uv0: { value: 0 } },
      defines: { FLEX: 1 },
    },
  )

/** Soft shadows where things meet the floor and the wall. Tint is how dark. */
export const shade = () =>
  material(
    /* glsl */ `
    varying vec3 vTint;
    void main() {
      onlyThroughOpening();
      vec2 e = smoothstep(0.0, 0.42, vUv) * smoothstep(0.0, 0.42, 1.0 - vUv);
      gl_FragColor = vec4(0.05, 0.05, 0.12, vTint.r * e.x * e.y * (1.0 - uWash));
    }`,
    { transparent: true, depthWrite: false, defines: { VERTEX_TINT: 1 } },
  )

/** Concrete: the driveway outside with grass either side, the slab inside. */
export const concrete = () =>
  material(/* glsl */ `
    void main() {
      onlyThroughOpening();
      vec3 N = vec3(0.0, 1.0, 0.0);
      vec3 V = normalize(cameraPosition - vP);
      float far = length(cameraPosition - vP);
      float grain = noise(vP.xz * 38.0) * 0.5 + noise(vP.xz * 7.0) * 0.3 + noise(vP.xz * 1.6) * 0.5;
      float fade = 1.0 / (1.0 + far * 0.10);
      vec3 base = lin(vec3(0.788, 0.804, 0.796)) * (1.0 + (grain - 0.65) * 0.26 * fade);
      // Sawn joints
      vec2 j = vec2(abs(fract(vP.x / 2.6 + 0.5) - 0.5) * 2.6, abs(fract((vP.z - 1.7) / 2.6 + 0.5) - 0.5) * 2.6);
      float wide = 0.007 + 0.0012 * far;
      float outside = step(0.02, vP.z);
      base *= 1.0 - 0.45 * outside * (1.0 - smoothstep(0.0, wide, min(j.x, j.y))) * fade;

      // An older, darker slab outside, so the words on it stay readable
      base *= mix(1.0, 0.60, smoothstep(0.0, 1.2, vP.z));
      // Inside, a joint down the middle and across, and years of use
      float inside = 1.0 - outside;
      vec2 k = vec2(abs(vP.x), abs(vP.z + uDepth * 0.5));
      base *= 1.0 - 0.32 * inside * (1.0 - smoothstep(0.0, wide, min(k.x, k.y)));
      base *= 1.0 - 0.16 * inside * smoothstep(0.52, 0.86, noise(vP.xz * 1.1 + 4.0) * 0.7 + noise(vP.xz * 5.0) * 0.3);
      // Grass past the edge of the driveway
      float grass = smoothstep(0.0, 0.05, abs(vP.x) - uW * 0.5 - 0.6 - 0.05 * noise(vP.xz * 9.0)) * outside;
      float blades = noise(vP.xz * vec2(60.0, 34.0)) * fade + noise(vP.xz * 3.0) * 0.5;
      base = mix(base, lin(vec3(0.33, 0.42, 0.44)) * (0.6 + 0.7 * blades), grass);
      vec3 c = base * light(vP, N);

      if (vP.z > 0.0) {
        // The slab is a little polished: it mirrors the doorway, blurrier further out.
        vec3 R = reflect(-V, N);
        if (R.z < -0.001) {
          float t = vP.z / -R.z;
          vec3 hit = vP + R * t;
          float blur = 0.02 + 0.16 * t + 0.05 * grain * t;
          float inX = smoothstep(uW * 0.5 + blur, uW * 0.5 - blur, abs(hit.x));
          float glow = inX * smoothstep(uGap + blur * 0.35, uGap - blur * 0.35, hit.y);
          float door = inX * smoothstep(uGap - blur, uGap + blur, hit.y) * smoothstep(uH + blur, uH - blur, hit.y);
          float fres = 0.05 + 0.75 * pow(1.0 - sat(V.y), 3.0);
          c += (1.0 - grass) * fres * (glow * lampColour() * uLamp * 0.85 + door * vec3(0.30, 0.24, 0.15) * 0.55);
        }
        // The halo of a thin line of light on the ground
        float gapGlow = smoothstep(uW * 0.5 + 0.25, uW * 0.5 - 0.35, abs(vP.x));
        c += lampColour() * uLamp * base * gapGlow * (0.9 * exp(-vP.z * 8.0) + 0.42 * exp(-vP.z * 1.7)) * (1.0 - 0.85 * sat(uGap * 2.5));
        // Into the evening
        c = mix(c, DUSK * 0.55, smoothstep(9.0, 26.0, length(vP.xz)));
      } else {
        // Inside, the floor shows a soft streak of the lamp
        vec3 H = normalize(normalize(vec3(0.0, uCeil, -4.4) - vP) + V);
        c += lampColour() * uLamp * 0.10 * pow(max(H.y, 0.0), 60.0);
      }
      gl_FragColor = finish(c);
    }`)

/** The opener's rail. It ends up as the page's timeline, so it keeps its colour. */
export const rail = () =>
  material(/* glsl */ `
    void main() {
      onlyThroughOpening();
      vec3 page = vec3(0.184, 0.247, 0.561);
      vec3 c = lin(page) * light(vP, normalize(vN));
      gl_FragColor = vec4(mix(pow(min(c, 1.0), vec3(1.0 / 2.2)), page, uWash), 1.0);
    }`)

/** Dusk, with a line of trees and a few windows across the street. */
export const sky = () =>
  material(
    /* glsl */ `
    void main() {
      vec3 d = normalize(vP - cameraPosition);
      float h = d.y;
      vec3 top = vec3(0.098, 0.140, 0.390), mid = vec3(0.184, 0.247, 0.561), low = vec3(0.44, 0.47, 0.76);
      vec3 c = mix(low, mid, smoothstep(0.02, 0.26, h));
      c = mix(c, top, smoothstep(0.26, 0.85, h));
      float a = atan(d.x, d.z) * 9.0;
      float trees = 0.055 + 0.05 * noise(vec2(a, 1.0)) + 0.025 * noise(vec2(a * 4.0, 7.0)) + 0.008 * noise(vec2(a * 17.0, 3.0));
      c = mix(vec3(0.085, 0.115, 0.270), c, smoothstep(trees - 0.003, trees + 0.003, h));
      c += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
      gl_FragColor = vec4(c, 1.0);
    }`,
    { side: THREE.BackSide, depthWrite: false },
  )

/** Warm air just outside the gap. */
export const haze = () =>
  material(
    /* glsl */ `
    void main() {
      float x = smoothstep(uW * 0.5 + 0.5, uW * 0.5 - 0.7, abs(vP.x));
      float y = exp(-vP.y / (0.05 + uGap * 0.55));
      float a = x * y * (0.34 - 0.24 * sat(uGap / uH)) * uTungsten * uLamp;
      gl_FragColor = vec4(vec3(1.0, 0.80, 0.50) * a, 1.0);
    }`,
    { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
  )
