export function createSkinCanvas(drawFn) {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 64, 64);
  drawFn(ctx);
  return c;
}

export function paintBox(ctx, ox, oy, w, h, d, colorFn) {
  const fillRect = (x, y, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, rw, rh);
  };
  const base = typeof colorFn === "string" ? colorFn : colorFn("front");
  const shade = (face) =>
    typeof colorFn === "function" ? colorFn(face) : base;

  fillRect(ox + d, oy, w, d, shade("top"));
  fillRect(ox + d + w, oy, w, d, shade("bottom"));
  fillRect(ox, oy + d, d, h, shade("right"));
  fillRect(ox + d, oy + d, w, h, shade("front"));
  fillRect(ox + d + w, oy + d, d, h, shade("left"));
  fillRect(ox + d + w + d, oy + d, w, h, shade("back"));
}

export function addFace(
  ctx,
  ox,
  oy,
  skinTone,
  eyeColor,
  hairColor,
  mouthColor = "#7d4a3a",
) {
  paintBox(ctx, ox, oy, 8, 8, 8, skinTone);
  ctx.fillStyle = hairColor;
  ctx.fillRect(ox + 8, oy, 8, 8);
  ctx.fillRect(ox + 24, oy + 8, 8, 6);
  ctx.fillRect(ox, oy + 8, 8, 3);
  ctx.fillRect(ox + 16, oy + 8, 8, 3);
  ctx.fillRect(ox + 8, oy + 8, 8, 2);
  ctx.fillRect(ox + 1, oy + 11, 2, 2);
  ctx.fillRect(ox + 21, oy + 11, 2, 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(ox + 9, oy + 12, 2, 1);
  ctx.fillRect(ox + 13, oy + 12, 2, 1);
  ctx.fillStyle = eyeColor;
  ctx.fillRect(ox + 10, oy + 12, 1, 1);
  ctx.fillRect(ox + 13, oy + 12, 1, 1);
  ctx.fillStyle = mouthColor;
  ctx.fillRect(ox + 11, oy + 14, 2, 1);
}

export function addNoise(ctx, x, y, w, h, alpha = 0.08, count = 24) {
  for (let i = 0; i < count; i++) {
    const rx = x + Math.floor(Math.random() * w);
    const ry = y + Math.floor(Math.random() * h);
    ctx.fillStyle =
      Math.random() > 0.5
        ? `rgba(255,255,255,${alpha})`
        : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(rx, ry, 1, 1);
  }
}
