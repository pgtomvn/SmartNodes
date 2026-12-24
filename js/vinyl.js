// js/vinyl.js
// Chất liệu nhựa bóng: màu phẳng sạch, bóng râm ngả xanh tím, vệt đèn studio trên mặt cong.
// Đèn và phản chiếu tính thẳng trong shader nên nhẹ, không cần ảnh môi trường.
import * as THREE from "three";

// Ánh sáng dùng chung cho mọi vật trong một cảnh.
export function createLight({ sun = [-0.5, 0.78, 0.45], sunColor = [1.04, 1.02, 0.98], shadeColor = [0.6, 0.66, 0.94], skyGlow = 0xeaf1ff, groundGlow = 0xaebcf5 } = {}) {
  return {
    uTime: { value: 0 },
    uSun: { value: new THREE.Vector3(...sun).normalize() },
    uSunColor: { value: new THREE.Vector3(...sunColor) }, uShadeColor: { value: new THREE.Vector3(...shadeColor) },
    uSkyGlow: { value: new THREE.Color(skyGlow) }, uGroundGlow: { value: new THREE.Color(groundGlow) },
  };
}

const vertexShader = /* glsl */ `
  varying vec3 vNormalW, vWorld, vTint;
  void main() {
    vec3 size = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    vNormalW = normalize(mat3(modelMatrix) * (normal / (size * size)));
    vTint = vec3(1.0);
    #ifdef PAINTED
      vTint = color.rgb;
    #endif
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor, uGlow, uSun, uSunColor, uShadeColor, uSkyGlow, uGroundGlow;
  uniform float uGloss;
  uniform mat3 uHue;
  varying vec3 vNormalW, vWorld, vTint;
  void main() {
    vec3 N = normalize(vNormalW), V = normalize(cameraPosition - vWorld), R = reflect(-V, N);
    vec3 albedo = uHue * (uColor * vTint);
    float lit = smoothstep(0.22, 0.86, dot(N, uSun) * 0.5 + 0.5);
    vec3 color = albedo * mix(uShadeColor * (0.86 + 0.14 * N.y), uSunColor, lit);
    color += albedo * uGroundGlow * 0.16 * max(0.0, -N.y); // ánh sáng hắt lên từ dưới

    // Mặt nhựa: phản chiếu trời ở mép, một đèn hộp tròn mềm và một dải đèn phụ.
    float edge = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 around = mix(uGroundGlow, uSkyGlow, smoothstep(-0.4, 0.5, R.y));
    color = mix(color, around, uGloss * (0.03 + 0.42 * edge));
    float lamp = dot(R, uSun), side = dot(R, normalize(vec3(-uSun.x, 0.55, uSun.z)));
    color += uGloss * (0.55 * smoothstep(0.90, 0.955, lamp) + 0.10 * pow(max(lamp, 0.0), 6.0) + 0.16 * smoothstep(0.95, 0.975, side));
    gl_FragColor = vec4(color + uGlow, 1.0);
    #include <colorspace_fragment>
  }`;

// gloss: 0 lì, 1 bóng như bi ve. painted: dùng màu gắn sẵn trong từng đỉnh.
export function vinyl(light, { color = 0xffffff, painted = true, glow = 0x000000, gloss = 0.85 } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, vertexColors: painted, defines: painted ? { PAINTED: "" } : {},
    uniforms: { ...light, uColor: { value: new THREE.Color(color) }, uGlow: { value: new THREE.Color(glow) }, uGloss: { value: gloss }, uHue: { value: new THREE.Matrix3() } },
  });
}

// Xoay màu quanh trục xám (radian). 0 là màu gốc.
export function setHue(material, angle) {
  const c = Math.cos(angle), k = (1 - c) / 3, s = Math.sin(angle) / Math.sqrt(3);
  material.uniforms.uHue.value.set(c + k, k - s, k + s, k + s, c + k, k - s, k - s, k + s, c + k);
}

const flat = "varying vec2 vUv; void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const facing = "varying vec2 vUv; void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(position.xy, 0.0, 0.0)); }";

// Bóng tiếp đất: đậm và gọn ở chân vật, loang nhạt dần ra ngoài.
export function shadowBlob(size, opacity = 0.42) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uOpacity: { value: opacity } }, vertexShader: flat,
    fragmentShader: /* glsl */ `
      uniform float uOpacity; varying vec2 vUv;
      void main() {
        float r = length(vUv) * 2.0, soft = max(0.0, 1.0 - r);
        gl_FragColor = vec4(0.10, 0.14, 0.52, uOpacity * (0.55 * smoothstep(0.0, 0.75, soft) + 0.45 * soft * soft));
      }`,
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}

// Quầng sáng mềm luôn quay về phía người xem.
export function halo(size, color, strength = 0.6) {
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, vertexShader: facing,
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    fragmentShader: /* glsl */ `
      uniform float uStrength; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float r = length(vUv) * 2.0;
        gl_FragColor = vec4(uColor, pow(max(0.0, 1.0 - r), 1.6) * uStrength);
        #include <colorspace_fragment>
      }`,
  }));
}
