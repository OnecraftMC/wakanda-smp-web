import THREE from "./three.js";
import { blockMaterials, makeVaultChestTexture } from "./textures.js";
import { worldGroup } from "./world.js";
export const fenceGroup = new THREE.Group();
export const fPost = new THREE.Mesh(
  new THREE.BoxGeometry(0.22, 1.85, 0.22),
  blockMaterials.oak_log,
);
fPost.position.set(2.35, 0.92, 0.35);
export const fArm = new THREE.Mesh(
  new THREE.BoxGeometry(0.5, 0.18, 0.18),
  blockMaterials.oak_log,
);
fArm.position.set(2.18, 1.82, 0.35);
export const lanternBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.32, 0.38, 0.32),
  new THREE.MeshBasicMaterial({ color: 0xffd06b }),
);
lanternBody.position.set(2.02, 1.54, 0.35);
export const lanternCap = new THREE.Mesh(
  new THREE.BoxGeometry(0.38, 0.09, 0.38),
  blockMaterials.iron,
);
lanternCap.position.set(2.02, 1.74, 0.35);
export const lanternBase = new THREE.Mesh(
  new THREE.BoxGeometry(0.38, 0.08, 0.38),
  blockMaterials.iron,
);
lanternBase.position.set(2.02, 1.34, 0.35);
fenceGroup.add(fPost, fArm, lanternBody, lanternCap, lanternBase);
worldGroup.add(fenceGroup);

// 7. Procedural 3D Player Vault Chest on oak planks deck (Camera target: Player Vaults)
export const vaultChestGroup = new THREE.Group();
vaultChestGroup.position.set(1.58, 0.0, -0.78);
vaultChestGroup.rotation.y = -0.38;

export const vaultSideMat = new THREE.MeshStandardMaterial({
  map: makeVaultChestTexture(false),
  roughness: 0.78,
  metalness: 0.18,
});
export const vaultFrontMat = new THREE.MeshStandardMaterial({
  map: makeVaultChestTexture(true),
  roughness: 0.78,
  metalness: 0.18,
});
export const vaultBase = new THREE.Mesh(
  new THREE.BoxGeometry(0.875, 0.58, 0.875),
  [
    vaultSideMat,
    vaultSideMat,
    new THREE.MeshBasicMaterial({ color: 0x10282a }),
    vaultSideMat,
    vaultFrontMat,
    vaultSideMat,
  ],
);
vaultBase.position.set(0, 0.29, 0);
vaultBase.castShadow = true;
vaultBase.receiveShadow = true;

// Glowing emerald-cyan vault interior surface visible when lid opens
export const vaultCoreMat = new THREE.MeshBasicMaterial({
  color: 0x4ee6c8,
  transparent: true,
  opacity: 0.35,
});
export const vaultCoreGlow = new THREE.Mesh(
  new THREE.PlaneGeometry(0.74, 0.74),
  vaultCoreMat,
);
vaultCoreGlow.rotation.x = -Math.PI / 2;
vaultCoreGlow.position.set(0, 0.585, 0);

// Hinged lid group pivoted at back edge
export const vaultLidPivot = new THREE.Group();
vaultLidPivot.position.set(0, 0.58, -0.4375);
export const vaultLidMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.89, 0.27, 0.89),
  [
    vaultSideMat,
    vaultSideMat,
    vaultSideMat,
    vaultSideMat,
    vaultFrontMat,
    vaultSideMat,
  ],
);
vaultLidMesh.position.set(0, 0.135, 0.4375);
vaultLidMesh.castShadow = true;
export const vaultClasp = new THREE.Mesh(
  new THREE.BoxGeometry(0.14, 0.22, 0.08),
  new THREE.MeshStandardMaterial({
    color: 0xd9edf7,
    metalness: 0.7,
    roughness: 0.3,
  }),
);
vaultClasp.position.set(0, 0.02, 0.895);
export const vaultRune = new THREE.Mesh(
  new THREE.BoxGeometry(0.06, 0.08, 0.02),
  new THREE.MeshBasicMaterial({ color: 0x4ee6c8 }),
);
vaultRune.position.set(0, 0.0, 0.045);
vaultClasp.add(vaultRune);
vaultLidPivot.add(vaultLidMesh, vaultClasp);

vaultChestGroup.add(vaultBase, vaultCoreGlow, vaultLidPivot);
worldGroup.add(vaultChestGroup);

// 8. Character pedestal reference group (soft contact shadow on planks at y=0.0)
