import THREE from "./three.js";
import { scene, renderer } from "./core.js";
import { BLOCK_SIZE, blockMaterials, tShortGrassAutumn } from "./textures.js";

// ============================================================
// Autumn Forest Camp Voxel World (Night Sky Preserved)
// ============================================================
export const worldGroup = new THREE.Group();
export const farWorldGroup = new THREE.Group();
export const grassGroup = new THREE.Group();
scene.add(worldGroup);
scene.add(farWorldGroup);
scene.add(grassGroup);

export const voxelMap = new Map();
export function setBlock(x, y, z, type) {
  const ix = Math.round(x),
    iy = Math.round(y),
    iz = Math.round(z);
  voxelMap.set(`${ix},${iy},${iz}`, { x: ix, y: iy, z: iz, type });
}

// 1. Autumn ground grid (top surface sits at y = 0.0 because cube center is y = -0.5)
for (let x = -18; x <= 18; x++) {
  for (let z = -22; z <= 6; z++) {
    let topY = -1;
    const distCenter = Math.hypot(x + 0.5, z + 2.5);
    if (z <= -10) {
      topY =
        Math.round(
          Math.sin(x * 0.28) * 1.1 + Math.max(0, (-z - 10) * 0.26),
        ) - 1;
    } else if (distCenter > 8.5) {
      topY = Math.sin(x * 0.5) * Math.cos(z * 0.4) > 0.38 ? 0 : -1;
    }
    for (let y = -1; y < topY; y++) {
      setBlock(x, y, z, "dirt");
    }
    setBlock(x, topY, z, topY >= 0 && z <= -12 && (x + z) % 3 === 0 ? "podzol" : "autumn_grass");
  }
}

// Central dirt_path leading straight from campfire area into the white wool tent
for (let z = -8; z <= -1; z++) {
  for (let x = -2; x <= 0; x++) {
    setBlock(x, -1, z, "dirt_path");
  }
}
// Slightly wider dirt_path around the campfire clearing
for (let x = -3; x <= 1; x++) {
  for (let z = -3; z <= -1; z++) {
    if (x === -3 && z === -1) continue;
    setBlock(x, -1, z, "dirt_path");
  }
}

// Coarse dirt patches under the four tent support posts (matching reference!)
export const dirtCoords = [
  [-2, -5],
  [0, -5],
  [-2, -8],
  [0, -8],
  [-2, -6],
  [0, -6],
];
dirtCoords.forEach(([x, z]) => setBlock(x, -1, z, "coarse_dirt_pack"));

// Mossy cobblestone accents on hillside
export const mossySpots = [
  [-5, 0, -10],
  [-6, 0, -10],
  [3, 0, -10],
  [4, 0, -11],
  [-9, 0, -7],
  [7, 0, -8],
];
mossySpots.forEach(([x, y, z]) => setBlock(x, y, z, "mossy_cobble"));

// Oak Planks camp platform where the player & vault chest stand (top surface at y=0.0)
for (let x = 0; x <= 2; x++) {
  for (let z = -1; z <= 1; z++) {
    setBlock(x, -1, z, "oak_planks");
  }
}

// 2. Autumn Poplar / Dark Oak Tree generator (mixed orange, yellow, red leaves!)
const LEAF_TYPES = [
  "orange_poplar_leaves",
  "yellow_poplar_leaves",
  "red_poplar_leaves",
];

function pickAutumnLeaf(x, y, z, seed = 0) {
  const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed));
  const v = h % 1;
  if (v < 0.56) return LEAF_TYPES[0]; // dominant orange
  if (v < 0.84) return LEAF_TYPES[1]; // warm yellow accents
  return LEAF_TYPES[2]; // subtle red autumn clusters
}

export function placeOakTree(bx, gz, trunkH = 5) {
  for (let y = 0; y < trunkH; y++) {
    setBlock(bx, y, gz, "dark_oak_log");
  }
  const top = trunkH;
  for (let dy = -2; dy <= 1; dy++) {
    const r = dy <= -1 ? 2 : 1;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (dy === 1 && Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
        if (
          r === 2 &&
          Math.abs(dx) === 2 &&
          Math.abs(dz) === 2 &&
          (dx + dz + dy) % 2 === 0
        )
          continue;
        if (dx === 0 && dz === 0 && dy < 0) continue;
        setBlock(bx + dx, top + dy, gz + dz, pickAutumnLeaf(bx + dx, top + dy, gz + dz, bx));
      }
    }
  }
}

export function placeSpruceTree(bx, gz, trunkH = 7) {
  for (let y = 0; y < trunkH; y++) {
    setBlock(bx, y, gz, "dark_oak_log");
  }
  const layers = [
    { dy: -4, r: 2 },
    { dy: -3, r: 2 },
    { dy: -2, r: 2 },
    { dy: -1, r: 1 },
    { dy: 0, r: 1 },
    { dy: 1, r: 0 },
  ];
  layers.forEach(({ dy, r }) => {
    const ly = trunkH + dy;
    if (ly < 2) return;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (r > 0 && Math.abs(dx) === r && Math.abs(dz) === r && dy > -3) continue;
        if (dx === 0 && dz === 0 && ly < trunkH) continue;
        setBlock(bx + dx, ly, gz + dz, pickAutumnLeaf(bx + dx, ly, gz + dz, gz));
      }
    }
  });
  setBlock(bx + 1, trunkH, gz, pickAutumnLeaf(bx + 1, trunkH, gz, 1));
  setBlock(bx - 1, trunkH, gz, pickAutumnLeaf(bx - 1, trunkH, gz, 2));
  setBlock(bx, trunkH, gz + 1, pickAutumnLeaf(bx, trunkH, gz + 1, 3));
  setBlock(bx, trunkH, gz - 1, pickAutumnLeaf(bx, trunkH, gz - 1, 4));
}

// Autumn forest framing the white tent & camp (central night sky + moon stays clear!)
placeSpruceTree(-6, -4, 6);
placeOakTree(-6, -8, 5);
placeSpruceTree(-9, -7, 7);
placeOakTree(-5, -12, 6);
placeSpruceTree(-10, -13, 7);

placeSpruceTree(5, -4, 6);
placeOakTree(4, -8, 5);
placeSpruceTree(8, -6, 7);
placeSpruceTree(9, -12, 8);
placeOakTree(2, -14, 5);
placeSpruceTree(-8, -16, 7);
placeSpruceTree(6, -16, 7);
placeOakTree(12, -16, 5);
placeSpruceTree(-13, -15, 7);

// 3. Preserved Camp Props (TRUE 1x1x1 scale!)
// Sitting logs to the left of campfire
setBlock(-4, 0, -1, "oak_log");
setBlock(-4, 0, -2, "oak_log");

// Authentic Minecraft Crafting Table block beside the campfire/tent (Camera target: In-Game Commands)
setBlock(-3, 0, -3, "crafting_table");

// 4. White Wool A-Frame Tent centered at x = -1, z = -8..-5 (matching reference!)
for (let dz = -8; dz <= -5; dz++) {
  // Lower walls
  setBlock(-3, 0, dz, "white_wool_pack");
  setBlock(1, 0, dz, "white_wool_pack");
  // Stepped A-frame roof
  setBlock(-3, 1, dz, "white_wool_pack");
  setBlock(1, 1, dz, "white_wool_pack");
  setBlock(-2, 2, dz, "white_wool_pack");
  setBlock(0, 2, dz, "white_wool_pack");
  setBlock(-1, 3, dz, "white_wool_pack");
}

// Build ONE InstancedMesh per block type for locked 60 FPS!
export const groupedByType = {};
voxelMap.forEach((b) => {
  if (!groupedByType[b.type]) groupedByType[b.type] = [];
  groupedByType[b.type].push(b);
});

export const unitBlockGeo = new THREE.BoxGeometry(
  BLOCK_SIZE,
  BLOCK_SIZE,
  BLOCK_SIZE,
);
export const dummy = new THREE.Object3D();

function buildInstanced(type, list, targetGroup) {
  if (!list.length) return;
  const mat = blockMaterials[type];
  if (!mat) return;
  const inst = new THREE.InstancedMesh(unitBlockGeo, mat, list.length);
  inst.receiveShadow = renderer.shadowMap.enabled;
  inst.castShadow =
    renderer.shadowMap.enabled &&
    type !== "autumn_grass" &&
    type !== "dirt_path" &&
    type !== "podzol" &&
    type !== "coarse_dirt_pack" &&
    type !== "dirt";
  list.forEach((b, idx) => {
    dummy.position.set(b.x, b.y + 0.5, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  targetGroup.add(inst);
}

Object.entries(groupedByType).forEach(([type, list]) => {
  const nearList = [];
  const farList = [];
  list.forEach((b) => {
    // Render-distance / LOD split: blocks beyond camp radius go into farWorldGroup
    const d = Math.hypot(b.x + 0.5, b.z + 2.5);
    if (d > 11.5 || b.z < -12) farList.push(b);
    else nearList.push(b);
  });
  buildInstanced(type, nearList, worldGroup);
  buildInstanced(type, farList, farWorldGroup);
});

// 5. Autumn short_grass clusters around camp perimeter & rear hills (InstancedMesh crossed planes)
// Deliberately NO green grass in front of campfire!
const grassSpots = [];
for (let x = -11; x <= 10; x++) {
  for (let z = -14; z <= 2; z++) {
    // Keep foreground, campfire clearing, tent interior, and player oak deck completely clean
    if (x >= -3 && x <= 2 && z >= -9 && z <= 2) continue;
    if (z > 0 && x >= -4 && x <= 4) continue;
    const h = Math.abs(Math.sin(x * 91.7 + z * 47.3));
    if (h > 0.62) {
      grassSpots.push([x + (h - 0.8) * 0.6, z + (Math.sin(x * 13 + z * 7) * 0.25)]);
    }
  }
}

if (grassSpots.length > 0) {
  const grassMat = new THREE.MeshStandardMaterial({
    map: tShortGrassAutumn,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.95,
  });
  const grassPlaneGeo = new THREE.PlaneGeometry(0.85, 0.7);
  const instA = new THREE.InstancedMesh(grassPlaneGeo, grassMat, grassSpots.length);
  const instB = new THREE.InstancedMesh(grassPlaneGeo, grassMat, grassSpots.length);
  grassSpots.forEach(([gx, gz], idx) => {
    const key = `${Math.round(gx)},0,${Math.round(gz)}`;
    const baseY = voxelMap.has(key) ? 1.0 : 0.0;
    dummy.position.set(gx, baseY + 0.34, gz);
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    instA.setMatrixAt(idx, dummy.matrix);
    dummy.rotation.set(0, -Math.PI / 4, 0);
    dummy.updateMatrix();
    instB.setMatrixAt(idx, dummy.matrix);
  });
  instA.instanceMatrix.needsUpdate = true;
  instB.instanceMatrix.needsUpdate = true;
  grassGroup.add(instA, instB);
}
