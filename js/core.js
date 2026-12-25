import THREE from "./three.js";

export const canvas = document.getElementById("scene-canvas");
export const isMobileDevice =
  (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
  window.innerWidth < 768;

export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobileDevice,
  alpha: false,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(
  Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.25 : 2),
);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;

export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x4b4768, 0.0085);

export const camera = new THREE.PerspectiveCamera(
  46,
  window.innerWidth / window.innerHeight,
  0.1,
  56,
);
camera.position.set(0, 1.55, 5.2);
camera.lookAt(0.18, 1.15, 0);
export const NIGHT_THEME = {
  label: "Midnight Forest Camp",
  top: "#010205",
  mid: "#030711",
  horizon: "#060d1a",
  bottom: "#02040a",
  fog: 0x02050c,
  hemiSky: 0x0a1224,
  hemiGround: 0x02040a,
  hemiInt: 0.0,
  sunColor: 0xff8e2b,
  sunInt: 0.0,
  sunPos: [-12, 5, 6],
  rimColor: 0xff8e2b,
  rimInt: 0.0,
  cloudColor: 0x050912,
  sunDisc: 0x1a2438,
};

export const hemiLight = new THREE.HemisphereLight(0xffc696, 0x2f4166, 0.92);
scene.add(hemiLight);

export const sunLight = new THREE.DirectionalLight(0xffb36b, 1.15);
sunLight.position.set(28, 12, -45);
scene.add(sunLight);

// Soft front-left key light so the character skin & wood textures read clearly
export const keyLight = new THREE.DirectionalLight(0xfff1de, 0);
keyLight.position.set(-8, 10, 14);
keyLight.castShadow = false;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 40;
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -10;
scene.add(keyLight);

export const rimLight = new THREE.DirectionalLight(0x6ea8ff, 0.65);
rimLight.position.set(12, 6, -12);
scene.add(rimLight);

// ============================================================
