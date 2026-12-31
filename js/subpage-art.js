// Pixel-art sprites for sub-pages (no external assets, integer-pixel rendering)

function hash(x, y, seed = 7) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function makeCanvas(w, h, scale = 1) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.dataset.scale = String(scale);
  return c;
}

function present(canvas, scale) {
  canvas.style.width = `${canvas.width * scale}px`;
  canvas.style.height = `${canvas.height * scale}px`;
  canvas.style.imageRendering = "pixelated";
  return canvas;
}

// Isometric 36x40 voxel block rendered row-by-row for crisp 1px texture detail
function drawIsoBlock(ctx, { top, side, sideDark, accent, seed = 3, ore = false, latch = false }) {
  const cx = 18;
  for (let y = 4; y <= 20; y++) {
    const span = y <= 12 ? (y - 4) * 2 : (20 - y) * 2;
    for (let dx = -span; dx <= span; dx++) {
      const r = hash(dx + 32, y, seed);
      let col = top[Math.floor(r * top.length)];
      if (dx === -span || dx === span || y === 4 || y === 20) col = top[0];
      ctx.fillStyle = col;
      ctx.fillRect(cx + dx, y, 1, 1);
    }
  }
  for (let x = 2; x <= 34; x++) {
    const isLeft = x < cx;
    const yTop = isLeft ? 12 + Math.floor((x - 2) / 2) : 20 - Math.floor((x - 18) / 2);
    for (let dy = 0; dy < 16; dy++) {
      const y = yTop + dy;
      const pal = isLeft ? side : sideDark;
      let col = pal[Math.floor(hash(x, y, seed + 11) * pal.length)];
      // Ore gems or grass overhang or border shading
      if (ore && hash(x >> 1, y >> 1, seed + 29) > 0.86 && x % 2 === 1 && y % 2 === 1) {
        col = accent;
      }
      if (dy === 0 && isLeft) col = pal[0];
      if (accent && !ore && !latch && dy < 4) {
        col = pal[Math.floor(hash(x, y, seed + 5) * pal.length)];
      }
      if (latch && x >= 15 && x <= 21 && y >= yTop + 3 && y <= yTop + 6) {
        col = x === 15 || x === 21 ? "#6b5418" : (y === yTop + 3 ? "#fde047" : "#eab308");
      }
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

const BLOCKS = {
  grass: { top: ["#5eb53a", "#4ea32e", "#6cc845", "#449228"], side: ["#8a5b38", "#7a4e2e", "#966640", "#6d4528"], sideDark: ["#5e3d25", "#6b462c", "#553721", "#7a4e2e"], accent: true, seed: 4 },
  ore: { top: ["#8b929b", "#7b828c", "#9ca3ad", "#6f7680"], side: ["#767d87", "#686f79", "#868d96", "#5d646e"], sideDark: ["#5b616a", "#50565f", "#686f79", "#484d56"], ore: true, accent: "#4ee6e6", seed: 12 },
  table: { top: ["#b07b46", "#9c6a3b", "#c08b53", "#8c5c33"], side: ["#8f5f35", "#7c502b", "#a06c3d"], sideDark: ["#6e4725", "#5f3b1e", "#7e522d"], accent: true, seed: 21 },
  chest: { top: ["#c48b3c", "#b27a32", "#d69b47", "#9e6b2b"], side: ["#a8702e", "#956226", "#b97d36"], sideDark: ["#8c5922", "#7a4d1c", "#9e6a2c"], latch: true, seed: 30 },
  bedrock: { top: ["#4b4f58", "#3d4149", "#5d626c", "#2f333a"], side: ["#3a3e46", "#2e3239", "#484d56"], sideDark: ["#2c3037", "#23262c", "#383c44"], seed: 42 },
};

export function renderBlock(canvas, kind = "grass") {
  const scale = Number(canvas.dataset.scale || 3);
  const off = makeCanvas(36, 40);
  drawIsoBlock(off.getContext("2d"), BLOCKS[kind] || BLOCKS.grass);
  canvas.width = 36;
  canvas.height = 40;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 36, 40);
  ctx.drawImage(off, 0, 0);
  return present(canvas, scale);
}

function drawItem(ctx, name) {
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

  if (name === "vip-crown" || name === "mvp-crown") {
    const isMvp = name === "mvp-crown";
    const main = isMvp ? "#38bdf8" : "#fbbf24";
    const hi = isMvp ? "#bae6fd" : "#fef08a";
    const lo = isMvp ? "#0369a1" : "#b45309";
    const gem = isMvp ? "#c084fc" : "#ef4444";
    rect(5, 10, 22, 13, "#1b1305");
    rect(5, 8, 4, 6, main); rect(14, 5, 4, 9, main); rect(23, 8, 4, 6, main);
    rect(6, 12, 20, 10, main);
    rect(6, 12, 20, 2, hi);
    rect(6, 20, 20, 2, lo);
    rect(14, 14, 4, 4, gem); rect(8, 15, 2, 2, lo); rect(22, 15, 2, 2, lo);
    rect(5, 5, 4, 4, hi); rect(14, 2, 4, 4, hi); rect(23, 5, 4, 4, hi);
    rect(5, 23, 22, 3, lo);
    if (isMvp) { rect(14, 13, 4, 2, "#ffffff"); }
  } else if (name === "key-christmas" || name === "key-autumn") {
    const xmas = name === "key-christmas";
    const main = xmas ? "#f87171" : "#f59e0b";
    const hi = xmas ? "#fecaca" : "#fde68a";
    const lo = xmas ? "#991b1b" : "#92400e";
    const trim = xmas ? "#4ade80" : "#a16207";
    rect(5, 6, 12, 12, "#1c0f0f");
    rect(7, 8, 8, 8, main); rect(9, 10, 4, 4, "#101622");
    rect(8, 8, 6, 2, hi); rect(8, 8, 2, 8, hi);
    rect(13, 15, 14, 5, "#1c0f0f");
    rect(14, 16, 12, 3, main);
    rect(14, 16, 12, 1, hi);
    rect(20, 19, 3, 4, main); rect(24, 19, 3, 3, main);
    rect(21, 19, 1, 3, lo); rect(25, 19, 1, 3, lo);
    rect(10, 18, 4, 4, trim);
  } else if (name === "ember") {
    rect(12, 4, 8, 6, "#ef4444"); rect(9, 8, 14, 10, "#ef4444");
    rect(7, 12, 18, 11, "#f97316"); rect(10, 6, 5, 10, "#f97316");
    rect(11, 11, 10, 12, "#fbbf24"); rect(14, 9, 5, 10, "#fbbf24");
    rect(13, 15, 6, 8, "#fef08a");
    rect(4, 5, 3, 3, "#fbbf24"); rect(25, 7, 3, 3, "#fb923c");
    rect(4, 25, 3, 3, "#ef4444"); rect(26, 25, 2, 2, "#fde047");
  } else if (name === "snowglobe") {
    rect(8, 5, 16, 16, "#1e293b");
    rect(6, 8, 20, 10, "#38bdf8"); rect(10, 4, 12, 18, "#38bdf8");
    rect(7, 9, 18, 8, "#7dd3fc"); rect(11, 5, 10, 16, "#7dd3fc");
    rect(9, 8, 4, 3, "#ffffff");
    rect(14, 11, 4, 5, "#f8fafc"); rect(13, 14, 6, 3, "#e2e8f0");
    rect(18, 10, 2, 2, "#ffffff"); rect(11, 15, 2, 2, "#ffffff");
    rect(8, 22, 16, 5, "#78350f"); rect(8, 22, 16, 2, "#b45309");
    rect(7, 27, 18, 2, "#451a03");
  } else if (name === "shield") {
    rect(6, 4, 20, 14, "#5b341f"); rect(8, 18, 16, 5, "#5b341f"); rect(11, 23, 10, 4, "#5b341f"); rect(14, 27, 4, 2, "#5b341f");
    rect(8, 6, 16, 12, "#92400e"); rect(10, 18, 12, 4, "#92400e"); rect(13, 22, 6, 4, "#92400e");
    rect(10, 6, 3, 18, "#38bdf8"); rect(19, 6, 3, 18, "#38bdf8");
    rect(14, 8, 4, 10, "#e0f2fe");
    rect(7, 5, 18, 2, "#d97706");
  } else if (name === "sword") {
    rect(18, 3, 8, 8, "#a7f3d0"); rect(12, 9, 8, 8, "#6ee7b7"); rect(6, 15, 8, 8, "#34d399");
    rect(20, 5, 5, 5, "#ecfdf5"); rect(14, 11, 5, 5, "#d1fae5");
    rect(5, 18, 8, 4, "#4338ca"); rect(9, 15, 8, 4, "#4338ca"); rect(4, 21, 7, 7, "#312e81");
    rect(6, 23, 3, 3, "#818cf8");
  } else if (name === "bell") {
    rect(13, 4, 6, 4, "#b45309"); rect(9, 8, 14, 12, "#f59e0b");
    rect(7, 16, 18, 5, "#f59e0b"); rect(11, 21, 10, 2, "#92400e");
    rect(13, 23, 6, 4, "#fbbf24"); rect(11, 8, 3, 10, "#fde68a");
  } else if (name === "map") {
    rect(5, 6, 22, 20, "#78350f"); rect(7, 8, 18, 16, "#d6d3d1");
    rect(9, 10, 6, 5, "#4ade80"); rect(17, 13, 6, 7, "#38bdf8");
    rect(10, 17, 6, 5, "#a3e635"); rect(19, 10, 4, 3, "#4ade80");
    rect(14, 12, 2, 2, "#ef4444"); rect(18, 17, 2, 2, "#ef4444");
  }
}

const MEDALS = {
  wood: { main: "#c08a4e", hi: "#e7c08f", lo: "#8a5a2c", star: "#fff3d6", ribbon: "#b91c1c", ribbonLo: "#7f1d1d" },
  stone: { main: "#a8afb8", hi: "#e4e8ee", lo: "#6b7280", star: "#ffffff", ribbon: "#b91c1c", ribbonLo: "#7f1d1d" },
  iron: { main: "#e5e7eb", hi: "#ffffff", lo: "#9ca3af", star: "#6b7280", ribbon: "#1d4ed8", ribbonLo: "#1e3a8a" },
  gold: { main: "#fbbf24", hi: "#fef08a", lo: "#b45309", star: "#7c2d12", ribbon: "#15803d", ribbonLo: "#14532d" },
  diamond: { main: "#38bdf8", hi: "#e0f2fe", lo: "#0284c7", star: "#0c4a6e", ribbon: "#7c3aed", ribbonLo: "#4c1d95" },
  netherite: { main: "#6b5b73", hi: "#a796b0", lo: "#3f3447", star: "#fbbf24", ribbon: "#f59e0b", ribbonLo: "#92400e" },
};

function disc(ctx, cx, cy, rad, color) {
  ctx.fillStyle = color;
  for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) {
    const dy = y + 0.5 - cy;
    const half = Math.sqrt(Math.max(0, rad * rad - dy * dy));
    const x0 = Math.round(cx - half);
    const x1 = Math.round(cx + half);
    if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1);
  }
}

function drawMedal(ctx, { main, hi, lo, star, ribbon, ribbonLo }) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  // Ribbon
  r(10, 2, 5, 11, ribbon); r(17, 2, 5, 11, ribbon);
  r(10, 2, 2, 11, ribbonLo); r(20, 2, 2, 11, ribbonLo);
  r(10, 11, 5, 2, ribbonLo); r(17, 11, 5, 2, ribbonLo);
  // Medallion
  disc(ctx, 16, 20, 10.4, "#17171c");
  disc(ctx, 16, 20, 9.2, lo);
  disc(ctx, 16, 20, 8, main);
  disc(ctx, 13.5, 17, 2.6, hi);
  // Star emblem
  r(15, 14, 2, 12, star); r(10, 19, 12, 2, star);
  r(13, 17, 6, 6, star);
  r(15, 19, 2, 2, lo);
}

function drawEmerald(ctx) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  r(11, 3, 10, 26, "#064e3b"); r(7, 7, 18, 18, "#064e3b"); r(9, 5, 14, 22, "#064e3b");
  r(11, 4, 10, 24, "#059669"); r(8, 8, 16, 16, "#059669"); r(10, 6, 12, 20, "#059669");
  r(11, 7, 10, 18, "#10b981"); r(9, 9, 14, 14, "#10b981");
  r(11, 8, 4, 7, "#6ee7b7"); r(12, 7, 3, 3, "#d1fae5");
  r(18, 13, 3, 9, "#047857"); r(12, 21, 8, 3, "#047857");
}

export function renderSprite(canvas, name) {
  const scale = Number(canvas.dataset.scale || 3);
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 32, 32);
  if (name.startsWith("medal-")) drawMedal(ctx, MEDALS[name.slice(6)] || MEDALS.wood);
  else if (name === "emerald") drawEmerald(ctx);
  else drawItem(ctx, name);
  return present(canvas, scale);
}

// Discord Clyde-inspired pixel mascot drawn at 40x40 for hero stage
function drawDiscordMascot(ctx) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const body = "#a78bfa", hi = "#ddd6fe", lo = "#7c3aed", deep = "#4c1d95", eye = "#1e1b4b";
  // Antennas
  r(7, 7, 4, 5, body); r(29, 7, 4, 5, body);
  r(6, 6, 4, 3, hi); r(30, 6, 4, 3, hi);
  // Head dome & body silhouette
  r(11, 9, 18, 3, hi);
  r(8, 11, 24, 18, body);
  r(6, 14, 28, 13, body);
  r(4, 17, 5, 9, body); r(31, 17, 5, 9, body);
  r(4, 24, 7, 6, lo); r(29, 24, 7, 6, lo);
  r(6, 29, 28, 3, lo); r(10, 32, 20, 2, deep);
  // Highlight & cheeks
  r(8, 12, 4, 12, hi);
  // Eyes
  r(12, 16, 5, 7, eye); r(23, 16, 5, 7, eye);
  r(13, 17, 2, 2, "#ffffff"); r(24, 17, 2, 2, "#ffffff");
  // Smile
  r(17, 23, 6, 2, deep); r(15, 22, 2, 2, deep); r(23, 22, 2, 2, deep);
}

// Chest with gold & emerald overflowing (40x40 grid)
function drawMarketChest(ctx) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  // Lid open (tilted top)
  r(5, 7, 30, 8, "#78350f"); r(7, 9, 26, 5, "#b45309"); r(5, 13, 30, 3, "#fbbf24");
  // Gold pile
  r(9, 13, 22, 5, "#fbbf24"); r(12, 11, 6, 3, "#fde047"); r(21, 10, 5, 4, "#fbbf24");
  r(13, 12, 4, 2, "#fef9c3"); r(22, 11, 3, 2, "#fef9c3");
  // Emerald
  r(26, 12, 5, 7, "#10b981"); r(27, 13, 2, 3, "#a7f3d0");
  // Chest body
  r(5, 18, 30, 15, "#92400e"); r(7, 20, 26, 11, "#b45309");
  r(7, 20, 26, 2, "#d97706");
  r(5, 18, 30, 3, "#fbbf24"); r(5, 30, 30, 3, "#d97706");
  r(5, 18, 3, 15, "#fbbf24"); r(32, 18, 3, 15, "#d97706");
  // Lock
  r(17, 18, 6, 8, "#fde047"); r(19, 21, 2, 3, "#78350f");
  // Floating sparkles
  r(4, 3, 2, 2, "#fbcfe8"); r(33, 4, 2, 2, "#fbbf24"); r(20, 2, 2, 2, "#ffffff");
  r(1, 14, 2, 2, "#f472b6"); r(37, 16, 2, 2, "#fbcfe8");
}

export function mountHeroStage(canvas, kind) {
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const off = document.createElement("canvas");
  off.width = 40;
  off.height = 40;
  const octx = off.getContext("2d");

  if (kind === "compass") {
    // Static compass casing
    const r = (x, y, w, h, c) => { octx.fillStyle = c; octx.fillRect(x, y, w, h); };
    r(12, 3, 16, 2, "#9ca3af"); r(16, 1, 8, 2, "#d1d5db"); r(18, 4, 4, 3, "#4b5563");
    r(9, 5, 22, 30, "#1f2937"); r(5, 9, 30, 22, "#1f2937"); r(7, 7, 26, 26, "#6b7280");
    r(9, 5, 22, 30, "#9ca3af"); r(5, 9, 30, 22, "#9ca3af");
    r(9, 7, 22, 26, "#e5e7eb"); r(7, 9, 26, 22, "#e5e7eb");
    octx.fillStyle = "#cbd5e1"; octx.fillRect(10, 25, 20, 6); octx.fillRect(7, 24, 26, 4);
    // Tick marks & N
    const t = (x, y, w, h, c) => { octx.fillStyle = c; octx.fillRect(x, y, w, h); };
    t(19, 9, 2, 3, "#475569"); t(19, 28, 2, 3, "#475569"); t(10, 19, 3, 2, "#475569"); t(27, 19, 3, 2, "#475569");
    t(16, 12, 2, 4, "#dc2626"); t(20, 12, 2, 4, "#dc2626"); t(18, 13, 2, 2, "#dc2626");
    canvas.width = 40;
    canvas.height = 40;
    const ctx = canvas.getContext("2d");
    present(canvas, 5);
    const draw = (angle) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 40, 40);
      ctx.drawImage(off, 0, 0);
      ctx.save();
      ctx.translate(20, 20);
      ctx.rotate(angle);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(-2, -9, 4, 10);
      ctx.fillStyle = "#fca5a5"; ctx.fillRect(-1, -10, 2, 2);
      ctx.fillStyle = "#334155"; ctx.fillRect(-2, 0, 4, 8);
      ctx.restore();
      ctx.fillStyle = "#111827"; ctx.fillRect(19, 19, 2, 2);
    };
    draw(-0.45);
    if (!reduced) {
      let angle = -0.45;
      const tick = () => {
        angle += 0.035;
        draw(angle);
      };
      setInterval(() => { if (!document.hidden) tick(); }, 140);
    }
    return;
  }

  if (kind === "discord") drawDiscordMascot(octx);
  else drawMarketChest(octx);

  canvas.width = 40;
  canvas.height = 40;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 40, 40);
  ctx.drawImage(off, 0, 0);
  present(canvas, 5);
}
