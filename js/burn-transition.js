// ============================================================
// Horizontal Organic Burn Mask Page Transition (60 FPS, SVG)
// - 5 stacked <path> layers (no blur / drop-shadow filters)
// - POINTS = 96 vertical segments with high-frequency harmonics
// - Quadratic Bézier (Q) smoothing via segment midpoints
// - rAF runs ONLY while transition is active
// ============================================================

const POINTS = 96;
const DURATION_MS = 960;
const REVEAL_KEY = "wakanda_burn_reveal";

const LAYERS = [
  { color: "#c81e1e", lag: 0.0, ampScale: 1.18, seed: 0.4 }, // Leading ember
  { color: "#ea580c", lag: 0.055, ampScale: 1.08, seed: 1.7 }, // Red-orange
  { color: "#f59e0b", lag: 0.11, ampScale: 1.0, seed: 2.9 }, // Bright amber
  { color: "#fef08a", lag: 0.165, ampScale: 0.9, seed: 4.1 }, // Pale yellow core
  { color: "#090d10", lag: 0.22, ampScale: 0.78, seed: 5.5 }, // Destination bg cover
];

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function buildBurnPath(progress, width, height, ampScale, seed, reverse = false) {
  if (progress <= 0) return "";
  const clamped = Math.min(1, Math.max(0, progress));
  // Expand slightly beyond viewport width so waves fully clear both edges
  const margin = Math.max(90, width * 0.09);
  const edgeBase = -margin + clamped * (width + margin * 2.2);

  const pts = new Array(POINTS + 1);
  for (let i = 0; i <= POINTS; i++) {
    const t = i / POINTS;
    const y = t * height;
    // Dense, small, asymmetric organic wave stack (16x .. 68x harmonics)
    const w =
      Math.sin(t * 16.0 * Math.PI + seed) * 14 +
      Math.cos(t * 26.0 * Math.PI - seed * 1.3) * 10 +
      Math.sin(t * 38.0 * Math.PI + seed * 2.1) * 7 +
      Math.cos(t * 52.0 * Math.PI + seed * 0.7) * 5 +
      Math.sin(t * 68.0 * Math.PI - seed * 1.9) * 3.5;
    const x = edgeBase + w * ampScale;
    pts[i] = { x, y };
  }

  let d = reverse
    ? `M ${width + 20} 0 L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
    : `M -20 0 L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

  for (let i = 1; i < POINTS; i++) {
    const mx = ((pts[i].x + pts[i + 1].x) * 0.5).toFixed(1);
    const my = ((pts[i].y + pts[i + 1].y) * 0.5).toFixed(1);
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx} ${my}`;
  }
  const last = pts[POINTS];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  d += reverse
    ? ` L ${width + 20} ${height} Z`
    : ` L -20 ${height} Z`;
  return d;
}

function ensureOverlay() {
  let svg = document.getElementById("burn-transition-svg");
  if (!svg) {
    const NS = "http://www.w3.org/2000/svg";
    svg = document.createElementNS(NS, "svg");
    svg.id = "burn-transition-svg";
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.style.position = "fixed";
    svg.style.inset = "0";
    svg.style.width = "100vw";
    svg.style.height = "100vh";
    svg.style.zIndex = "9999";
    svg.style.pointerEvents = "none";

    LAYERS.forEach((layer) => {
      const path = document.createElementNS(NS, "path");
      path.setAttribute("fill", layer.color);
      svg.appendChild(path);
    });
    document.body.appendChild(svg);
  }
  return {
    svg,
    paths: Array.from(svg.querySelectorAll("path")),
  };
}

let activeRaf = null;
let isAnimating = false;

function stopLoop() {
  if (activeRaf !== null) {
    cancelAnimationFrame(activeRaf);
    activeRaf = null;
  }
  isAnimating = false;
}

function runBurnSweep({ reverse = false, duration = DURATION_MS, onComplete }) {
  stopLoop();
  isAnimating = true;
  const { svg, paths } = ensureOverlay();
  const w = Math.max(320, window.innerWidth || 1280);
  const h = Math.max(320, window.innerHeight || 720);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.style.display = "block";
  svg.style.pointerEvents = reverse ? "none" : "auto";

  const start = performance.now();
  const totalSpan = 1 + LAYERS[LAYERS.length - 1].lag;

  function step(now) {
    const raw = Math.min(1, (now - start) / duration);
    const eased = easeInOutCubic(raw);
    const head = eased * totalSpan;

    for (let i = 0; i < LAYERS.length; i++) {
      const layer = LAYERS[i];
      const lp = Math.max(0, Math.min(1, head - layer.lag));
      // During reveal, the cover leaves from left to right (reverse order visually)
      const p = reverse ? Math.min(1, Math.max(0, head - (LAYERS.length - 1 - i) * 0.055)) : lp;
      paths[i].setAttribute(
        "d",
        buildBurnPath(p, w, h, layer.ampScale, layer.seed, reverse),
      );
    }

    if (raw < 1) {
      activeRaf = requestAnimationFrame(step);
    } else {
      stopLoop();
      svg.style.pointerEvents = "none";
      if (reverse) {
        paths.forEach((p) => p.setAttribute("d", ""));
        svg.style.display = "none";
      }
      if (typeof onComplete === "function") onComplete();
    }
  }

  activeRaf = requestAnimationFrame(step);
}

export function playBurnTransition(callback) {
  runBurnSweep({
    reverse: false,
    duration: DURATION_MS,
    onComplete: () => {
      if (typeof callback === "function") callback();
      else {
        runBurnSweep({ reverse: true, duration: 760 });
      }
    },
  });
}

export function navigateWithBurn(url) {
  if (!url || isAnimating) return;
  try {
    sessionStorage.setItem(REVEAL_KEY, "1");
  } catch (_) {}
  runBurnSweep({
    reverse: false,
    duration: DURATION_MS,
    onComplete: () => {
      window.location.href = url;
    },
  });
}

export function initBurnTransitions() {
  window.playBurnTransition = playBurnTransition;
  window.navigateWithBurn = navigateWithBurn;

  // Reveal animation when arriving from a previous burn transition
  try {
    if (sessionStorage.getItem(REVEAL_KEY) === "1") {
      sessionStorage.removeItem(REVEAL_KEY);
      runBurnSweep({ reverse: true, duration: 780 });
    }
  } catch (_) {}

  // Intercept internal <a> clicks automatically
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    if (/^https?:\/\//i.test(href)) {
      try {
        const u = new URL(href, window.location.href);
        if (u.origin !== window.location.origin) return;
      } catch (_) {
        return;
      }
    }
    e.preventDefault();
    navigateWithBurn(href);
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBurnTransitions, { once: true });
  } else {
    initBurnTransitions();
  }
}
