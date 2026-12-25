import { charShaderUniforms } from "./shader-uniforms.js";
import THREE from "./three.js";
import {
  scene,
  NIGHT_THEME,
  hemiLight,
  sunLight,
  keyLight,
  rimLight,
} from "./core.js";
import { MC_TEX, loadMcTex } from "./textures.js";

// NIGHT SKY DOME, PIXEL MOON, STARS & LIGHTING
// ============================================================
export const skyCanvas = document.createElement("canvas");
skyCanvas.width = 4;
skyCanvas.height = 256;
export const skyCtx = skyCanvas.getContext("2d");
export const skyTex = new THREE.CanvasTexture(skyCanvas);
skyTex.encoding = THREE.sRGBEncoding;

export const skyGeo = new THREE.SphereGeometry(180, 24, 16);
export const skyMat = new THREE.MeshBasicMaterial({
  map: skyTex,
  side: THREE.BackSide,
  fog: false,
});
export const skyMesh = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyMesh);

// Twinkling pixel stars
export const starCount = 260;
export const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.44 + 0.04;
  const r = 148;
  starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
  starPos[i * 3 + 1] = Math.cos(phi) * r + 8;
  starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
}
export const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
export const starMat = new THREE.PointsMaterial({
  color: 0xe6eeff,
  size: 1.05,
  transparent: true,
  opacity: 0.85,
  fog: false,
});
export const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// Blocky Minecraft Full Moon + GLSL soft halo
export const sunGroup = new THREE.Group();

export const sunHaloUniforms = {
  uTime: { value: 0 },
  uColor: { value: new THREE.Color(0x9bc4ff) },
};
export const sunHalo = new THREE.Mesh(
  new THREE.PlaneGeometry(46, 46),
  new THREE.ShaderMaterial({
    uniforms: sunHaloUniforms,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
    fragmentShader: `
    uniform float uTime;
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      vec2 d = vUv - 0.5;
      float dist = length(d) * 2.0;
      float pulse = 0.94 + 0.06 * sin(uTime * 0.9);
      float glow = pow(clamp(1.0 - dist, 0.0, 1.0), 2.5) * 0.52 * pulse;
      gl_FragColor = vec4(uColor, glow);
    }
  `,
  }),
);
export const moonTex = loadMcTex(MC_TEX.full_moon);
export const sunCore = new THREE.Mesh(
  new THREE.PlaneGeometry(34, 34),
  new THREE.MeshBasicMaterial({
    map: moonTex,
    fog: false,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);
sunCore.position.z = 0.3;
sunGroup.add(sunHalo, sunCore);
sunGroup.position.set(16, 26, -96);
sunGroup.lookAt(0, 6, 0);
scene.add(sunGroup);

// Moonlit dark clouds
export const cloudMat = new THREE.MeshBasicMaterial({
  color: 0x263554,
  transparent: true,
  opacity: 0.68,
  fog: false,
});
export const cloudGroup = new THREE.Group();
export const cloudSpecs = [
  [-44, 34, -84, 24, 6],
  [-18, 38, -94, 28, 7],
  [16, 33, -88, 22, 5],
  [46, 36, -78, 25, 6],
  [-64, 30, -72, 19, 5],
  [0, 30, -76, 18, 4],
  [32, 43, -100, 28, 7],
  [-32, 41, -104, 26, 6],
];
cloudSpecs.forEach(([x, y, z, w, d]) => {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, 2.0, d),
    cloudMat,
  );
  mesh.position.set(x, y, z);
  cloudGroup.add(mesh);
});
scene.add(cloudGroup);

// Campfire = satu-satunya sumber cahaya dunia 3D
export const campfireLight = new THREE.PointLight(0xff8e2b, 3.6, 18, 1.7);
campfireLight.position.set(-1.0, 0.95, -1.5);
scene.add(campfireLight);

export const lanternLight = new THREE.PointLight(0xffbe55, 1.8, 10, 1.5);
lanternLight.position.set(2.02, 1.65, 0.35);
scene.add(lanternLight);

// Soft top-front fill light for the Crafting Table close-up (keeps top 3x3 grid crisp)
export const craftLight = new THREE.PointLight(0xffe1a8, 1.1, 4.6, 1.9);
craftLight.position.set(-2.4, 1.65, -2.35);
scene.add(craftLight);

// Warm interior glow inside the red/white wool camp tent
export const tentLight = new THREE.PointLight(0xffa94d, 1.85, 6.2, 1.6);
tentLight.position.set(-1.0, 1.45, -5.85);
scene.add(tentLight);

// Soft vault chest rune aura light
export const vaultLight = new THREE.PointLight(0x4ee6c8, 0.35, 3.8, 2.0);
vaultLight.position.set(1.58, 0.82, -0.78);
scene.add(vaultLight);

export function applySkyTheme() {
  const t = NIGHT_THEME;
  const grad = skyCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, t.top);
  grad.addColorStop(0.42, t.mid);
  grad.addColorStop(0.56, t.horizon);
  grad.addColorStop(0.72, t.bottom);
  grad.addColorStop(1.0, t.bottom);
  skyCtx.fillStyle = grad;
  skyCtx.fillRect(0, 0, 4, 256);
  skyTex.needsUpdate = true;

  scene.fog = new THREE.FogExp2(t.fog, 0.042);
  hemiLight.color.setHex(0x2b3f66);
  hemiLight.groundColor.setHex(0x060912);
  hemiLight.intensity = 0.16;
  sunLight.color.setHex(0x6f94d6);
  sunLight.intensity = 0.24;
  sunLight.position.set(12, 18, -14);
  keyLight.intensity = 0;
  rimLight.color.setHex(0x4c6fa8);
  rimLight.intensity = 0.08;
  lanternLight.intensity = 1.8;
  craftLight.intensity = 0;
  tentLight.intensity = 1.7;
  vaultLight.intensity = 0;
  cloudMat.color.setHex(0x0b1222);
  cloudMat.opacity = 0.78;
  sunCore.material.color.setHex(0x8aa6d8);
  if (sunHaloUniforms) {
    sunHaloUniforms.uColor.value.setHex(0x3a5688);
  }
  if (charShaderUniforms) {
    charShaderUniforms.uFirePos.value.copy(campfireLight.position);
    charShaderUniforms.uRimWarm.value.setHex(0xff8e2b);
    charShaderUniforms.uRimCool.value.setHex(0x120c08);
    charShaderUniforms.uAmbientTint.value.setHex(0x05070d);
    charShaderUniforms.uRimIntensity.value = 0.25;
  }
}
applySkyTheme();

// ============================================================
// TRUE 1x1x1 MINECRAFT VOXEL WORLD BUILDER (InstancedMesh)
// Every single block is a real 1x1x1 cube with 1 single 16x16 texture!
// ============================================================
