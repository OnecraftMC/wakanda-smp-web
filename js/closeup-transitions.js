import THREE from "./three.js";
import { camState } from "./camera-state.js";
import { playClick, showToast } from "./audio.js";

// Shared recipe database for the authentic 3x3 Crafting Table Commands UI
const COMMAND_RECIPES = [
  {
    id: "home",
    label: "Home",
    command: "/sethome [nama]  |  /home [nama]",
    copy: "/sethome base",
    desc: "Simpan koordinat rumah pribadi dan teleport kembali kapan saja.",
    result: "Kompas Rumah",
    grid: ["OAK", "BED", "OAK", "WOOD", "RED", "WOOD", "OAK", "WOOD", "OAK"],
  },
  {
    id: "tpa",
    label: "Teleport",
    command: "/tpa <nama>  |  /tpaccept",
    copy: "/tpa ",
    desc: "Kirim permintaan teleport ke teman atau terima ajakan mereka.",
    result: "Ender Pearl",
    grid: ["", "PEARL", "", "PEARL", "EYE", "PEARL", "", "PEARL", ""],
  },
  {
    id: "spawn",
    label: "Spawn",
    command: "/spawn  |  /warp camp",
    copy: "/spawn",
    desc: "Kembali cepat ke perkemahan utama Wakanda SMP.",
    result: "Lantern Camp",
    grid: ["IRON", "IRON", "IRON", "IRON", "FIRE", "IRON", "IRON", "IRON", "IRON"],
  },
  {
    id: "vault",
    label: "Vault",
    command: "/pv 1  —  /pv 5",
    copy: "/pv 1",
    desc: "Buka peti penyimpanan pribadi anti-raid dari mana saja.",
    result: "Vault Key",
    grid: ["BLUE", "IRON", "BLUE", "IRON", "CHEST", "IRON", "BLUE", "IRON", "BLUE"],
  },
  {
    id: "shop",
    label: "Shop",
    command: "/shop  |  /ah  |  /bal",
    copy: "/shop",
    desc: "Jual beli item dengan ekonomi server atau buka pelelangan pemain.",
    result: "Emerald Coin",
    grid: ["", "GOLD", "", "GOLD", "EMR", "GOLD", "", "GOLD", ""],
  },
  {
    id: "kit",
    label: "Kit",
    command: "/kit starter  |  /kits",
    copy: "/kit starter",
    desc: "Klaim perlengkapan awal atau paket harian sesuai peringkatmu.",
    result: "Bundle Kit",
    grid: ["", "STRING", "", "WOOD", "CHEST", "WOOD", "", "WOOD", ""],
  },
  {
    id: "claim",
    label: "Claim",
    command: "/claim  |  /trust <nama>",
    copy: "/claim",
    desc: "Lindungi area bangunanmu dari griefing dan atur izin teman.",
    result: "Golden Shovel",
    grid: ["", "GOLD", "", "", "STICK", "", "", "STICK", ""],
  },
  {
    id: "back",
    label: "Back",
    command: "/back",
    copy: "/back",
    desc: "Kembali ke lokasi teleport atau titik kematian terakhirmu.",
    result: "Recall Clock",
    grid: ["", "GOLD", "", "GOLD", "RED", "GOLD", "", "GOLD", ""],
  },
];

const TOKEN_COLORS = {
  OAK: "#b88754",
  WOOD: "#9c6f44",
  BED: "#d64545",
  RED: "#e63946",
  PEARL: "#2ec4b6",
  EYE: "#52e5a7",
  IRON: "#c7d1db",
  FIRE: "#ff922b",
  BLUE: "#38bdf8",
  CHEST: "#b0732a",
  GOLD: "#ffd43b",
  EMR: "#22c55e",
  STRING: "#e5e7eb",
  STICK: "#8d5b32",
};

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
    const core = document.createElement("div");
    core.className = "flame-core";
    const ring = document.createElement("div");
    ring.className = "flame-ring";
    overlay.appendChild(ring);
    overlay.appendChild(core);
    document.body.appendChild(overlay);
  }

  // Trigger camera dive first, then ignite crimson flame expansion
  setTimeout(() => {
    overlay.classList.add("active");
  }, 340);

  setTimeout(() => {
    window.location.href = url;
  }, 1120);
}

// ============================================================
// 2. Vault Unique Transition — Dive into Blue Glowing Chest + Arcane Portal Iris
// ============================================================
export function playVaultPortalTransition(url = "vault.html") {
  if (activeTransition) return;
  activeTransition = true;
  camState.lockedId = "vaults";
  playClick(640);

  // Dive camera straight down into the glowing blue Player Vault interior
  startCameraDive([1.58, 0.88, 0.08], [1.58, 0.44, -0.78]);

  let overlay = document.getElementById("vault-portal-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "vault-portal-overlay";
    overlay.className = "vault-portal-overlay";
    for (let i = 0; i < 3; i++) {
      const r = document.createElement("div");
      r.className = `portal-ring portal-ring-${i + 1}`;
      overlay.appendChild(r);
    }
    const core = document.createElement("div");
    core.className = "portal-core";
    overlay.appendChild(core);
    document.body.appendChild(overlay);
  }

  setTimeout(() => {
    overlay.classList.add("active");
  }, 420);

  setTimeout(() => {
    window.location.href = url;
  }, 1220);
}

// ============================================================
// 3. In-Game Commands — Dive to Crafting Table Top + Interactive 3x3 Crafting UI Modal
// ============================================================
export function closeCraftingCommandsModal() {
  const modal = document.getElementById("crafting-modal");
  if (!modal) return;
  modal.classList.remove("open");
  document.body.classList.remove("modal-open");
  clearCameraDive();
  playClick(340);
}

function renderRecipeIntoModal(recipe, els) {
  els.cells.forEach((cell, idx) => {
    const token = recipe.grid[idx] || "";
    cell.textContent = "";
    cell.classList.toggle("filled", Boolean(token));
    if (token) {
      const chip = document.createElement("span");
      chip.className = "craft-token";
      chip.style.background = TOKEN_COLORS[token] || "#94a3b8";
      chip.textContent = token.slice(0, 3);
      cell.appendChild(chip);
      cell.title = token;
    } else {
      cell.title = "";
    }
  });
  els.resultTitle.textContent = recipe.result;
  els.cmdText.textContent = recipe.command;
  els.cmdDesc.textContent = recipe.desc;
  els.copyBtn.dataset.copy = recipe.copy;
  els.pills.forEach((p) => {
    p.classList.toggle("active", p.dataset.recipeId === recipe.id);
  });
}

function ensureCraftingModal() {
  let modal = document.getElementById("crafting-modal");
  if (modal && modal.__craftEls) return { modal, els: modal.__craftEls };

  modal = document.createElement("div");
  modal.id = "crafting-modal";
  modal.className = "crafting-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Crafting Table Commands");

  const gui = document.createElement("div");
  gui.className = "craft-gui";

  // Header
  const header = document.createElement("div");
  header.className = "craft-header";
  const title = document.createElement("h3");
  title.className = "craft-title";
  title.textContent = "Crafting Table — In-Game Commands";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "craft-close";
  closeBtn.setAttribute("aria-label", "Tutup");
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", closeCraftingCommandsModal);
  header.append(title, closeBtn);
  gui.appendChild(header);

  // Recipe Selector Pills
  const pillBar = document.createElement("div");
  pillBar.className = "craft-pills";
  const pills = [];

  // Crafting area: 3x3 Grid -> Arrow -> Output
  const bench = document.createElement("div");
  bench.className = "craft-bench";

  const grid = document.createElement("div");
  grid.className = "craft-grid";
  const cells = [];
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("div");
    cell.className = "craft-slot";
    grid.appendChild(cell);
    cells.push(cell);
  }

  const arrow = document.createElement("div");
  arrow.className = "craft-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "➜";

  const outWrap = document.createElement("div");
  outWrap.className = "craft-output-wrap";
  const outSlot = document.createElement("div");
  outSlot.className = "craft-slot craft-slot-output";
  const resultTitle = document.createElement("div");
  resultTitle.className = "craft-result-name";
  outSlot.appendChild(resultTitle);
  outWrap.appendChild(outSlot);

  bench.append(grid, arrow, outWrap);

  // Command output bar
  const cmdBox = document.createElement("div");
  cmdBox.className = "craft-cmd-box";
  const cmdMeta = document.createElement("div");
  cmdMeta.className = "craft-cmd-meta";
  const cmdText = document.createElement("code");
  cmdText.className = "craft-cmd-text";
  const cmdDesc = document.createElement("p");
  cmdDesc.className = "craft-cmd-desc";
  cmdMeta.append(cmdText, cmdDesc);

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "mc-btn mc-btn-green craft-copy-btn";
  copyBtn.textContent = "Salin";
  copyBtn.addEventListener("click", () => {
    const val = copyBtn.dataset.copy || "";
    if (!val) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(
        () => showToast(`Disalin: ${val}`),
        () => showToast(`Salin manual: ${val}`),
      );
    } else {
      showToast(`Salin manual: ${val}`);
    }
    playClick(620);
  });
  cmdBox.append(cmdMeta, copyBtn);

  const els = { cells, resultTitle, cmdText, cmdDesc, copyBtn, pills };

  COMMAND_RECIPES.forEach((rec) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "craft-pill";
    btn.dataset.recipeId = rec.id;
    btn.textContent = rec.label;
    btn.addEventListener("click", () => {
      playClick(520);
      renderRecipeIntoModal(rec, els);
    });
    pillBar.appendChild(btn);
    pills.push(btn);
  });

  gui.append(pillBar, bench, cmdBox);
  modal.appendChild(gui);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeCraftingCommandsModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeCraftingCommandsModal();
    }
  });
  document.body.appendChild(modal);
  modal.__craftEls = els;
  renderRecipeIntoModal(COMMAND_RECIPES[0], els);
  return { modal, els };
}

export function openCraftingCommandsModal() {
  camState.lockedId = "commands";
  playClick(520);
  // Zoom smoothly to look down onto the top face of the Crafting Table at (-3, 0, -3)
  startCameraDive([-3.0, 2.15, -2.35], [-3.0, 0.92, -3.0]);
  const { modal } = ensureCraftingModal();
  setTimeout(() => {
    modal.classList.add("open");
    document.body.classList.add("modal-open");
  }, 360);
}
