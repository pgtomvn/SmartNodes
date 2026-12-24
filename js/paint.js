// js/paint.js
// Chất liệu vẽ tay: màu đỉnh đã vẽ sẵn + vệt cọ nhẹ + nắng ấm lốm đốm qua tán lá, bóng xanh và sương xa.
// Cách bẻ ánh sáng dựa trên half-Lambert và warped diffuse của Valve (NPAR 2007).
import * as THREE from "three";

const texture = { value: null };

// Kết cấu cọ: R = nét to, G = lông cọ mảnh, B = mảng loang.
export function brushTexture() {
  if (!texture.value) {
    texture.value = new THREE.TextureLoader().load("assets/textures/brush.webp");
    texture.value.wrapS = texture.value.wrapT = THREE.RepeatWrapping;
    texture.value.anisotropy = 4;
  }
  return texture.value;
}

// Ánh sáng dùng chung cho mọi vật trong một cảnh. dapple 0..1: độ rõ của các đốm nắng.
export function createLight({ sun = [-0.5, 0.78, 0.38], fog = 0x9fdccb, fogRange = [1e5, 2e5], dapple = 0.5, dappleScale = 0.006, sunColor = [1.08, 1, 0.8], shadeColor = [1, 1, 1] } = {}) {
  return {
    uTime: { value: 0 },
    uSun: { value: new THREE.Vector3(...sun).normalize() },
    uFog: { value: new THREE.Color(fog) }, uFogRange: { value: new THREE.Vector2(...fogRange) },
    uSunColor: { value: new THREE.Vector3(...sunColor) }, uShadeColor: { value: new THREE.Vector3(...shadeColor) }, // nhân vào chỗ nắng và chỗ râm
    uDapple: { value: new THREE.Vector2(dapple, dappleScale) },
  };
}

const vertexShader = /* glsl */ `
  uniform float uTime, uWind;
  varying vec3 vSurface, vLocalNormal, vNormalW, vWorld, vTint;
  varying float vDepth;
  void main() {
    // Nhân tỉ lệ vào toạ độ riêng của vật: nét cọ dính vào vật, và to đều nhau ở mọi vật.
    vec3 size = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    vSurface = position * size;
    vLocalNormal = normal;
    vNormalW = normalize(mat3(modelMatrix) * (normal / (size * size)));
    vTint = vec3(1.0);
    #ifdef PAINTED
      vTint = color.rgb;
    #endif
    vec4 world = modelMatrix * vec4(position, 1.0);
    if (uWind > 0.0) { // cỏ và lá: gốc đứng yên, càng xa gốc càng đưa
      float a = dot(world.xz, vec2(0.05, 0.034)), bend = uWind * size.y * dot(position, position);
      world.x += bend * (sin(uTime * 1.3 + a) + 0.4 * sin(uTime * 3.1 + a * 5.0 + position.y * 9.0));
      world.z += bend * 0.5 * sin(uTime * 1.7 + a * 2.0);
    }
    vWorld = world.xyz;
    vec4 view = viewMatrix * world;
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uBrush;
  uniform vec3 uColor, uGlow, uSun, uFog, uSunColor, uShadeColor;
  uniform vec2 uFogRange, uDapple;
  uniform float uScale, uStroke, uTime;
  uniform mat3 uHue;
  varying vec3 vSurface, vLocalNormal, vNormalW, vWorld, vTint;
  varying float vDepth;

  vec3 strokes(vec3 p, vec3 n) {
    vec3 w = pow(abs(n), vec3(4.0));
    w /= w.x + w.y + w.z;
    return texture2D(uBrush, p.zy).rgb * w.x + texture2D(uBrush, p.xz).rgb * w.y + texture2D(uBrush, p.xy).rgb * w.z;
  }

  void main() {
    vec3 s = (strokes(vSurface * uScale, normalize(vLocalNormal)) - 0.5) * uStroke;
    vec3 N = normalize(vNormalW), V = normalize(cameraPosition - vWorld);
    #ifdef DOUBLE_SIDED
      if (dot(N, V) < 0.0) N = normalize(N - 1.4 * dot(N, V) * V);
    #endif

    // Mỗi nét cọ lệch một chút về độ sáng và nhiệt độ màu.
    vec3 albedo = uHue * (uColor * vTint);
    albedo *= 1.0 + s.r * 0.42 + s.g * 0.12;
    albedo *= mix(vec3(1.0), s.b > 0.0 ? vec3(1.14, 1.0, 0.84) : vec3(0.86, 0.95, 1.16), min(1.0, abs(s.b) * 2.0));

    // Bóng râm ngả xanh, nắng ngả vàng; ranh giới giữa hai vùng mềm và ấm lên một chút.
    float d = dot(N, uSun) * 0.5 + 0.5 + s.r * 0.12;
    float lit = smoothstep(0.36, 0.72, d);
    #ifdef DOUBLE_SIDED
      lit = mix(lit, 1.0, 0.3); // lá mỏng nên nắng xuyên qua
    #endif
    vec2 spot = (vWorld.xz + vWorld.y * vec2(0.6, -0.5)) * uDapple.y + 0.004 * sin(uTime * 0.6 + vWorld.zx * 0.03);
    float sunny = smoothstep(0.40, 0.56, texture2D(uBrush, spot).b);
    lit *= mix(1.0, sunny, uDapple.x);
    vec3 shade = mix(vec3(0.42, 0.50, 0.66), vec3(0.58, 0.72, 0.78), N.y * 0.5 + 0.5);
    vec3 color = albedo * mix(shade * uShadeColor, uSunColor, lit);
    color += albedo * vec3(0.16, 0.05, 0.02) * (1.0 - abs(lit * 2.0 - 1.0));

    // Viền trời dịu ở mép trên, giúp vật tách khỏi nền.
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * smoothstep(-0.2, 0.7, N.y);
    color += vec3(0.30, 0.34, 0.26) * smoothstep(0.15, 0.8, rim) * 0.6;
    color += uGlow * (1.0 + s.r);
    color = mix(color, uFog, smoothstep(uFogRange.x, uFogRange.y, vDepth));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }`;

// light: kết quả của createLight. wind > 0 cho cỏ và lá (vẽ cả hai mặt).
export function paint(light, { color = 0xffffff, painted = true, glow = 0x000000, scale = 0.05, stroke = 0.45, wind = 0 } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, vertexColors: painted, side: wind ? THREE.DoubleSide : THREE.FrontSide,
    defines: { ...(painted && { PAINTED: "" }), ...(wind && { DOUBLE_SIDED: "" }) },
    uniforms: {
      ...light, uBrush: { value: brushTexture() }, uColor: { value: new THREE.Color(color) }, uGlow: { value: new THREE.Color(glow) },
      uScale: { value: scale }, uStroke: { value: stroke }, uWind: { value: wind }, uHue: { value: new THREE.Matrix3() },
    },
  });
}

// Xoay màu quanh trục xám (radian). 0 là màu gốc.
export function setHue(material, angle) {
  const c = Math.cos(angle), k = (1 - c) / 3, s = Math.sin(angle) / Math.sqrt(3);
  material.uniforms.uHue.value.set(c + k, k - s, k + s, k + s, c + k, k - s, k - s, k + s, c + k);
}

const flat = "varying vec2 vUv; void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const facing = "varying vec2 vUv; void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(position.xy, 0.0, 0.0)); }";

// Bóng tiếp đất: một vệt cọ xanh tím nằm sát sàn.
export function shadowBlob(size, opacity = 0.5) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uBrush: { value: brushTexture() }, uOpacity: { value: opacity } }, vertexShader: flat,
    fragmentShader: /* glsl */ `
      uniform sampler2D uBrush; uniform float uOpacity; varying vec2 vUv;
      void main() {
        float r = length(vUv) * 2.0 + (texture2D(uBrush, vUv * 0.7).r - 0.5) * 0.3;
        gl_FragColor = vec4(0.10, 0.10, 0.22, smoothstep(0.95, 0.2, r) * uOpacity);
      }`,
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}

// Quầng sáng mềm luôn quay về phía người xem. rays > 0 thì có tia.
export function halo(size, color, { rays = 0, strength = 1 } = {}) {
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: facing,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uRays: { value: rays }, uStrength: { value: strength } },
    fragmentShader: /* glsl */ `
      uniform float uTime, uRays, uStrength; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float r = length(vUv) * 2.0, a = atan(vUv.y, vUv.x);
        float beam = 1.0 + uRays * (sin(a * 7.0 + uTime) * sin(a * 4.0 - uTime * 0.7) - 0.3);
        gl_FragColor = vec4(uColor * beam * pow(max(0.0, 1.0 - r), 2.2) * uStrength, 1.0);
      }`,
  }));
}

// Phấn hoa và đốm nắng: bay lượn, lúc tỏ lúc mờ. area: [rộng, cao, sâu] quanh gốc của nhóm.
export function pollen(light, count, area, size) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) p[i * 3 + k] = (Math.random() - 0.5) * area[k];
    seed[i] = Math.random() * 100;
  }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: light.uTime, uSize: { value: size } },
    vertexShader: /* glsl */ `
      attribute float seed; uniform float uTime, uSize; varying float vOn;
      void main() {
        vec3 q = position + uSize * 5.0 * vec3(sin(uTime * 0.5 + seed), sin(uTime * 0.7 + seed * 2.0), cos(uTime * 0.4 + seed * 3.0));
        vOn = 0.25 + 0.75 * smoothstep(-0.4, 0.6, sin(uTime * (0.9 + fract(seed) * 0.8) + seed * 7.0));
        vec4 view = modelViewMatrix * vec4(q, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = uSize * (0.6 + fract(seed * 3.7)) * projectionMatrix[1][1] * float(HEIGHT) * 0.5 / -view.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float vOn;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4((vec3(0.5, 0.45, 0.2) * pow(max(0.0, 1.0 - r), 2.0) + vec3(0.7, 0.68, 0.45) * smoothstep(0.34, 0.2, r)) * vOn, 1.0);
      }`,
    defines: { HEIGHT: Math.round(window.innerHeight * Math.min(window.devicePixelRatio, 1.25)) },
  }));
  points.frustumCulled = false;
  return points;
}
