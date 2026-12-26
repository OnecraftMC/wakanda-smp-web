import THREE from "./three.js";
import { isMobileDevice } from "./core.js";
import {
  blockMaterials,
  makeVaultChestTexture,
  campfireFireTex,
  campfireSmokeTex,
  tCampfireLog,
  tCobweb,
} from "./textures.js";
import { worldGroup } from "./world.js";

// Helper for 2D crossed billboard cobweb planes (only inside/corners of tent)
function createCobweb(x, y, z, size = 0.92) {
  const mat = new THREE.MeshBasicMaterial({
    map: tCobweb,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(size, size);
  const p1 = new THREE.Mesh(geo, mat);
  p1.rotation.y = Math.PI / 4;
  const p2 = new THREE.Mesh(geo, mat);
  p2.rotation.y = -Math.PI / 4;
  g.add(p1, p2);
  g.position.set(x, y, z);
  return g;
}

// ============================================================
// 1. White Wool Tent Interior Details (Posts, Barrel, Hay Block, Lantern, Mini Crate, Cobwebs)
// ============================================================
export const tentInteriorGroup = new THREE.Group();

// 4 pale_oak fence-style support posts at front & rear corners of tent opening
const postGeo = new THREE.BoxGeometry(0.24, 2.0, 0.24);
const crossBarGeo = new THREE.BoxGeometry(0.55, 0.14, 0.16);
const postCoords = [
  [-2.0, -5.0, -0.22],
  [0.0, -5.0, 0.22],
  [-2.0, -8.0, -0.22],
  [0.0, -8.0, 0.22],
];
postCoords.forEach(([px, pz, barOffsetX]) => {
  const post = new THREE.Mesh(postGeo, blockMaterials.pale_oak_planks);
  post.position.set(px, 1.0, pz);
  tentInteriorGroup.add(post);

  const barTop = new THREE.Mesh(crossBarGeo, blockMaterials.pale_oak_planks);
  barTop.position.set(px + barOffsetX, 1.66, pz);
  tentInteriorGroup.add(barTop);

  const barLow = new THREE.Mesh(crossBarGeo, blockMaterials.pale_oak_planks);
  barLow.position.set(px + barOffsetX, 1.24, pz);
  tentInteriorGroup.add(barLow);
});

// Barrel tucked on the left side inside the tent (matching reference!)
const barrelMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.95, 0.95, 0.95),
  blockMaterials.barrel,
);
barrelMesh.position.set(-2.3, 0.475, -6.55);
tentInteriorGroup.add(barrelMesh);

// Yellow hay_block sleeping bales on the right side inside the tent (per user choice!)
const hayGeo = new THREE.BoxGeometry(0.86, 0.48, 0.86);
const hayCoords = [
  [0.25, 0.24, -5.75],
  [0.25, 0.24, -6.68],
  [0.25, 0.24, -7.6],
  [-0.58, 0.24, -6.68],
];
hayCoords.forEach(([hx, hy, hz]) => {
  const hay = new THREE.Mesh(hayGeo, blockMaterials.hay_block);
  hay.position.set(hx, hy, hz);
  tentInteriorGroup.add(hay);
});

// Cobwebs draped inside upper tent corners & rear posts (NO bottom-right foreground cobweb!)
tentInteriorGroup.add(createCobweb(-2.25, 1.65, -5.15, 0.85));
tentInteriorGroup.add(createCobweb(-1.55, 1.55, -7.65, 0.88));
tentInteriorGroup.add(createCobweb(-0.35, 1.55, -7.65, 0.82));

// Hanging iron chain + glowing lantern from ridge peak (-1.0, 2.5, -5.85)
export const tentChain = new THREE.Mesh(
  new THREE.BoxGeometry(0.06, 0.62, 0.06),
  blockMaterials.iron,
);
tentChain.position.set(-1.0, 2.22, -5.85);
export const tentLanternBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.24, 0.28, 0.24),
  new THREE.MeshBasicMaterial({ color: 0xffd06b }),
);
tentLanternBody.position.set(-1.0, 1.82, -5.85);
export const tentLanternCap = new THREE.Mesh(
  new THREE.BoxGeometry(0.28, 0.07, 0.28),
  blockMaterials.iron,
);
tentLanternCap.position.set(-1.0, 1.98, -5.85);
export const tentLanternBase = new THREE.Mesh(
  new THREE.BoxGeometry(0.28, 0.07, 0.28),
  blockMaterials.iron,
);
tentLanternBase.position.set(-1.0, 1.66, -5.85);

// Small Crate Key mystery box tucked beside barrel inside left entrance
export const miniCrate = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.42, 0.42),
  new THREE.MeshStandardMaterial({
    map: makeVaultChestTexture(true),
    roughness: 0.8,
  }),
);
miniCrate.position.set(-1.62, 0.21, -5.55);
miniCrate.rotation.y = 0.28;
export const crateGlowStrip = new THREE.Mesh(
  new THREE.BoxGeometry(0.14, 0.12, 0.06),
  new THREE.MeshBasicMaterial({ color: 0xffcf48 }),
);
crateGlowStrip.position.set(0, 0.02, 0.22);
miniCrate.add(crateGlowStrip);

// Gentle floating miniature golden key icon right above mini crate
export const keyIconGroup = new THREE.Group();
export const keyGoldMat = new THREE.MeshBasicMaterial({ color: 0xffd84d });
export const keyHead = new THREE.Mesh(
  new THREE.BoxGeometry(0.16, 0.16, 0.05),
  keyGoldMat,
);
keyHead.position.set(-0.1, 0, 0);
export const keyStem = new THREE.Mesh(
  new THREE.BoxGeometry(0.24, 0.05, 0.05),
  keyGoldMat,
);
keyStem.position.set(0.08, 0, 0);
export const keyTooth1 = new THREE.Mesh(
  new THREE.BoxGeometry(0.05, 0.09, 0.05),
  keyGoldMat,
);
keyTooth1.position.set(0.11, -0.06, 0);
export const keyTooth2 = new THREE.Mesh(
  new THREE.BoxGeometry(0.05, 0.07, 0.05),
  keyGoldMat,
);
keyTooth2.position.set(0.18, -0.05, 0);
keyIconGroup.add(keyHead, keyStem, keyTooth1, keyTooth2);
keyIconGroup.position.set(-1.62, 0.72, -5.55);

tentInteriorGroup.add(
  tentChain,
  tentLanternBody,
  tentLanternCap,
  tentLanternBase,
  miniCrate,
  keyIconGroup,
);
worldGroup.add(tentInteriorGroup);

// ============================================================
// 2. Smooth Stone Slabs flanking the Campfire (matching reference!)
// ============================================================
const slabGeo = new THREE.BoxGeometry(0.98, 0.28, 0.98);
const leftSlab = new THREE.Mesh(slabGeo, blockMaterials.smooth_stone_slab);
leftSlab.position.set(-2.15, 0.14, -1.65);
const rightSlab = new THREE.Mesh(slabGeo, blockMaterials.smooth_stone_slab);
rightSlab.position.set(0.15, 0.14, -1.65);
worldGroup.add(leftSlab, rightSlab);

// ============================================================
// 3. Real-scale Minecraft Campfire at (-1, 0, -1.5) (Camera target: Ranks)
//    NO green grass in front of campfire!
// ============================================================
export const campfireGroup = new THREE.Group();
campfireGroup.position.set(-1, 0.0, -1.5);

// Small stone ring accents around campfire block
for (let i = 0; i < 4; i++) {
  const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
  const st = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.24),
    blockMaterials.mossy_cobble,
  );
  st.position.set(Math.cos(ang) * 0.56, 0.07, Math.sin(ang) * 0.56);
  campfireGroup.add(st);
}

// Crossed charred campfire logs
export const logMat = new THREE.MeshStandardMaterial({
  map: tCampfireLog,
  roughness: 0.92,
});
for (let i = 0; i < 4; i++) {
  const lg = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.2, 0.22),
    logMat,
  );
  lg.position.set(
    i < 2 ? 0 : i === 2 ? -0.25 : 0.25,
    i < 2 ? 0.1 : 0.28,
    i < 2 ? (i === 0 ? -0.25 : 0.25) : 0,
  );
  lg.rotation.y = i < 2 ? 0 : Math.PI / 2;
  campfireGroup.add(lg);
}

// Animated Minecraft campfire_fire.png crossed planes
export const firePlaneMat = new THREE.MeshBasicMaterial({
  map: campfireFireTex,
  transparent: true,
  alphaTest: 0.1,
  side: THREE.DoubleSide,
  depthWrite: false,
});
export const flames = [];
for (let i = 0; i < 2; i++) {
  const fp = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.95),
    firePlaneMat,
  );
  fp.position.set(0, 0.62, 0);
  fp.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
  fp.userData = { baseY: 0.62, phase: i * 1.4 };
  campfireGroup.add(fp);
  flames.push(fp);
}

// Optimized 2D billboard campfire smoke using single draw call (THREE.Points + big_smoke_0..11 sprite sheet)
export const smokeCount = isMobileDevice ? 5 : 7;
export const smokePuffs = [];
const smokePositions = new Float32Array(smokeCount * 3);
const smokeFrames = new Float32Array(smokeCount);
const smokeSizes = new Float32Array(smokeCount);
const smokeAlphas = new Float32Array(smokeCount);

for (let i = 0; i < smokeCount; i++) {
  const baseX = (Math.random() - 0.5) * 0.14;
  const startY = 0.9 + (i / smokeCount) * 3.1;
  const baseZ = (Math.random() - 0.5) * 0.14;
  const life = Math.max(0, Math.min(1, (startY - 0.9) / 3.3));
  smokePuffs.push({
    baseX,
    y: startY,
    baseZ,
    speed: 0.42 + Math.random() * 0.18,
    phase: Math.random() * Math.PI * 2,
  });
  smokePositions[i * 3] = baseX;
  smokePositions[i * 3 + 1] = startY;
  smokePositions[i * 3 + 2] = baseZ;
  smokeFrames[i] = Math.min(11, Math.floor(life * 12));
  smokeSizes[i] = 0.55 + life * 0.42;
  smokeAlphas[i] = (1.0 - life * 0.65) * 0.85;
}

export const smokeGeo = new THREE.BufferGeometry();
smokeGeo.setAttribute("position", new THREE.BufferAttribute(smokePositions, 3));
smokeGeo.setAttribute("aFrame", new THREE.BufferAttribute(smokeFrames, 1));
smokeGeo.setAttribute("aSize", new THREE.BufferAttribute(smokeSizes, 1));
smokeGeo.setAttribute("aAlpha", new THREE.BufferAttribute(smokeAlphas, 1));

export const smokeMat = new THREE.ShaderMaterial({
  uniforms: {
    uMap: { value: campfireSmokeTex },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.25 : 2) },
  },
  vertexShader: `
    attribute float aFrame;
    attribute float aSize;
    attribute float aAlpha;
    uniform float uPixelRatio;
    varying float vFrame;
    varying float vAlpha;
    void main() {
      vFrame = aFrame;
      vAlpha = aAlpha;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      gl_PointSize = aSize * uPixelRatio * (340.0 / max(0.5, -mvPosition.z));
    }
  `,
  fragmentShader: `
    uniform sampler2D uMap;
    varying float vFrame;
    varying float vAlpha;
    void main() {
      float frame = floor(clamp(vFrame, 0.0, 11.0));
      vec2 uv = vec2(gl_PointCoord.x, (frame + gl_PointCoord.y) / 12.0);
      vec4 tex = texture2D(uMap, uv);
      if (tex.a < 0.05) discard;
      gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
    }
  `,
  transparent: true,
  depthWrite: false,
});

export const smokePoints = new THREE.Points(smokeGeo, smokeMat);
campfireGroup.add(smokePoints);

// Rising glowing ember cubes for extra richness during Ranks close-up
export const emberCount = isMobileDevice ? 8 : 16;
export const embers = [];
export const emberGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
export const emberMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
for (let i = 0; i < emberCount; i++) {
  const em = new THREE.Mesh(emberGeo, emberMat);
  const radius = 0.08 + Math.random() * 0.26;
  const ang = Math.random() * Math.PI * 2;
  em.position.set(
    Math.cos(ang) * radius,
    0.45 + Math.random() * 1.6,
    Math.sin(ang) * radius,
  );
  em.userData = {
    ang,
    radius,
    speed: 0.45 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
  };
  campfireGroup.add(em);
  embers.push(em);
}
worldGroup.add(campfireGroup);

// ============================================================
// 4. Christmas Decorations (Tree, Gifts, Wreath, Fairy Lights, Candy Canes, Snowman)
// ============================================================
export const christmasGroup = new THREE.Group();
export const christmasBulbs = [];

function makeGiftBox(x, z, size, wrapColor, ribbonColor, rotY = 0) {
  const g = new THREE.Group();
  const wrapMat = new THREE.MeshStandardMaterial({
    color: wrapColor,
    roughness: 0.72,
    emissive: wrapColor,
    emissiveIntensity: 0.08,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.5,
    emissive: ribbonColor,
    emissiveIntensity: 0.16,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), wrapMat);
  body.position.y = size / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  const r1 = new THREE.Mesh(
    new THREE.BoxGeometry(size + 0.025, size + 0.025, size * 0.22),
    ribMat,
  );
  r1.position.y = size / 2;
  const r2 = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.22, size + 0.025, size + 0.025),
    ribMat,
  );
  r2.position.y = size / 2;
  const bow = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.36, size * 0.14, size * 0.14),
    ribMat,
  );
  bow.position.y = size + size * 0.06;
  g.add(body, r1, r2, bow);
  g.position.set(x, 0.0, z);
  g.rotation.y = rotY;
  return g;
}

// 4a. Decorated Christmas Tree beside tent front-left
const xmasTree = new THREE.Group();
xmasTree.position.set(-4.35, 0.0, -5.65);
const trunk = new THREE.Mesh(
  new THREE.BoxGeometry(0.45, 1.0, 0.45),
  blockMaterials.spruce_log,
);
trunk.position.y = 0.5;
trunk.castShadow = true;
xmasTree.add(trunk);

const tierSpecs = [
  { y: 1.05, s: 1.85, h: 0.65 },
  { y: 1.65, s: 1.45, h: 0.62 },
  { y: 2.22, s: 1.05, h: 0.58 },
  { y: 2.75, s: 0.62, h: 0.52 },
];
const leafMat = blockMaterials.winter_spruce_leaves || blockMaterials.frosted_leaves;
tierSpecs.forEach(({ y, s, h }) => {
  const tier = new THREE.Mesh(new THREE.BoxGeometry(s, h, s), leafMat);
  tier.position.y = y;
  tier.castShadow = true;
  tier.receiveShadow = true;
  xmasTree.add(tier);
});

// Glowing golden voxel star topper
const starMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
const starV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.12), starMat);
starV.position.y = 3.25;
const starH = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.12), starMat);
starH.position.y = 3.25;
xmasTree.add(starV, starH);

// Tree ornaments
const ornamentColors = [0xff4d4d, 0xffd166, 0x4cc9f0, 0xf72585];
const ornGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const ornCoords = [
  [0.95, 1.1, 0.35], [-0.95, 1.0, 0.25], [0.35, 1.05, 0.95], [-0.35, 1.12, 0.95],
  [0.74, 1.7, 0.3], [-0.74, 1.6, 0.22], [0.25, 1.68, 0.74], [-0.28, 1.72, -0.74],
  [0.54, 2.25, 0.2], [-0.54, 2.2, 0.18], [0.15, 2.28, 0.54], [0.0, 2.75, 0.34],
];
ornCoords.forEach(([ox, oy, oz], idx) => {
  const col = ornamentColors[idx % ornamentColors.length];
  const mat = new THREE.MeshBasicMaterial({ color: col });
  const b = new THREE.Mesh(ornGeo, mat);
  b.position.set(ox, oy, oz);
  b.userData = { baseColor: col, phase: idx * 0.9 };
  xmasTree.add(b);
  christmasBulbs.push(b);
});
christmasGroup.add(xmasTree);

// Gift boxes under Christmas tree & near player oak deck
christmasGroup.add(makeGiftBox(-3.65, -4.95, 0.42, 0xc92a2a, 0xffd43b, 0.25));
christmasGroup.add(makeGiftBox(-4.85, -4.85, 0.36, 0x2b8a3e, 0xf8f9fa, -0.35));
christmasGroup.add(makeGiftBox(-3.95, -6.45, 0.38, 0x1971c2, 0xffd43b, 0.5));
christmasGroup.add(makeGiftBox(2.25, -0.55, 0.44, 0xd62828, 0xffe066, -0.22));
christmasGroup.add(makeGiftBox(2.58, -0.15, 0.32, 0x2b8a3e, 0xffffff, 0.38));

// 4b. Candy Canes flanking the white tent entrance
function makeCandyCane(x, z, rotY = 0) {
  const g = new THREE.Group();
  const cRed = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45 });
  const cWhite = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.45 });
  const segGeo = new THREE.BoxGeometry(0.11, 0.14, 0.11);
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(segGeo, i % 2 === 0 ? cRed : cWhite);
    seg.position.set(0, 0.07 + i * 0.14, 0);
    g.add(seg);
  }
  const hook1 = new THREE.Mesh(segGeo, cRed);
  hook1.position.set(0.11, 0.91, 0);
  const hook2 = new THREE.Mesh(segGeo, cWhite);
  hook2.position.set(0.22, 0.84, 0);
  g.add(hook1, hook2);
  g.position.set(x, 0.0, z);
  g.rotation.y = rotY;
  return g;
}
christmasGroup.add(makeCandyCane(-2.38, -4.65, 0));
christmasGroup.add(makeCandyCane(0.38, -4.65, Math.PI));

// 4c. Festive Wreath on the white wool tent front peak
const wreath = new THREE.Group();
wreath.position.set(-1.0, 2.7, -4.46);
const wGeo = new THREE.BoxGeometry(0.16, 0.16, 0.12);
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * Math.PI * 2;
  const seg = new THREE.Mesh(wGeo, leafMat);
  seg.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
  wreath.add(seg);
}
const wBowMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.65 });
const wBow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.16), wBowMat);
wBow.position.set(0, -0.26, 0.04);
wreath.add(wBow);
christmasGroup.add(wreath);

// 4d. Twinkling Fairy Lights strung across the tent front gable
const fairyColors = [0xff4d4d, 0xffd166, 0x52b788, 0x72efdd];
const bulbGeo = new THREE.BoxGeometry(0.09, 0.11, 0.09);
const stringPoints = 11;
for (let i = 0; i < stringPoints; i++) {
  const u = i / (stringPoints - 1);
  const bx = -2.85 + u * 3.7;
  const by = 1.32 + Math.sin(u * Math.PI) * 1.08;
  const bz = -4.48;
  const col = fairyColors[i % fairyColors.length];
  const mat = new THREE.MeshBasicMaterial({ color: col });
  const bulb = new THREE.Mesh(bulbGeo, mat);
  bulb.position.set(bx, by, bz);
  bulb.userData = { baseColor: col, phase: i * 0.72 };
  christmasGroup.add(bulb);
  christmasBulbs.push(bulb);
}

// 4e. Voxel Snowmen moved to the LEFT side (clear of the right lantern!)
const snowMatBlock = blockMaterials.snow_block || new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.9 });
const coalMat = new THREE.MeshBasicMaterial({ color: 0x161920 });
const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf77f00, roughness: 0.7 });

function makeSnowman(x, z, rotY = 0.4, scale = 1.0, scarfColor = 0xd62828, withTopHat = false) {
  const g = new THREE.Group();
  const smBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), snowMatBlock);
  smBase.position.y = 0.36;
  smBase.castShadow = true;
  const smBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.56), snowMatBlock);
  smBody.position.y = 0.98;
  smBody.castShadow = true;
  const smHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.46), snowMatBlock);
  smHead.position.y = 1.46;
  smHead.castShadow = true;
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.8 });
  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.11, 0.6), scarfMat);
  scarf.position.y = 1.24;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.08), scarfMat);
  scarfTail.position.set(0.14, 1.08, 0.3);
  const carrot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.24), carrotMat);
  carrot.position.set(0, 1.44, 0.3);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), coalMat);
  eyeL.position.set(-0.1, 1.54, 0.23);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.1;
  const btn1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), coalMat);
  btn1.position.set(0, 1.06, 0.29);
  const btn2 = btn1.clone();
  btn2.position.y = 0.9;
  g.add(smBase, smBody, smHead, scarf, scarfTail, carrot, eyeL, eyeR, btn1, btn2);
  if (withTopHat) {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.85 });
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.56), hatMat);
    brim.position.y = 1.71;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), hatMat);
    crown.position.y = 1.9;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), scarfMat);
    band.position.y = 1.77;
    g.add(brim, crown, band);
  }
  g.position.set(x, 0.0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  return g;
}

// 3 Snowmen grouped cleanly on the left side of the camp
export const snowmen = [
  makeSnowman(-2.95, -0.55, 0.45, 0.9, 0xd62828, true),   // Main snowman with top hat
  makeSnowman(-4.95, -2.95, 0.65, 0.72, 0x1d7ed6, false), // Small blue-scarf snowman
  makeSnowman(-1.65, -3.65, 0.25, 0.76, 0x2b8a3e, false), // Green-scarf snowman near tent path
];
snowmen.forEach((s) => christmasGroup.add(s));

// 4f. 3D Voxel Santa Claus Gnome
function makeSantaGnome(x, z, rotY = 0.25, scale = 1.0) {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xd62828,
    roughness: 0.76,
    emissive: 0x240606,
    emissiveIntensity: 0.3,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf6f8fb,
    roughness: 0.92,
    emissive: 0x151922,
    emissiveIntensity: 0.3,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x232730, roughness: 0.85 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.4, emissive: 0x3b2d00, emissiveIntensity: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1bfa0, roughness: 0.8 });

  // Boots
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.2), bootMat);
  bootL.position.set(-0.1, 0.06, 0.03);
  const bootR = bootL.clone();
  bootR.position.x = 0.1;

  // Plump Santa coat body + belt + buckle
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.38), redMat);
  body.position.y = 0.29;
  body.castShadow = true;
  body.receiveShadow = true;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.4), beltMat);
  belt.position.y = 0.25;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.04), goldMat);
  buckle.position.set(0, 0.25, 0.2);

  // Side arms + mittens
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.14), redMat);
  armL.position.set(-0.27, 0.3, 0);
  const armR = armL.clone();
  armR.position.x = 0.27;
  const cuffL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.15), whiteMat);
  cuffL.position.set(-0.27, 0.18, 0);
  const cuffR = cuffL.clone();
  cuffR.position.x = 0.27;

  // Fluffy white beard draping across the front
  const beardTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.14), whiteMat);
  beardTop.position.set(0, 0.42, 0.18);
  const beardMid = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.12), whiteMat);
  beardMid.position.set(0, 0.28, 0.21);
  const beardTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.1), whiteMat);
  beardTip.position.set(0, 0.19, 0.22);

  // Cute round rosy nose peeking under the hat brim
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.12), skinMat);
  nose.position.set(0, 0.5, 0.22);

  // Tall pointed Santa hat with white brim + pom-pom
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.46), whiteMat);
  brim.position.set(0, 0.56, 0);
  const hat1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.36), redMat);
  hat1.position.set(0, 0.7, 0);
  const hat2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.17, 0.28), redMat);
  hat2.position.set(0.03, 0.86, -0.02);
  hat2.rotation.z = -0.14;
  const hat3 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.2), redMat);
  hat3.position.set(0.09, 1.0, -0.05);
  hat3.rotation.z = -0.28;
  const hat4 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), redMat);
  hat4.position.set(0.17, 1.08, -0.08);
  hat4.rotation.z = -0.5;
  const pom = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), whiteMat);
  pom.position.set(0.24, 1.04, -0.1);

  g.add(
    bootL, bootR, body, belt, buckle,
    armL, armR, cuffL, cuffR,
    beardTop, beardMid, beardTip, nose,
    brim, hat1, hat2, hat3, hat4, pom,
  );
  g.position.set(x, 0.0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  return g;
}

// Placed on the left front corner of the oak deck (visible beside FrostWalker!)
export const santaGnome = makeSantaGnome(0.38, 0.68, 0.22, 1.05);
christmasGroup.add(santaGnome);

worldGroup.add(christmasGroup);
