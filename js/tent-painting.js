import THREE from "./three.js";
import { worldGroup } from "./world.js";

export const PAINTINGS = [
  { id: "pool", title: "The Pool", src: "assets/paintings/pool.png" },
  { id: "courbet", title: "Courbet", src: "assets/paintings/courbet.png" },
  { id: "sea", title: "Seaside", src: "assets/paintings/sea.png" },
  { id: "sunset", title: "Sunset", src: "assets/paintings/sunset.png" },
  { id: "creebet", title: "Creebet", src: "assets/paintings/creebet.png" },
];

const texLoader = new THREE.TextureLoader();

function loadPixelTex(url) {
  const t = texLoader.load(url);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const backTex = loadPixelTex("assets/paintings/back.png");
const paintingTextures = PAINTINGS.map((p) => loadPixelTex(p.src));

export const tentPaintingState = {
  index: 0,
  focused: false,
};

// Authentic 2x1 Minecraft painting block mounted on the inside back wall of the tent
const backMat = new THREE.MeshStandardMaterial({
  map: backTex,
  roughness: 0.9,
  metalness: 0.0,
});
const frontMat = new THREE.MeshStandardMaterial({
  map: paintingTextures[0],
  roughness: 0.86,
  metalness: 0.0,
});

// BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
const paintingGeo = new THREE.BoxGeometry(2.0, 1.0, 0.08);
export const tentPaintingMesh = new THREE.Mesh(paintingGeo, [
  backMat,
  backMat,
  backMat,
  backMat,
  frontMat,
  backMat,
]);
tentPaintingMesh.position.set(-2.46, 1.50, -6.55);
tentPaintingMesh.rotation.y = Math.PI / 2;
tentPaintingMesh.castShadow = true;
tentPaintingMesh.receiveShadow = true;
worldGroup.add(tentPaintingMesh);

// Subtle warm interior light so the painting reads crisply inside the tent
const paintingLight = new THREE.PointLight(0xffe6b8, 1.15, 4.8, 1.5);
paintingLight.position.set(-1.15, 2.0, -6.55);
worldGroup.add(paintingLight);

export function getCurrentPainting() {
  return PAINTINGS[tentPaintingState.index];
}

export function setPaintingIndex(nextIdx) {
  const n = PAINTINGS.length;
  tentPaintingState.index = ((nextIdx % n) + n) % n;
  frontMat.map = paintingTextures[tentPaintingState.index];
  frontMat.needsUpdate = true;
  return getCurrentPainting();
}

export function stepPainting(delta) {
  return setPaintingIndex(tentPaintingState.index + delta);
}
