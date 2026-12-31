import THREE from "./three.js";
import { camera } from "./core.js";
import { camState } from "./camera-state.js";
import { campfireGroup, flames, smokePoints, embers } from "./props.js";
import { vaultBase, vaultLidMesh, vaultClasp } from "./vault.js";
import { tentPaintingMesh, tentPaintingState, getCurrentPainting } from "./tent-painting.js";
import { playRanksFlameTransition, openTentPaintingFocus } from "./closeup-transitions.js";
import { navigateWithBurn } from "./burn-transition.js";
import { showToast, playClick } from "./audio.js";

// ============================================================
// Hover Outline System (Active ONLY in Focused Mode)
// Targets: Campfire (ranks), Chest/Crate (keys), Painting 1-5 (tent/about)
// ============================================================

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(-99, -99);
let pointerActive = false;

const BLOCK_UI_SELECTOR = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  ".modal-box",
  ".modal-backdrop.open",
  ".dressing-drawer.open",
  ".path-card",
  ".tent-painting-hud",
].join(", ");

// Distinct outline color for each of the 5 paintings
const PAINTING_OUTLINE_COLORS = {
  pool: 0x38bdf8,    // Aqua Oasis
  courbet: 0xf87171, // Classic Crimson
  sea: 0x2dd4bf,     // Ocean Teal
  sunset: 0xfbbf24,  // Golden Dusk
  creebet: 0x4ade80, // Emerald Night
};

const OUTLINE_CONFIGS = {
  ranks: {
    color: 0xff9c42,
    haloOpacity: 0.22,
    edgeOpacity: 0.95,
    scale: 1.055,
  },
  keys: {
    color: 0x63d9ff,
    haloOpacity: 0.22,
    edgeOpacity: 0.95,
    scale: 1.045,
  },
  tent: {
    color: 0x38bdf8,
    haloOpacity: 0.24,
    edgeOpacity: 0.98,
    scale: 1.04,
  },
};

function attachOutline(mesh, color, scaleFactor) {
  if (!mesh || !mesh.geometry) return null;

  const holder = new THREE.Group();
  holder.name = "hover-outline-layer";
  holder.userData.isOutlineLayer = true;
  holder.raycast = () => {};

  const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 25);
  const edgeMat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    depthTest: true,
  });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.scale.setScalar(1.018);
  edges.raycast = () => {};

  const haloMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(mesh.geometry, haloMat);
  halo.scale.setScalar(scaleFactor);
  halo.raycast = () => {};

  holder.add(edges, halo);
  mesh.add(holder);

  return { holder, edgeMat, haloMat };
}

function collectCampfireSolidMeshes() {
  const excluded = new Set([...flames, smokePoints, ...embers]);
  const list = [];
  campfireGroup.traverse((obj) => {
    if (!obj.isMesh || excluded.has(obj) || obj.userData?.isOutlineLayer) return;
    list.push(obj);
  });
  return list;
}

const TARGET_MESHES = {
  ranks: collectCampfireSolidMeshes(),
  keys: [vaultBase, vaultLidMesh, vaultClasp],
  tent: [tentPaintingMesh],
};

const outlineLayers = {
  ranks: [],
  keys: [],
  tent: [],
};

const outlineState = {
  hoveredTarget: null,
  strength: { ranks: 0, keys: 0, tent: 0 },
  lastPaintingId: null,
};

Object.keys(TARGET_MESHES).forEach((id) => {
  const cfg = OUTLINE_CONFIGS[id];
  TARGET_MESHES[id].forEach((mesh) => {
    const layer = attachOutline(mesh, cfg.color, cfg.scale);
    if (layer) outlineLayers[id].push(layer);
  });
});

function getFocusedTargetId() {
  if (document.body.classList.contains("modal-open")) return null;
  if (document.querySelector(".dressing-drawer.open")) return null;

  if (tentPaintingState.focused) return "tent";
  if (camState.lockedId === "ranks") return "ranks";
  if (camState.lockedId === "keys") return "keys";
  if (camState.lockedId === "tent") return "tent";
  return null;
}

function syncPaintingOutlineColor() {
  const cur = getCurrentPainting();
  if (!cur || cur.id === outlineState.lastPaintingId) return;
  outlineState.lastPaintingId = cur.id;
  const hex = PAINTING_OUTLINE_COLORS[cur.id] ?? 0xe9c46a;
  OUTLINE_CONFIGS.tent.color = hex;
  outlineLayers.tent.forEach((l) => {
    l.edgeMat.color.setHex(hex);
    l.haloMat.color.setHex(hex);
  });
}

function updatePointerFromEvent(e) {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  pointerNDC.x = (e.clientX / w) * 2 - 1;
  pointerNDC.y = -(e.clientY / h) * 2 + 1;
}

window.addEventListener(
  "pointermove",
  (e) => {
    if (e.target && e.target.closest && e.target.closest(BLOCK_UI_SELECTOR)) {
      pointerActive = false;
      outlineState.hoveredTarget = null;
      return;
    }
    updatePointerFromEvent(e);
    pointerActive = true;
  },
  { passive: true },
);

window.addEventListener("pointerleave", () => {
  pointerActive = false;
  outlineState.hoveredTarget = null;
});

window.addEventListener("click", (e) => {
  if (e.target && e.target.closest && e.target.closest(BLOCK_UI_SELECTOR)) return;
  const focusedId = getFocusedTargetId();
  if (!focusedId || outlineState.hoveredTarget !== focusedId) return;

  if (focusedId === "ranks") {
    playRanksFlameTransition("ranks.html");
  } else if (focusedId === "keys") {
    playClick(540);
    showToast("Crate — uji keberuntunganmu di dalam server!");
  } else if (focusedId === "tent") {
    const cur = getCurrentPainting();
    if (!tentPaintingState.focused) {
      openTentPaintingFocus();
    } else if (cur && cur.id) {
      playClick(560);
      navigateWithBurn(`painting-${cur.id}.html`);
    }
  }
});

let lastCursorPointer = false;

export function updateModelOutlines(t, dt) {
  syncPaintingOutlineColor();
  const focusedId = getFocusedTargetId();

  if (focusedId && pointerActive) {
    raycaster.setFromCamera(pointerNDC, camera);
    const candidates = TARGET_MESHES[focusedId] || [];
    const hits = raycaster.intersectObjects(candidates, false);
    outlineState.hoveredTarget = hits.length > 0 ? focusedId : null;
  } else {
    outlineState.hoveredTarget = null;
  }

  const shouldPointer = Boolean(outlineState.hoveredTarget);
  if (shouldPointer !== lastCursorPointer) {
    lastCursorPointer = shouldPointer;
    document.body.style.cursor = shouldPointer ? "pointer" : "";
  }

  const lerpRate = 1 - Math.exp(-12 * Math.min(dt, 0.05));
  const pulse = 0.85 + 0.15 * Math.sin(t * 6.0);

  Object.keys(outlineLayers).forEach((id) => {
    const targetVal = outlineState.hoveredTarget === id ? 1.0 : 0.0;
    outlineState.strength[id] += (targetVal - outlineState.strength[id]) * lerpRate;
    const s = outlineState.strength[id];
    const cfg = OUTLINE_CONFIGS[id];
    const show = s > 0.01;
    const layers = outlineLayers[id];
    for (let i = 0; i < layers.length; i++) {
      const l = layers[i];
      l.holder.visible = show;
      if (show) {
        l.edgeMat.opacity = s * cfg.edgeOpacity * pulse;
        l.haloMat.opacity = s * cfg.haloOpacity * pulse;
      }
    }
  });
}
