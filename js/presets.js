import { createSkinCanvas, paintBox, addFace, addNoise } from "./skins.js";

export const PRESET_SKINS = [
  {
    id: "frost",
    name: "Frost Explorer",
    defaultModel: "classic",
    canvas: createSkinCanvas((ctx) => {
      addFace(ctx, 0, 0, "#f2b895", "#1d3557", "#2b2d38");
      ctx.fillStyle = "#2b2d38";
      ctx.fillRect(32 + 8, 0, 8, 8);
      ctx.fillRect(32 + 8, 8, 8, 2);
      ctx.fillRect(32 + 9, 10, 2, 1);
      ctx.fillRect(32 + 13, 10, 1, 1);
      ctx.fillRect(32 + 24, 8, 8, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(32 + 8, 9, 8, 1);
      ctx.fillRect(32, 9, 8, 1);
      ctx.fillRect(32 + 16, 9, 8, 1);
      ctx.fillRect(32 + 24, 9, 8, 1);

      paintBox(ctx, 16, 16, 8, 12, 4, "#247ba0");
      ctx.fillStyle = "#e8e8e4";
      ctx.fillRect(23, 20, 2, 10);
      ctx.fillStyle = "#1a5a75";
      ctx.fillRect(20, 30, 8, 2);
      ctx.fillRect(32, 30, 8, 2);
      ctx.fillStyle = "#d9534f";
      ctx.fillRect(20, 36, 8, 2);
      ctx.fillRect(28, 36, 4, 2);
      ctx.fillRect(16, 36, 4, 2);
      ctx.fillRect(32, 36, 8, 2);
      ctx.fillRect(22, 38, 2, 4);
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(22, 41, 2, 1);
      ctx.fillStyle = "#d1d5db";
      ctx.fillRect(23, 42, 1, 1);
      addNoise(ctx, 16, 16, 24, 16, 0.08, 40);

      paintBox(ctx, 40, 16, 4, 12, 4, "#f2b895");
      paintBox(ctx, 40, 16, 4, 9, 4, "#247ba0");
      ctx.fillStyle = "#1a5a75";
      ctx.fillRect(40, 27, 16, 2);
      ctx.fillStyle = "#2d8bb3";
      ctx.fillRect(40, 43, 16, 2);

      paintBox(ctx, 32, 48, 4, 12, 4, "#f2b895");
      paintBox(ctx, 32, 48, 4, 9, 4, "#247ba0");
      ctx.fillStyle = "#1a5a75";
      ctx.fillRect(32, 59, 16, 2);
      ctx.fillStyle = "#2d8bb3";
      ctx.fillRect(48, 59, 16, 2);

      paintBox(ctx, 0, 16, 4, 12, 4, "#364156");
      ctx.fillStyle = "#5c4033";
      ctx.fillRect(0, 29, 16, 3);
      paintBox(ctx, 16, 48, 4, 12, 4, "#364156");
      ctx.fillStyle = "#5c4033";
      ctx.fillRect(16, 61, 16, 3);
      ctx.fillStyle = "#4f5d75";
      ctx.fillRect(0, 44, 16, 1);
      ctx.fillRect(0, 60, 16, 1);
    }),
  },
  {
    id: "builder",
    name: "Meadow Builder",
    defaultModel: "classic",
    canvas: createSkinCanvas((ctx) => {
      addFace(ctx, 0, 0, "#f3b692", "#264653", "#3b3733");
      ctx.fillStyle = "#3b3733";
      ctx.fillRect(32 + 8, 0, 8, 8);
      ctx.fillRect(32 + 8, 8, 8, 2);
      ctx.fillRect(32 + 24, 8, 8, 4);
      paintBox(ctx, 16, 16, 8, 12, 4, "#6aa336");
      ctx.fillStyle = "#3b6cc4";
      ctx.fillRect(20, 24, 8, 8);
      ctx.fillRect(20, 20, 2, 4);
      ctx.fillRect(26, 20, 2, 4);
      ctx.fillRect(32, 24, 8, 8);
      paintBox(ctx, 40, 16, 4, 12, 4, "#f3b692");
      paintBox(ctx, 40, 16, 4, 4, 4, "#6aa336");
      paintBox(ctx, 32, 48, 4, 12, 4, "#8d949e");
      paintBox(ctx, 32, 48, 4, 4, 4, "#6aa336");
      ctx.fillStyle = "#5c626b";
      ctx.fillRect(32, 56, 16, 1);
      ctx.fillRect(32, 59, 16, 1);
      paintBox(ctx, 0, 16, 4, 12, 4, "#3b6cc4");
      ctx.fillStyle = "#f3b692";
      ctx.fillRect(0, 29, 16, 1);
      ctx.fillStyle = "#e5e7eb";
      ctx.fillRect(0, 30, 16, 2);
      ctx.fillStyle = "#404550";
      ctx.fillRect(0, 31, 16, 1);
      paintBox(ctx, 16, 48, 4, 12, 4, "#3b6cc4");
      ctx.fillStyle = "#f3b692";
      ctx.fillRect(16, 61, 16, 1);
      ctx.fillStyle = "#e5e7eb";
      ctx.fillRect(16, 62, 16, 2);
      ctx.fillStyle = "#404550";
      ctx.fillRect(16, 63, 16, 1);
    }),
  },
  {
    id: "sakura",
    name: "Sakura Nomad",
    defaultModel: "slim",
    canvas: createSkinCanvas((ctx) => {
      addFace(ctx, 0, 0, "#fae1cf", "#a63464", "#3b2434");
      ctx.fillStyle = "#3b2434";
      ctx.fillRect(32 + 8, 0, 8, 8);
      ctx.fillRect(32 + 8, 8, 8, 2);
      ctx.fillRect(32 + 24, 8, 8, 7);
      ctx.fillStyle = "#ff9ec9";
      ctx.fillRect(32 + 13, 9, 2, 2);
      ctx.fillStyle = "#fff5f8";
      ctx.fillRect(32 + 14, 10, 1, 1);
      paintBox(ctx, 16, 16, 8, 12, 4, "#f8e9ef");
      ctx.fillStyle = "#e57ea8";
      ctx.fillRect(20, 20, 2, 12);
      ctx.fillRect(26, 20, 2, 12);
      ctx.fillRect(32, 20, 8, 12);
      paintBox(ctx, 16, 39, 8, 3, 4, "#7d3a58");
      paintBox(ctx, 40, 16, 4, 12, 4, "#fae1cf");
      paintBox(ctx, 40, 16, 4, 8, 4, "#f0a6c4");
      paintBox(ctx, 32, 48, 4, 12, 4, "#fae1cf");
      paintBox(ctx, 32, 48, 4, 8, 4, "#f0a6c4");
      paintBox(ctx, 0, 16, 4, 12, 4, "#473144");
      ctx.fillStyle = "#ffd1e5";
      ctx.fillRect(0, 30, 16, 2);
      paintBox(ctx, 16, 48, 4, 12, 4, "#473144");
      ctx.fillStyle = "#ffd1e5";
      ctx.fillRect(16, 62, 16, 2);
    }),
  },
  {
    id: "cyber",
    name: "Cyber Knight",
    defaultModel: "classic",
    canvas: createSkinCanvas((ctx) => {
      paintBox(ctx, 0, 0, 8, 8, 8, "#232836");
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(9, 11, 6, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(10, 11, 1, 1);
      ctx.fillStyle = "#3c4559";
      ctx.fillRect(32 + 8, 0, 8, 8);
      ctx.fillRect(32 + 8, 8, 8, 2);
      ctx.fillRect(32 + 24, 8, 8, 8);
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(32 + 8, 10, 1, 4);
      ctx.fillRect(32 + 15, 10, 1, 4);
      paintBox(ctx, 16, 16, 8, 12, 4, "#2a3040");
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(23, 22, 2, 3);
      paintBox(ctx, 16, 32, 8, 3, 4, "#414b63");
      paintBox(ctx, 40, 16, 4, 12, 4, "#363d52");
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(40, 27, 16, 1);
      paintBox(ctx, 32, 48, 4, 12, 4, "#363d52");
      ctx.fillStyle = "#00e5ff";
      ctx.fillRect(32, 59, 16, 1);
      paintBox(ctx, 0, 16, 4, 12, 4, "#1c212e");
      ctx.fillStyle = "#4f5d78";
      ctx.fillRect(0, 28, 16, 4);
      paintBox(ctx, 16, 48, 4, 12, 4, "#1c212e");
      ctx.fillStyle = "#4f5d78";
      ctx.fillRect(16, 60, 16, 4);
    }),
  },
  {
    id: "nether",
    name: "Nether Nomad",
    defaultModel: "classic",
    canvas: createSkinCanvas((ctx) => {
      addFace(ctx, 0, 0, "#d9a489", "#ff6b35", "#211418");
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(32 + 8, 10, 8, 1);
      ctx.fillRect(32, 10, 8, 1);
      ctx.fillRect(32 + 16, 10, 8, 1);
      ctx.fillRect(32 + 24, 10, 8, 1);
      paintBox(ctx, 16, 16, 8, 12, 4, "#7a1f2b");
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(23, 20, 2, 12);
      paintBox(ctx, 16, 32, 8, 3, 4, "#4d141c");
      paintBox(ctx, 40, 16, 4, 12, 4, "#7a1f2b");
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(40, 27, 16, 1);
      paintBox(ctx, 32, 48, 4, 12, 4, "#7a1f2b");
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(32, 59, 16, 1);
      paintBox(ctx, 0, 16, 4, 12, 4, "#292226");
      ctx.fillStyle = "#5c4033";
      ctx.fillRect(0, 29, 16, 3);
      paintBox(ctx, 16, 48, 4, 12, 4, "#292226");
      ctx.fillStyle = "#5c4033";
      ctx.fillRect(16, 61, 16, 3);
    }),
  },
];

