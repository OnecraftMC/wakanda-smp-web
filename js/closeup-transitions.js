import THREE from "./three.js";
import { camState } from "./camera-state.js";
import { playClick } from "./audio.js";
import { navigateWithBurn } from "./burn-transition.js";
import { tentPaintingState, getCurrentPainting, stepPainting, PAINTINGS } from "./tent-painting.js";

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
// 1. Ranks Unique Transition — Rising Bottom-to-Top Flame Wall
// ============================================================
export function playRanksFlameTransition(url = "ranks.html") {
  if (activeTransition) return;
  activeTransition = true;
  camState.lockedId = "ranks";
  playClick(420);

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

  setTimeout(() => overlay.classList.add("active"), 220);
  setTimeout(() => { window.location.href = url; }, 1060);
}

// ============================================================
// 2. Tent 2x1 Painting Focus Mode
//    - Hides side hover cards & scroll tracker via body.painting-focused
//    - Flanks ← and → arrows on left/right sides of the painting
//    - Keeps bottom navigation bar with title, Buka Halaman & Exit (Esc)
// ============================================================
function syncPaintingHud() {
  const hud = document.getElementById("tent-painting-hud");
  const titleEl = document.getElementById("painting-title");
  const countEl = document.getElementById("painting-counter");
  const cur = getCurrentPainting();
  if (titleEl) titleEl.textContent = cur.title;
  if (countEl) countEl.textContent = `${tentPaintingState.index + 1}/${PAINTINGS.length}`;
  if (hud) hud.classList.toggle("visible", tentPaintingState.focused);
  document.body.classList.toggle("painting-focused", Boolean(tentPaintingState.focused));
}

function ensurePaintingSideArrows() {
  if (!document.getElementById("painting-arrow-prev")) {
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.id = "painting-arrow-prev";
    prevBtn.className = "painting-side-arrow prev";
    prevBtn.setAttribute("aria-label", "Painting sebelumnya");
    prevBtn.textContent = "←";
    prevBtn.addEventListener("click", () => {
      stepPainting(-1);
      syncPaintingHud();
      playClick();
    });
    document.body.appendChild(prevBtn);
  }
  if (!document.getElementById("painting-arrow-next")) {
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.id = "painting-arrow-next";
    nextBtn.className = "painting-side-arrow next";
    nextBtn.setAttribute("aria-label", "Painting berikutnya");
    nextBtn.textContent = "→";
    nextBtn.addEventListener("click", () => {
      stepPainting(1);
      syncPaintingHud();
      playClick();
    });
    document.body.appendChild(nextBtn);
  }
}

function ensurePaintingHud() {
  ensurePaintingSideArrows();
  let hud = document.getElementById("tent-painting-hud");
  if (hud) return hud;

  hud = document.createElement("div");
  hud.id = "tent-painting-hud";
  hud.className = "tent-painting-hud";

  const info = document.createElement("div");
  info.className = "painting-info";
  const titleEl = document.createElement("span");
  titleEl.id = "painting-title";
  titleEl.className = "painting-title";
  const countEl = document.createElement("span");
  countEl.id = "painting-counter";
  countEl.className = "painting-counter";
  info.append(titleEl, countEl);

  const openBtn = document.createElement("button");
  openBtn.type = "button";
  openBtn.id = "painting-open-btn";
  openBtn.className = "painting-exit-btn";
  openBtn.style.background = "rgba(233, 196, 106, 0.22)";
  openBtn.style.borderColor = "#e9c46a";
  openBtn.style.color = "#fef3c7";
  openBtn.textContent = "Buka Halaman";
  openBtn.addEventListener("click", () => {
    const cur = getCurrentPainting();
    playClick();
    navigateWithBurn(`painting-${cur.id}.html`);
  });

  const exitBtn = document.createElement("button");
  exitBtn.type = "button";
  exitBtn.className = "painting-exit-btn";
  exitBtn.textContent = "Keluar (Esc)";
  exitBtn.addEventListener("click", closeTentPaintingFocus);

  hud.append(info, openBtn, exitBtn);
  document.body.appendChild(hud);
  return hud;
}

export function closeTentPaintingFocus() {
  if (!tentPaintingState.focused && !window.__wakandaDiveTarget && !document.body.classList.contains("painting-focused")) return;
  tentPaintingState.focused = false;
  clearCameraDive();
  document.body.classList.remove("painting-focused");
  syncPaintingHud();
  playClick();
}

export function openTentPaintingFocus() {
  camState.lockedId = "tent";
  tentPaintingState.focused = true;
  playClick();
  startCameraDive([-0.22, 1.50, -6.55], [-2.46, 1.50, -6.55]);
  ensurePaintingHud();
  syncPaintingHud();
}

document.addEventListener("keydown", (e) => {
  if (!tentPaintingState.focused) return;
  if (e.key === "Escape") {
    closeTentPaintingFocus();
  } else if (e.key === "ArrowLeft") {
    stepPainting(-1);
    syncPaintingHud();
    playClick();
  } else if (e.key === "ArrowRight") {
    stepPainting(1);
    syncPaintingHud();
    playClick();
  }
});
