import THREE from "./three.js";
import { scene, isMobileDevice } from "./core.js";
// 8. Character pedestal reference group (soft contact shadow on planks at y=0.0)
export const pedestalGroup = new THREE.Group();
export const shadowGeo = new THREE.PlaneGeometry(1.15, 0.85);
export const shadowCanvas = document.createElement("canvas");
shadowCanvas.width = 64;
shadowCanvas.height = 64;
export const sctx = shadowCanvas.getContext("2d");
export const sgrad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
sgrad.addColorStop(0, "rgba(0,0,0,0.58)");
sgrad.addColorStop(1, "rgba(0,0,0,0)");
sctx.fillStyle = sgrad;
sctx.fillRect(0, 0, 64, 64);
export const shadowTex = new THREE.CanvasTexture(shadowCanvas);
export const contactShadow = new THREE.Mesh(
  shadowGeo,
  new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  }),
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.set(0, 0.015, 0);
pedestalGroup.add(contactShadow);
pedestalGroup.position.set(1.15, 0.0, 0.45);
scene.add(pedestalGroup);

// Warm floating fireflies around the night forest and camp
export const snowCount = isMobileDevice ? 28 : 56;
export const snowPositions = new Float32Array(snowCount * 3);
export const fireflySeeds = [];
for (let i = 0; i < snowCount; i++) {
  const fx = (Math.random() - 0.5) * 14;
  const fy = 0.4 + Math.random() * 4.2;
  const fz = -9 + Math.random() * 11;
  snowPositions[i * 3] = fx;
  snowPositions[i * 3 + 1] = fy;
  snowPositions[i * 3 + 2] = fz;
  fireflySeeds.push({
    bx: fx,
    by: fy,
    bz: fz,
    phase: Math.random() * Math.PI * 2,
    speed: 0.6 + Math.random() * 0.8,
  });
}
export const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute(
  "position",
  new THREE.BufferAttribute(snowPositions, 3),
);
export const snowMat = new THREE.PointsMaterial({
  color: 0xd9ff70,
  size: 0.12,
  transparent: true,
  opacity: 0.88,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
export const snowPoints = new THREE.Points(snowGeo, snowMat);
scene.add(snowPoints);

// ============================================================
