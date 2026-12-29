import THREE from "./three.js";
import { canvas, camera } from "./core.js";
import { worldGroup } from "./world.js";
import { playClick, showToast } from "./audio.js";

// 9 commands mapped directly onto the flat 3x3 top face of the Crafting Table at (-3, 0, -3)
const TABLE_COMMANDS = [
  { cmd: "/spawn", label: "SPAWN", color: "#fbbf24" },
  { cmd: "/home", label: "HOME", color: "#34d399" },
  { cmd: "/sethome", label: "SETHOME", color: "#4ee6c8" },
  { cmd: "/tpa", label: "TPA", color: "#38bdf8" },
  { cmd: "/tpaccept", label: "ACCEPT", color: "#60a5fa" },
  { cmd: "/back", label: "BACK", color: "#f87171" },
  { cmd: "/shop", label: "SHOP", color: "#a3e635" },
  { cmd: "/claim", label: "CLAIM", color: "#fb923c" },
  { cmd: "/kit", label: "KIT", color: "#e879f9" },
];

const texCanvas = document.createElement("canvas");
texCanvas.width = 512;
texCanvas.height = 512;
const ctx = texCanvas.getContext("2d");

const tableTex = new THREE.CanvasTexture(texCanvas);
tableTex.anisotropy = 4;

const tableMat = new THREE.MeshBasicMaterial({
  map: tableTex,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  side: THREE.DoubleSide,
});

// Top face of setBlock(-3, 0, -3, "crafting_table") sits at y = 1.0
export const craftingSurfaceMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.94, 0.94),
  tableMat,
);
craftingSurfaceMesh.rotation.x = -Math.PI / 2;
craftingSurfaceMesh.position.set(-3.0, 1.008, -3.0);
craftingSurfaceMesh.visible = false;
worldGroup.add(craftingSurfaceMesh);

const state = {
  active: false, // true when zoomed top-down onto the table
  hoveredIdx: -1,
  lastCopiedIdx: -1,
  copiedUntil: 0,
  opacity: 0,
};

function drawCraftingGrid() {
  const S = 512;
  ctx.clearRect(0, 0, S, S);

  // Subtle dark oak frame resting flat on the crafting table surface
  ctx.fillStyle = "rgba(22, 14, 9, 0.88)";
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = "#e9c46a";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, S - 8, S - 8);

  const pad = 22;
  const gap = 12;
  const cell = (S - pad * 2 - gap * 2) / 3;
  const now = performance.now();

  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3);
    const col = i % 3;
    const x = pad + col * (cell + gap);
    const y = pad + row * (cell + gap);
    const item = TABLE_COMMANDS[i];
    const isHover = i === state.hoveredIdx;
    const isCopied = i === state.lastCopiedIdx && now < state.copiedUntil;

    // Cell fill
    ctx.fillStyle = isCopied
      ? "rgba(22, 101, 52, 0.92)"
      : isHover
      ? "rgba(68, 46, 22, 0.96)"
      : "rgba(38, 26, 17, 0.92)";
    ctx.fillRect(x, y, cell, cell);

    // Inner bevel / border
    ctx.strokeStyle = isCopied
      ? "#4ade80"
      : isHover
      ? "#fde68a"
      : "rgba(233, 196, 106, 0.42)";
    ctx.lineWidth = isHover || isCopied ? 5 : 3;
    ctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);

    // Accent strip at top of slot
    ctx.fillStyle = isCopied ? "#4ade80" : item.color;
    ctx.fillRect(x + 8, y + 8, cell - 16, 7);

    // Command text painted flat on the table
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isCopied ? "#bbf7d0" : "#fff7ed";
    ctx.font = "bold 24px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(isCopied ? "SALIN!" : item.cmd, x + cell / 2, y + cell * 0.48);

    ctx.fillStyle = isCopied ? "#86efac" : item.color;
    ctx.font = "bold 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(item.label, x + cell / 2, y + cell * 0.74);
  }

  tableTex.needsUpdate = true;
}

drawCraftingGrid();

export function setCraftingTableInteractive(enabled) {
  state.active = Boolean(enabled);
  if (!state.active) {
    state.hoveredIdx = -1;
    canvas.style.cursor = "";
    drawCraftingGrid();
  }
}

export function isCraftingTableInteractive() {
  return state.active;
}

export function updateCraftingTableOverlay(dt, activeCamId) {
  const targetOpacity = state.active ? 1.0 : activeCamId === "commands" ? 0.86 : 0.0;
  state.opacity += (targetOpacity - state.opacity) * (1 - Math.exp(-8.0 * dt));
  tableMat.opacity = state.opacity;
  craftingSurfaceMesh.visible = state.opacity > 0.02;

  // Clear temporary "SALIN!" flash after timeout
  if (state.lastCopiedIdx !== -1 && performance.now() >= state.copiedUntil) {
    state.lastCopiedIdx = -1;
    drawCraftingGrid();
  }
}

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function hitTestCraftingTable(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return -1;
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObject(craftingSurfaceMesh, false);
  if (!hits.length || !hits[0].uv) return -1;
  const uv = hits[0].uv;
  // Convert UV to 3x3 grid index (flip Y so row 0 is top edge)
  const col = Math.min(2, Math.max(0, Math.floor(uv.x * 3)));
  const row = Math.min(2, Math.max(0, Math.floor((1 - uv.y) * 3)));
  return row * 3 + col;
}

canvas.addEventListener("pointermove", (e) => {
  if (!craftingSurfaceMesh.visible || tableMat.opacity < 0.25) return;
  const idx = hitTestCraftingTable(e.clientX, e.clientY);
  if (idx !== state.hoveredIdx) {
    state.hoveredIdx = idx;
    canvas.style.cursor = idx >= 0 ? "pointer" : "";
    drawCraftingGrid();
  }
});

canvas.addEventListener("click", (e) => {
  if (!craftingSurfaceMesh.visible || tableMat.opacity < 0.35) return;
  const idx = hitTestCraftingTable(e.clientX, e.clientY);
  if (idx < 0) return;
  const item = TABLE_COMMANDS[idx];
  if (!item) return;

  playClick(620);
  state.lastCopiedIdx = idx;
  state.copiedUntil = performance.now() + 950;
  drawCraftingGrid();

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(item.cmd).then(
      () => showToast(`Command disalin: ${item.cmd}`),
      () => showToast(`Salin manual: ${item.cmd}`),
    );
  } else {
    showToast(`Salin manual: ${item.cmd}`);
  }
});
