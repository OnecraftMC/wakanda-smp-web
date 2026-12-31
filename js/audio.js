export const audioState = {
  ctx: null,
  enabled: true,
  ambientOn: true,
  campfireAudio: null,
  windNode: null,
  windGain: null,
  lastClickMs: 0,
  lastHoverMs: 0,
};

const AUDIO_PATHS = {
  click: "assets/audio/click.mp3",
  toast: "assets/audio/toast.ogg",
  campfire: "assets/audio/campfire.ogg",
  hover: "assets/audio/hover.ogg",
};

// Preloaded HTMLAudioElement instances for crisp, zero-lag playback
const sfxTemplates = {
  click: typeof Audio !== "undefined" ? new Audio(AUDIO_PATHS.click) : null,
  toast: typeof Audio !== "undefined" ? new Audio(AUDIO_PATHS.toast) : null,
  hover: typeof Audio !== "undefined" ? new Audio(AUDIO_PATHS.hover) : null,
};

Object.values(sfxTemplates).forEach((el) => {
  if (!el) return;
  el.preload = "auto";
});

function playSfx(key, volume = 0.55) {
  if (!audioState.enabled) return;
  const tpl = sfxTemplates[key];
  if (!tpl) return;
  try {
    const node = tpl.cloneNode();
    node.volume = Math.max(0, Math.min(1, volume));
    const p = node.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch (_) {
    /* ignore autoplay / missing audio errors */
  }
}

export function playClick() {
  if (!audioState.enabled) return;
  const now = performance.now();
  if (now - audioState.lastClickMs < 45) return;
  audioState.lastClickMs = now;
  playSfx("click", 0.52);
}

export function playToast() {
  if (!audioState.enabled) return;
  playSfx("toast", 0.62);
}

export function playHover() {
  if (!audioState.enabled) return;
  const now = performance.now();
  if (now - audioState.lastHoverMs < 95) return;
  audioState.lastHoverMs = now;
  playSfx("hover", 0.42);
}

function ensureCampfireAudio() {
  if (!audioState.campfireAudio && typeof Audio !== "undefined") {
    const el = new Audio(AUDIO_PATHS.campfire);
    el.loop = true;
    el.preload = "auto";
    el.volume = 0.38;
    audioState.campfireAudio = el;
  }
  return audioState.campfireAudio;
}

// Looping Campfire background sound using uploaded Campfire_crackle3.ogg
export function setAmbientAudio(enable) {
  audioState.ambientOn = Boolean(enable);
  const cf = ensureCampfireAudio();
  if (!enable) {
    if (cf) {
      try {
        cf.pause();
      } catch (_) {}
    }
    return false;
  }
  if (cf && !document.hidden) {
    try {
      const p = cf.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (_) {}
  }
  return true;
}

export function toggleAmbientAudio() {
  return setAmbientAudio(!audioState.ambientOn);
}

let toastTimer = null;
let activeToastClick = null;
let activeToastFinish = null;

function dismissToast(triggerFinish = true) {
  const el = document.getElementById("toast");
  if (el) {
    el.classList.remove("show", "clickable");
  }
  clearTimeout(toastTimer);
  toastTimer = null;
  activeToastClick = null;
  if (triggerFinish && typeof activeToastFinish === "function") {
    const fn = activeToastFinish;
    activeToastFinish = null;
    fn();
  } else {
    activeToastFinish = null;
  }
}

export function showToast(msg, opts = {}) {
  const el = document.getElementById("toast");
  const isObj = msg && typeof msg === "object";
  const cfg = isObj ? msg : { title: "NOTIFIKASI", sub: String(msg), ...opts };
  const duration = Number(cfg.duration) > 0 ? Number(cfg.duration) : 2800;

  clearTimeout(toastTimer);
  activeToastClick = typeof cfg.onClick === "function" ? cfg.onClick : null;
  activeToastFinish = typeof cfg.onFinish === "function" ? cfg.onFinish : null;

  if (el) {
    const iconHtml = cfg.iconImg
      ? `<img src="${cfg.iconImg}" alt="" />`
      : (cfg.icon || "🎄");
    el.innerHTML = `
      <div class="toast-mc-icon">${iconHtml}</div>
      <div class="toast-mc-body">
        <div class="toast-mc-title">${cfg.title || "WAKANDA SMP"}</div>
        <div class="toast-mc-sub">${cfg.sub || ""}</div>
      </div>
    `;
    el.classList.toggle("clickable", Boolean(activeToastClick));
    el.onclick = activeToastClick
      ? () => {
          playClick();
          const fn = activeToastClick;
          dismissToast(true);
          fn();
        }
      : null;
    void el.offsetWidth;
    el.classList.add("show");
    toastTimer = setTimeout(() => dismissToast(true), duration);
  }
  playToast();
}

// Pause/resume looping campfire cleanly with tab visibility
document.addEventListener("visibilitychange", () => {
  const cf = audioState.campfireAudio;
  if (!cf) return;
  if (document.hidden) {
    cf.pause();
  } else if (audioState.ambientOn && audioState.enabled) {
    const p = cf.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }
});

// Auto-start looping campfire sound on first user interaction (browser autoplay policy)
let ambientAutoBooted = false;
function bootAmbientOnGesture() {
  if (ambientAutoBooted) return;
  ambientAutoBooted = true;
  if (audioState.ambientOn && audioState.enabled) {
    setAmbientAudio(true);
  }
}
window.addEventListener("pointerdown", bootAmbientOnGesture, { once: true, passive: true });
window.addEventListener("keydown", bootAmbientOnGesture, { once: true, passive: true });

// Global UI hover sound (strictly hover, NOT click!)
const HOVER_UI_SELECTOR = "button, a, .path-card, .scroll-tracker-dot, .mp-tab, .tu-tab, .painting-arrow-btn, .painting-exit-btn, [role='button']";
const CLICK_UI_SELECTOR = "button, a, .path-card, .scroll-tracker-dot, .mp-tab, .tu-tab, .painting-arrow-btn, .painting-exit-btn, [role='button']";

document.addEventListener(
  "pointerenter",
  (e) => {
    const target = e.target;
    if (!target || !target.closest) return;
    const match = target.closest(HOVER_UI_SELECTOR);
    if (match && match === target) {
      playHover();
    }
  },
  true,
);

document.addEventListener(
  "click",
  (e) => {
    const target = e.target;
    if (!target || !target.closest) return;
    if (target.closest(CLICK_UI_SELECTOR)) {
      playClick();
    }
  },
  true,
);
