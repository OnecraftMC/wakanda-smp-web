import THREE from "./three.js";
import { blockMaterials } from "./textures.js";
import { worldGroup } from "./world.js";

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
