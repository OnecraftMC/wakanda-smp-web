import THREE from "./three.js";
import { camState } from "./camera-state.js";
import { playClick } from "./audio.js";
import { setCraftingTableInteractive, isCraftingTableInteractive } from "./crafting-table-ui.js";

let activeTransition = false;

function startCameraDive(posArr, targetArr) {
  window.__wakandaDiveTarget = {
    pos: new THREE.Vector3(posArr[0], posArr[1], posArr[2]),
    target: new THREE.Vector3(targetArr[0], targetArr[1], targetArr[2]),
  };
}

function clearCameraDive() {
  window.__wakandaDiveTarget = null;
}

// ============================================================
// 1. Ranks Unique Transition — Dive into Red Campfire Flame + Crimson Ember Surge
// ============================================================
export function playRanksFlameTransition(url = "ranks.html") {
  if (activeTransition) return;
  activeTransition = true;
  camState.lockedId = "ranks";
  playClick(420);

  // Dive camera straight toward the burning red campfire flame
  startCameraDive([-0.82, 0.78, -0.45], [-1.0, 0.58, -1.55]);

  let overlay = document.getElementById("ranks-flame-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "ranks-flame-overlay";
    overlay.className = "ranks-flame-overlay";
    const wall = document.createElement("div");
    wall.className = "flame-wall";
    const crest = document.createElement("div");
    crest.className = "flame-crest";
    wall.appendChild(crest);
    const embersLayer = document.createElement("div");
    embersLayer.className = "flame-embers";
    overlay.appendChild(wall);
    overlay.appendChild(embersLayer);
    document.body.appendChild(overlay);
  }

  // Trigger camera toward campfire, then sweep the fire wall bottom -> top
  setTimeout(() => {
    overlay.classList.add("active");
  }, 220);

  setTimeout(() => {
    window.location.href = url;
  }, 1060);
}

// ============================================================
// 2. In-Game Commands — Flat Top-Down Focus Directly Onto the 3D Crafting Table Surface
//    (No modal card — the 3D crafting table top itself is interactive!)
// ============================================================
function ensureCraftExitPill() {
  let pill = document.getElementById("craft-table-exit");
  if (pill) return pill;
  pill = document.createElement("button");
  pill.id = "craft-table-exit";
  pill.type = "button";
  pill.className = "craft-table-exit";
  pill.textContent = "← Keluar dari Crafting Table (Esc)";
  pill.addEventListener("click", closeCraftingTableFocus);
  document.body.appendChild(pill);
  return pill;
}

export function closeCraftingTableFocus() {
  if (!isCraftingTableInteractive() && !window.__wakandaDiveTarget) return;
  setCraftingTableInteractive(false);
  clearCameraDive();
  const pill = document.getElementById("craft-table-exit");
  if (pill) pill.classList.remove("visible");
  playClick(340);
}

export function openCraftingTableFocus() {
  camState.lockedId = "commands";
  playClick(520);
  // Look nearly straight down onto the flat top face of the crafting table at (-3, 1.0, -3)
  startCameraDive([-3.0, 2.28, -2.74], [-3.0, 1.0, -3.0]);
  setCraftingTableInteractive(true);
  const pill = ensureCraftExitPill();
  pill.classList.add("visible");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isCraftingTableInteractive()) {
    closeCraftingTableFocus();
  }
});
