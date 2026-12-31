import THREE from "./three.js";
import { camera } from "./core.js";
import { camState } from "./camera-state.js";
import { campfireGroup, flames, smokePoints, embers } from "./props.js";
import { vaultBase, vaultLidMesh, vaultClasp } from "./vault.js";
import { tentPaintingMesh, tentPaintingState, getCurrentPainting } from "./tent-painting.js";
import { playRanksFlameTransition, openTentPaintingFocus } from "./closeup-transitions.js";
import { navigateWithBurn } from "./burn-transition.js";
import { showToast, playClick, playHover } from "./audio.js";

// ============================================================
// Thick Hover Outline System (Active ONLY in Focused Mode)
// Targets: Campfire (ranks), Chest/Crate (keys), Painting 1-5 (tent/about)
// Uses dual BackSide shells + crisp EdgesGeometry for thick WebGL outlines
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
    edgeOpacity: 1.0,
    innerOpacity: 0.86,
    outerOpacity: 0.34,
    innerScale: 1.095,
    outerScale: 1.16,
  },
  keys: {
    color: 0x63d9ff,
    edgeOpacity: 1.0,
    innerOpacity: 0.86,
    outerOpacity: 0.34,
    innerScale: 1.08,
    outerScale: 1.135,
  },
  tent: {
    color: 0x38bdf8,
    edgeOpacity: 1.0,
    innerOpacity: 0.88,
    outerOpacity: 0.36,
    innerScale: 1.065,
    outerScale: 1.115,
  },
};

function attachOutline(mesh, cfg) {
  if (!mesh || !mesh.geometry) return null;

  const holder = new THREE.Group();
  holder.name = "hover-outline-layer";
  holder.userData.isOutlineLayer = true;
  holder.raycast = () => {};

  // 1. Crisp Minecraft-style wireframe edges
  const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 25);
  const edgeMat = new THREE.LineBasicMaterial({
    color: cfg.color,
    transparent: true,
    opacity: 0,
    depthTest: true,
  });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.scale.setScalar(1.028);
  edges.raycast = () => {};

  // 2. Thick solid inner BackSide outline shell
  const innerMat = new THREE.MeshBasicMaterial({
    color: cfg.color,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const innerHull = new THREE.Mesh(mesh.geometry, innerMat);
  innerHull.scale.setScalar(cfg.innerScale);
  innerHull.raycast = () => {};

  // 3. Wide soft outer glow halo shell
  const outerMat = new THREE.MeshBasicMaterial({
    color: cfg.color,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const outerHull = new THREE.Mesh(mesh.geometry, outerMat);
  outerHull.scale.setScalar(cfg.outerScale);
  outerHull.raycast = () => {};

  holder.add(edges, innerHull, outerHull);
  mesh.add(holder);

  return { holder, edgeMat, innerMat, outerMat };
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
  prevHoveredTarget: null,
  strength: { ranks: 0, keys: 0, tent: 0 },
  lastPaintingId: null,
};

Object.keys(TARGET_MESHES).forEach((id) => {
  const cfg = OUTLINE_CONFIGS[id];
  TARGET_MESHES[id].forEach((mesh) => {
    const layer = attachOutline(mesh, cfg);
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
    l.innerMat.color.setHex(hex);
    l.outerMat.color.setHex(hex);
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
    playClick();
    playRanksFlameTransition("ranks.html");
  } else if (focusedId === "keys") {
    playClick();
    showToast("Crate — uji keberuntunganmu di dalam server!");
  } else if (focusedId === "tent") {
    const cur = getCurrentPainting();
    if (!tentPaintingState.focused) {
      playClick();
      openTentPaintingFocus();
    } else if (cur && cur.id) {
      playClick();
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

  // Trigger hud_bubble hover sound strictly when entering a 3D model hover
  if (
    outlineState.hoveredTarget &&
    outlineState.hoveredTarget !== outlineState.prevHoveredTarget
  ) {
    playHover();
  }
  outlineState.prevHoveredTarget = outlineState.hoveredTarget;

  const shouldPointer = Boolean(outlineState.hoveredTarget);
  if (shouldPointer !== lastCursorPointer) {
    lastCursorPointer = shouldPointer;
    document.body.style.cursor = shouldPointer ? "pointer" : "";
  }

  const lerpRate = 1 - Math.exp(-14 * Math.min(dt, 0.05));
  const pulse = 0.88 + 0.12 * Math.sin(t * 6.0);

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
        l.edgeMat.opacity = s * cfg.edgeOpacity;
        l.innerMat.opacity = s * cfg.innerOpacity * pulse;
        l.outerMat.opacity = s * cfg.outerOpacity * pulse;
      }
    }
  });
}
