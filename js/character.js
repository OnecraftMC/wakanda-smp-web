import THREE from "./three.js";
import { scene } from "./core.js";
import { DEFAULT_SKIN_DATA_URL } from "./default-skin.js";
import { applySkyTheme } from "./sky.js";
import { charShaderUniforms } from "./shader-uniforms.js";
export { charShaderUniforms };
// AUTHENTIC PROCEDURAL THREE.JS MINECRAFT CHARACTER
// ============================================================
export function normalizeSkinCanvas(imgOrCanvas) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);

  const w = imgOrCanvas.width;
  const h = imgOrCanvas.height;

  if (w === 64 && h === 32) {
    ctx.drawImage(imgOrCanvas, 0, 0);
    const mirrorRect = (sx, sy, sw, sh, dx, dy) => {
      ctx.save();
      ctx.translate(dx + sw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(imgOrCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      ctx.restore();
    };
    mirrorRect(4, 16, 4, 4, 20, 48);
    mirrorRect(8, 16, 4, 4, 24, 48);
    mirrorRect(0, 20, 4, 12, 24, 52);
    mirrorRect(4, 20, 4, 12, 20, 52);
    mirrorRect(8, 20, 4, 12, 16, 52);
    mirrorRect(12, 20, 4, 12, 28, 52);

    mirrorRect(44, 16, 4, 4, 36, 48);
    mirrorRect(48, 16, 4, 4, 40, 48);
    mirrorRect(40, 20, 4, 12, 40, 52);
    mirrorRect(44, 20, 4, 12, 36, 52);
    mirrorRect(48, 20, 4, 12, 32, 52);
    mirrorRect(52, 20, 4, 12, 44, 52);
  } else {
    ctx.drawImage(imgOrCanvas, 0, 0, 64, 64);
  }
  return c;
}

export function setMinecraftBoxUVs(
  geometry,
  ox,
  oy,
  w,
  h,
  d,
  texW = 64,
  texH = 64,
) {
  const uvAttr = geometry.attributes.uv;
  const setFaceUV = (faceIndex, x, y, fw, fh) => {
    const u0 = x / texW;
    const u1 = (x + fw) / texW;
    const v0 = 1 - (y + fh) / texH;
    const v1 = 1 - y / texH;
    const base = faceIndex * 4;
    uvAttr.setXY(base + 0, u0, v1);
    uvAttr.setXY(base + 1, u1, v1);
    uvAttr.setXY(base + 2, u0, v0);
    uvAttr.setXY(base + 3, u1, v0);
  };
  setFaceUV(0, ox + d + w, oy + d, d, h);
  setFaceUV(1, ox, oy + d, d, h);
  setFaceUV(2, ox + d, oy, w, d);
  setFaceUV(3, ox + d + w, oy, w, d);
  setFaceUV(4, ox + d, oy + d, w, h);
  setFaceUV(5, ox + d + w + d, oy + d, w, h);
  uvAttr.needsUpdate = true;
}

export function makeSkinPart(w, h, d, ox, oy, material, inflate = 0) {
  const geo = new THREE.BoxGeometry(
    w + inflate * 2,
    h + inflate * 2,
    d + inflate * 2,
  );
  setMinecraftBoxUVs(geo, ox, oy, w, h, d, 64, 64);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = inflate === 0;
  mesh.receiveShadow = true;
  return mesh;
}

export const playerState = {
  accessories: {
    head: "santaHat",   // "none" | "santaHat" | "minerHat" | "armorHelmet"
    back: "none",       // "none" | "backpack" | "elytra"
    haloRing: false,
    sparkleAura: false,
  },
  skinId: "default",
  currentCanvas: (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 64; return c; })(),
  modelType: "classic",
  layers: { hat: true, jacket: true, sleeves: true, pants: true },
  animation: "idle",
  nametag: "FrostWalker",
  rotationY: -0.32,
  targetRotationY: -0.32,
  showSnow: true,
};

export const skinTexture = new THREE.CanvasTexture(playerState.currentCanvas);
skinTexture.magFilter = THREE.NearestFilter;
skinTexture.minFilter = THREE.NearestFilter;
skinTexture.encoding = THREE.sRGBEncoding;

charShaderUniforms.uMap.value = skinTexture;
applySkyTheme();

export function createCharacterShaderMaterial(isOverlay) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({}, charShaderUniforms, {
      uIsOverlay: { value: isOverlay ? 1.0 : 0.0 },
    }),
    transparent: isOverlay,
    side: isOverlay ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: true,
    vertexShader: `
    uniform float uTime;
    uniform float uShaderStrength;
    uniform float uIsOverlay;
    varying vec2 vUv;
    varying vec3 vWorldNormal;
    varying vec3 vWorldPos;
    varying float vHeightNorm;

    void main() {
      vUv = uv;
      vec3 pos = position;
      vec4 baseWorld = modelMatrix * vec4(pos, 1.0);
      float hNorm = clamp(baseWorld.y / 2.0, 0.0, 1.0);
      vHeightNorm = hNorm;

      if (uShaderStrength > 0.01) {
        float swayAmt = uIsOverlay > 0.5 ? 0.022 : 0.010;
        float breathe = sin(uTime * 1.65) * 0.012 * smoothstep(0.32, 0.82, hNorm);
        pos.x += sin(uTime * 1.3 + baseWorld.y * 0.8) * swayAmt * hNorm * uShaderStrength;
        pos.z += (cos(uTime * 1.1 + baseWorld.x * 0.9) * swayAmt * 0.65 + breathe) * hNorm * uShaderStrength;
        pos += normal * breathe * 0.7 * uShaderStrength;
      }

      vec4 worldPos = modelMatrix * vec4(pos, 1.0);
      vWorldPos = worldPos.xyz;
      vWorldNormal = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `,
    fragmentShader: `
    uniform sampler2D uMap;
    uniform float uTime;
    uniform float uShaderStrength;
    uniform float uRimIntensity;
    uniform float uIsOverlay;
    uniform vec3 uFirePos;
    uniform vec3 uSunDir;
    uniform vec3 uKeyDir;
    uniform vec3 uRimWarm;
    uniform vec3 uRimCool;
    uniform vec3 uAmbientTint;

    varying vec2 vUv;
    varying vec3 vWorldNormal;
    varying vec3 vWorldPos;
    varying float vHeightNorm;

    void main() {
      vec4 tex = texture2D(uMap, vUv);
      if (uIsOverlay > 0.5 && tex.a < 0.5) discard;

      vec3 N = normalize(vWorldNormal);
      vec3 V = normalize(cameraPosition - vWorldPos);

      vec3 toFire = uFirePos - vWorldPos;
      float fireDist = length(toFire);
      vec3 L = toFire / max(fireDist, 0.001);
      float flicker = 0.92 + 0.06 * sin(uTime * 11.0) + 0.04 * cos(uTime * 17.5);
      float atten = flicker / (1.0 + 0.14 * fireDist + 0.09 * fireDist * fireDist);
      float fireDiff = max(dot(N, L), 0.0) * 0.85 + 0.15;
      float verticalAO = mix(0.78, 1.05, vHeightNorm);
      float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 3.0);

      // Balanced night-winter lighting so dark skins stay clearly visible
      float moonDiff = max(dot(N, normalize(uSunDir)), 0.0) * 0.55 + 0.45;
      vec3 ambient = tex.rgb * vec3(0.32, 0.38, 0.48) * moonDiff;
      vec3 fireLight = tex.rgb * uRimWarm * (fireDiff * atten * 3.2);
      vec3 flatLit = ambient + fireLight;

      vec3 lit = ambient * verticalAO + fireLight * verticalAO;
      lit += uRimWarm * fresnel * max(dot(N, L), 0.0) * atten * 0.85 * uRimIntensity;
      lit += uRimCool * fresnel * 0.28 * uRimIntensity;

      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 22.0) * atten * 0.18;
      lit += uRimWarm * spec;

      vec3 finalColor = mix(flatLit, lit, uShaderStrength);
      gl_FragColor = vec4(finalColor, tex.a);
    }
  `,
  });
}

export const shaderState = { enabled: true, rimIntensity: 0.85 };
export const baseSkinMat = createCharacterShaderMaterial(false);
export const overlaySkinMat = createCharacterShaderMaterial(true);

export const playerRoot = new THREE.Group();
export const playerScale = 1 / 16; // TRUE Minecraft scale: 32px tall = EXACTLY 2.0 blocks!
playerRoot.scale.setScalar(playerScale);
playerRoot.position.set(1.32, 0.0, 0.55);
scene.add(playerRoot);

export let parts = {};
let _frostBreathRef = null;

// Authentic Minecraft 64x32 equipment textures from uploaded texture pack
const equipTexLoader = new THREE.TextureLoader();
function loadEquipTex(path) {
  const t = equipTexLoader.load(path);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const netheriteHelmetTex = loadEquipTex("assets/equipment/helmet_netherite.png");
const elytraWingTex = loadEquipTex("assets/equipment/elytra.png");

function makeEquipBox(w, h, d, u, v, tw, th, mat, inflate = 0) {
  const geo = new THREE.BoxGeometry(w + inflate * 2, h + inflate * 2, d + inflate * 2);
  const uv = geo.attributes.uv;
  const setFace = (fi, rx, ry, rw, rh, flipX = false) => {
    const x0 = (rx + (flipX ? rw : 0)) / tw;
    const x1 = (rx + (flipX ? 0 : rw)) / tw;
    const y0 = 1 - ry / th;
    const y1 = 1 - (ry + rh) / th;
    const o = fi * 4;
    uv.setXY(o + 0, x0, y0);
    uv.setXY(o + 1, x1, y0);
    uv.setXY(o + 2, x0, y1);
    uv.setXY(o + 3, x1, y1);
  };
  // Three.js BoxGeometry faces: 0=+x(left), 1=-x(right), 2=+y(top), 3=-y(bottom), 4=+z(front), 5=-z(back)
  setFace(0, u + d + w, v + d, d, h);
  setFace(1, u, v + d, d, h);
  setFace(2, u + d, v, w, d);
  setFace(3, u + d + w, v, w, d);
  setFace(4, u + d, v + d, w, h);
  setFace(5, u + d + w + d, v + d, w, h);
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildPlayerModel(modelType) {
  while (playerRoot.children.length > 0) {
    const child = playerRoot.children.pop();
    if (child.traverse) {
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
    }
  }

  const isSlim = modelType === "slim";
  const armW = isSlim ? 3 : 4;
  const armOffsetX = 4 + armW / 2;

  const headPivot = new THREE.Group();
  headPivot.rotation.order = "YXZ";
  headPivot.position.set(0, 24, 0);
  const headInner = makeSkinPart(8, 8, 8, 0, 0, baseSkinMat, 0);
  headInner.position.set(0, 4, 0);
  const headOuter = makeSkinPart(8, 8, 8, 32, 0, overlaySkinMat, 0.5);
  headOuter.position.set(0, 4, 0);
  // 3D Voxel Santa Claus Hat mounted on headPivot (in Minecraft pixel units)
  const santaHatGroup = new THREE.Group();
  const santaWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.92,
    emissive: 0x161b26,
    emissiveIntensity: 0.35,
  });
  const santaRedMat = new THREE.MeshStandardMaterial({
    color: 0xd62828,
    roughness: 0.78,
    emissive: 0x2a0808,
    emissiveIntensity: 0.35,
  });
  const addHatBox = (w, h, d, x, y, z, mat, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    santaHatGroup.add(m);
  };
  // Fluffy white brim
  addHatBox(9.4, 1.9, 9.4, 0, 8.2, 0, santaWhiteMat);
  // Red stepped conical cap curving slightly right/back
  addHatBox(8.2, 2.1, 8.2, 0, 10.0, 0, santaRedMat);
  addHatBox(6.6, 1.9, 6.6, 0.55, 11.75, -0.55, santaRedMat, -0.08, -0.1);
  addHatBox(5.0, 1.7, 5.0, 1.45, 13.1, -1.35, santaRedMat, -0.16, -0.2);
  addHatBox(3.5, 1.5, 3.5, 2.65, 13.9, -2.35, santaRedMat, -0.24, -0.35);
  addHatBox(2.4, 1.9, 2.4, 4.1, 13.15, -3.1, santaRedMat, -0.3, -0.55);
  // Fluffy white pom-pom tip
  addHatBox(2.5, 2.5, 2.5, 4.9, 11.95, -3.45, santaWhiteMat);
  // --- Demo 3D Accessories (Head) ---
  function makeVoxel(w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    return m;
  }

  // Miner Helmet (yellow hard hat + headlamp)
  const minerHatGroup = new THREE.Group();
  const minerYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.15 });
  const minerDark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
  const minerLamp = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0x7dd3fc, emissiveIntensity: 1.6, roughness: 0.15 });
  minerHatGroup.add(
    makeVoxel(9.4, 1.0, 10.6, 0, 8.1, 0.45, minerYellow),
    makeVoxel(8.6, 3.0, 8.6, 0, 9.9, 0, minerYellow),
    makeVoxel(7.2, 1.3, 7.2, 0, 11.7, 0, minerYellow),
    makeVoxel(1.4, 3.4, 8.9, 0, 10.1, 0, minerYellow),
    makeVoxel(3.2, 2.2, 1.2, 0, 9.9, 4.7, minerDark),
    makeVoxel(2.2, 1.3, 0.7, 0, 9.9, 5.2, minerLamp),
  );

  // Authentic Minecraft Netherite Armor Helmet (64x32 texture from uploaded pack)
  const armorHelmetGroup = new THREE.Group();
  const helmetMat = new THREE.MeshStandardMaterial({
    map: netheriteHelmetTex,
    transparent: true,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.36,
    metalness: 0.58,
  });
  const helmetMesh = makeEquipBox(8, 8, 8, 0, 0, 64, 32, helmetMat, 0.55);
  helmetMesh.position.set(0, 4, 0);
  armorHelmetGroup.add(helmetMesh);

  // Golden Pixel Halo Ring
  const haloRingGroup = new THREE.Group();
  const haloMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.25, roughness: 0.2, metalness: 0.4 });
  haloRingGroup.add(
    makeVoxel(6.6, 0.8, 0.9, 0, 11.4, -3.2, haloMat),
    makeVoxel(6.6, 0.8, 0.9, 0, 11.4, 3.2, haloMat),
    makeVoxel(0.9, 0.8, 5.6, -3.2, 11.4, 0, haloMat),
    makeVoxel(0.9, 0.8, 5.6, 3.2, 11.4, 0, haloMat),
  );

  headPivot.add(headInner, headOuter, santaHatGroup, minerHatGroup, armorHelmetGroup, haloRingGroup);
  playerRoot.add(headPivot);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 18, 0);
  const bodyInner = makeSkinPart(8, 12, 4, 16, 16, baseSkinMat, 0);
  const bodyOuter = makeSkinPart(
    8,
    12,
    4,
    16,
    32,
    overlaySkinMat,
    0.25,
  );
  bodyGroup.add(bodyInner, bodyOuter);
  // --- Demo 3D Accessories (Back: mounted at bodyGroup local origin y=0!) ---
  const backpackGroup = new THREE.Group();
  const bagBrown = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.82 });
  const bagDark = new THREE.MeshStandardMaterial({ color: 0x452610, roughness: 0.85 });
  const bagRoll = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.72 });
  const bagGold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.65 });
  backpackGroup.add(
    // Main pack tucked neatly against torso back (torso z spans -2..+2)
    makeVoxel(6.8, 8.2, 3.4, 0, -0.4, -3.7, bagBrown),
    // Top flap
    makeVoxel(7.2, 2.0, 3.8, 0, 3.2, -3.7, bagDark),
    // Lower pocket
    makeVoxel(5.6, 3.0, 1.2, 0, -2.5, -5.6, bagDark),
    // Brass buckle
    makeVoxel(1.2, 1.0, 0.5, 0, 2.1, -5.7, bagGold),
    // Rolled blanket on top
    makeVoxel(6.2, 1.8, 1.8, 0, 4.9, -3.5, bagRoll),
    // Shoulder straps wrapping cleanly to front of torso
    makeVoxel(1.2, 10.2, 0.6, -2.4, 0.6, 2.15, bagDark),
    makeVoxel(1.2, 10.2, 0.6, 2.4, 0.6, 2.15, bagDark),
    makeVoxel(1.2, 0.7, 4.6, -2.4, 6.05, -0.2, bagDark),
    makeVoxel(1.2, 0.7, 4.6, 2.4, 6.05, -0.2, bagDark),
  );

  // Authentic Minecraft Elytra (64x32 texture from uploaded pack, mounted on back of torso)
  const elytraGroup = new THREE.Group();
  const elytraMat = new THREE.MeshStandardMaterial({
    map: elytraWingTex,
    transparent: true,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.42,
    metalness: 0.25,
  });
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(1.2, 5.2, -2.45);
  const leftWing = makeEquipBox(10, 20, 2, 22, 0, 64, 32, elytraMat, 0);
  leftWing.scale.set(0.72, 0.72, 0.72);
  leftWing.position.set(2.4, -6.6, -0.5);
  leftWingPivot.add(leftWing);
  leftWingPivot.rotation.set(0.18, 0.14, 0.22);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(-1.2, 5.2, -2.45);
  const rightWing = makeEquipBox(10, 20, 2, 22, 0, 64, 32, elytraMat, 0);
  rightWing.scale.set(-0.72, 0.72, 0.72);
  rightWing.position.set(-2.4, -6.6, -0.5);
  rightWingPivot.add(rightWing);
  rightWingPivot.rotation.set(0.18, -0.14, -0.22);
  elytraGroup.add(leftWingPivot, rightWingPivot);

  bodyGroup.add(backpackGroup, elytraGroup);
  playerRoot.add(bodyGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-armOffsetX, 22, 0);
  const rightArmInner = makeSkinPart(
    armW,
    12,
    4,
    40,
    16,
    baseSkinMat,
    0,
  );
  rightArmInner.position.set(0, -4, 0);
  const rightArmOuter = makeSkinPart(
    armW,
    12,
    4,
    40,
    32,
    overlaySkinMat,
    0.25,
  );
  rightArmOuter.position.set(0, -4, 0);
  rightArmPivot.add(rightArmInner, rightArmOuter);
  playerRoot.add(rightArmPivot);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(armOffsetX, 22, 0);
  const leftArmInner = makeSkinPart(
    armW,
    12,
    4,
    32,
    48,
    baseSkinMat,
    0,
  );
  leftArmInner.position.set(0, -4, 0);
  const leftArmOuter = makeSkinPart(
    armW,
    12,
    4,
    48,
    48,
    overlaySkinMat,
    0.25,
  );
  leftArmOuter.position.set(0, -4, 0);
  leftArmPivot.add(leftArmInner, leftArmOuter);
  playerRoot.add(leftArmPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-2, 12, 0);
  const rightLegInner = makeSkinPart(4, 12, 4, 0, 16, baseSkinMat, 0);
  rightLegInner.position.set(0, -6, 0);
  const rightLegOuter = makeSkinPart(
    4,
    12,
    4,
    0,
    32,
    overlaySkinMat,
    0.25,
  );
  rightLegOuter.position.set(0, -6, 0);
  rightLegPivot.add(rightLegInner, rightLegOuter);
  playerRoot.add(rightLegPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(2, 12, 0);
  const leftLegInner = makeSkinPart(4, 12, 4, 16, 48, baseSkinMat, 0);
  leftLegInner.position.set(0, -6, 0);
  const leftLegOuter = makeSkinPart(
    4,
    12,
    4,
    0,
    48,
    overlaySkinMat,
    0.25,
  );
  leftLegOuter.position.set(0, -6, 0);
  leftLegPivot.add(leftLegInner, leftLegOuter);
  playerRoot.add(leftLegPivot);

  // Animated 4-Pointed Star Aura (real diamond/cross stars swirling & pulsing around character)
  const sparkleAuraGroup = new THREE.Group();
  const starGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.85,
    roughness: 0.15,
    metalness: 0.2,
  });
  const starCyanMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.85,
    roughness: 0.15,
    metalness: 0.2,
  });
  function createStarMesh(mat) {
    const g = new THREE.Group();
    const spikeV = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), mat);
    spikeV.scale.set(0.32, 1.75, 0.32);
    const spikeH = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), mat);
    spikeH.scale.set(1.75, 0.32, 0.32);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), mat);
    g.add(spikeV, spikeH, core);
    return g;
  }
  for (let i = 0; i < 10; i++) {
    const star = createStarMesh(i % 2 === 0 ? starGoldMat : starCyanMat);
    const radius = 10.5 + (i % 3) * 2.2;
    const baseAngle = (i / 10) * Math.PI * 2;
    const baseY = 5 + (i % 5) * 6.0;
    star.position.set(Math.cos(baseAngle) * radius, baseY, Math.sin(baseAngle) * radius);
    star.userData = { radius, baseAngle, baseY, speed: 0.9 + (i % 3) * 0.28, phase: i * 0.92 };
    sparkleAuraGroup.add(star);
  }
  playerRoot.add(sparkleAuraGroup);

  parts = {
    headPivot,
    headOuter,
    santaHatGroup,
    minerHatGroup,
    armorHelmetGroup,
    haloRingGroup,
    backpackGroup,
    elytraGroup,
    leftWingPivot,
    rightWingPivot,
    sparkleAuraGroup,
    bodyGroup,
    bodyOuter,
    rightArmPivot,
    rightArmOuter,
    leftArmPivot,
    leftArmOuter,
    rightLegPivot,
    rightLegOuter,
    leftLegPivot,
    leftLegOuter,
  };
  applyLayerVisibility();
  if (_frostBreathRef && headPivot) {
    _frostBreathRef.position.set(0, 0.4, 4.35);
    headPivot.add(_frostBreathRef);
  }
}

export function applyAccessoryVisibility() {
  const acc = playerState.accessories;
  if (parts.santaHatGroup) parts.santaHatGroup.visible = acc.head === "santaHat";
  if (parts.minerHatGroup) parts.minerHatGroup.visible = acc.head === "minerHat";
  if (parts.armorHelmetGroup) parts.armorHelmetGroup.visible = acc.head === "armorHelmet";
  if (parts.backpackGroup) parts.backpackGroup.visible = acc.back === "backpack";
  if (parts.elytraGroup) parts.elytraGroup.visible = acc.back === "elytra";
  if (parts.haloRingGroup) parts.haloRingGroup.visible = !!acc.haloRing;
  if (parts.sparkleAuraGroup) parts.sparkleAuraGroup.visible = !!acc.sparkleAura;
}

export function applyLayerVisibility() {
  if (!parts.headOuter) return;
  parts.headOuter.visible = playerState.layers.hat;
  parts.bodyOuter.visible = playerState.layers.jacket;
  parts.rightArmOuter.visible = playerState.layers.sleeves;
  parts.leftArmOuter.visible = playerState.layers.sleeves;
  parts.rightLegOuter.visible = playerState.layers.pants;
  parts.leftLegOuter.visible = playerState.layers.pants;
  applyAccessoryVisibility();
}

export function applySkinCanvas(newCanvas) {
  playerState.currentCanvas = normalizeSkinCanvas(newCanvas);
  skinTexture.image = playerState.currentCanvas;
  skinTexture.needsUpdate = true;
}

export function loadDefaultSkin() {
  const img = new Image();
  img.onload = () => {
    applySkinCanvas(img);
  };
  img.src = DEFAULT_SKIN_DATA_URL;
}

buildPlayerModel(playerState.modelType);
loadDefaultSkin();


// Volumetric cold-air frost breath (single draw-call THREE.Points + soft GLSL wisps)
export const frostBreathCount = 14;
export const frostBreathPuffs = [];
export const frostBreathGroup = new THREE.Group();
_frostBreathRef = frostBreathGroup;
const breathPositions = new Float32Array(frostBreathCount * 3);
const breathSizes = new Float32Array(frostBreathCount);
const breathAlphas = new Float32Array(frostBreathCount);
const breathSeeds = new Float32Array(frostBreathCount);

for (let i = 0; i < frostBreathCount; i++) {
  breathSeeds[i] = Math.random() * 100.0;
  breathSizes[i] = 1.0;
  breathAlphas[i] = 0.0;
  frostBreathPuffs.push({
    offset: i / frostBreathCount,
    spreadX: (Math.random() - 0.5) * 1.15,
    spreadY: (Math.random() - 0.5) * 0.45,
    drift: 0.75 + Math.random() * 0.55,
  });
}

export const frostBreathGeo = new THREE.BufferGeometry();
frostBreathGeo.setAttribute("position", new THREE.BufferAttribute(breathPositions, 3));
frostBreathGeo.setAttribute("aSize", new THREE.BufferAttribute(breathSizes, 1));
frostBreathGeo.setAttribute("aAlpha", new THREE.BufferAttribute(breathAlphas, 1));
frostBreathGeo.setAttribute("aSeed", new THREE.BufferAttribute(breathSeeds, 1));

export const frostBreathMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  },
  vertexShader: `
    attribute float aSize;
    attribute float aAlpha;
    attribute float aSeed;
    uniform float uPixelRatio;
    varying float vAlpha;
    varying float vSeed;
    void main() {
      vAlpha = aAlpha;
      vSeed = aSeed;
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPos;
      gl_PointSize = aSize * uPixelRatio * (185.0 / max(0.6, -mvPos.z));
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying float vAlpha;
    varying float vSeed;
    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }
    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float d = length(uv) * 2.0;
      if (d > 1.0) discard;
      float radial = pow(1.0 - d, 1.9);
      vec2 nUv = uv * 3.8 + vec2(vSeed, uTime * 0.45);
      float wisp = noise(nUv) * 0.6 + noise(nUv * 2.1 - vec2(uTime * 0.25, 0.0)) * 0.4;
      float alpha = radial * smoothstep(0.18, 0.92, wisp + radial * 0.42) * vAlpha;
      if (alpha < 0.01) discard;
      vec3 col = mix(vec3(0.80, 0.90, 0.99), vec3(0.97, 0.99, 1.0), radial);
      gl_FragColor = vec4(col, alpha);
    }
  `,
  transparent: true,
  depthWrite: false,
});

export const frostBreathPoints = new THREE.Points(frostBreathGeo, frostBreathMat);
frostBreathGroup.add(frostBreathPoints);
// Attach directly to headPivot at local mouth/chin height (y=0.4 -> world 24.4)
// so volumetric frost breath turns and tilts seamlessly with the character's head!
frostBreathGroup.position.set(0, 0.4, 4.35);
if (parts.headPivot) {
  parts.headPivot.add(frostBreathGroup);
} else {
  frostBreathGroup.position.set(0, 24.4, 4.35);
  playerRoot.add(frostBreathGroup);
}
