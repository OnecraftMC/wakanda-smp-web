import { CAMERA_PRESETS } from "./camera-presets.js";
import { camState } from "./camera-state.js";
import { closeCraftingTableFocus } from "./closeup-transitions.js";
import { getCloseUpScrollEnd, getRawScrollProgress } from "./camera-runtime.js";

// Shared Path UI visibility & scroll activity flags
let isScrollingToAbout = false;
let aboutScrollTimer = null;

export const pathUiFlags = {
  interactive: false,
  alpha: 0,
  lastRawScrollChangeMs: 0,
  cardScrollIndex: 0, // 0=portrait, 1=ranks, 2=keys, 3=commands, 4=about
  cardScrollAccum: 0,
  closeUpEntryLockUntil: 0,
  wasInCloseUp: false,
  allowAboutScroll: false,
};

window.__wakandaGetCloseEnd = getCloseUpScrollEnd;

export function resetCloseUpState() {
  pathUiFlags.cardScrollIndex = 0;
  pathUiFlags.cardScrollAccum = 0;
  pathUiFlags.allowAboutScroll = false;
  if (camState.lockedId || camState.hoveredId) {
    camState.lockedId = null;
    camState.hoveredId = null;
  }
}

export const PATH_SEQUENCE = ["portrait", "ranks", "keys", "commands", "about"];

export const pathUiEl = document.getElementById("path-ui");
export const pathBadgeEl = document.getElementById("path-cam-badge"); // optional (removed in v3)
export const pathHeadingBox = document.getElementById("path-heading-box");
export const pathHeadingMain = document.getElementById("path-heading-main");
export const pathSubEl = document.getElementById("path-sub");
export const pathActionsEl = document.getElementById("path-actions");
export const pathCards = Array.from(document.querySelectorAll(".path-card"));

// Left-side semi-transparent scroll tracker
export const scrollTrackerEl = document.getElementById("closeup-scroll-tracker");
export const scrollTrackerFill = document.getElementById("tracker-fill");
export const scrollTrackerLabel = document.getElementById("tracker-label");
export const scrollTrackerDots = Array.from(
  document.querySelectorAll(".tracker-dot"),
);


export function scrollToAboutSection() {
  const aboutEl = document.getElementById("about-section");
  if (!aboutEl) return;
  pathUiFlags.allowAboutScroll = true;
  isScrollingToAbout = true;
  clearTimeout(aboutScrollTimer);
  aboutScrollTimer = setTimeout(() => {
    isScrollingToAbout = false;
  }, 950);
  closeCraftingTableFocus();
  camState.hoveredId = null;
  camState.lockedId = null;
  pathUiFlags.cardScrollIndex = PATH_SEQUENCE.indexOf("about");
  syncPathUI("about");
  aboutEl.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function updateScrollTracker(sp, activeId) {
  if (!scrollTrackerEl) return;
  const inAbout = window.scrollY > getCloseUpScrollEnd() + 40;
  const visible = !window.__wakandaLoading && sp > 0.58 && !inAbout;
  scrollTrackerEl.classList.toggle("visible", visible);
  const currentId = activeId || "portrait";
  const idx = Math.max(0, PATH_SEQUENCE.indexOf(currentId));
  if (scrollTrackerFill) {
    const ratio = idx / (PATH_SEQUENCE.length - 1);
    const pct = `${Math.round(ratio * 100)}%`;
    if (window.innerWidth <= 768) {
      scrollTrackerFill.style.width = pct;
      scrollTrackerFill.style.height = "100%";
    } else {
      scrollTrackerFill.style.height = pct;
      scrollTrackerFill.style.width = "100%";
    }
  }
  if (scrollTrackerLabel) {
    scrollTrackerLabel.textContent = `${idx + 1}/${PATH_SEQUENCE.length}`;
  }
  scrollTrackerDots.forEach((dot, dotIdx) => {
    const isActive = dot.dataset.target === currentId;
    dot.classList.toggle("active", isActive);
    dot.classList.toggle("passed", dotIdx < idx);
    dot.setAttribute("aria-current", isActive ? "step" : "false");
  });
}

scrollTrackerDots.forEach((dot) => {
  dot.addEventListener("click", () => {
    const target = dot.dataset.target;
    if (!target || !pathUiFlags.interactive) return;
    if (target === "about") {
      scrollToAboutSection();
      return;
    }
    if (target === "portrait") {
      camState.lockedId = null;
      camState.hoveredId = null;
      pathUiFlags.cardScrollIndex = 0;
    } else {
      camState.lockedId = target;
      camState.hoveredId = null;
      pathUiFlags.cardScrollIndex = Math.max(0, PATH_SEQUENCE.indexOf(target));
    }
    if (target !== 'commands') closeCraftingTableFocus();
    syncPathUI(target);
  });
});

// Scroll-struggle (detent & cooldown) wheel handler inside the close-up section.
// Prevents sudden frame jumps on trackpads/mice and keeps low-end devices smooth.
const WHEEL_COOLDOWN_MS = 520;
const WHEEL_DELTA_THRESHOLD = 95;
let lastWheelStepMs = 0;
let struggleTimer = null;

window.addEventListener(
  "wheel",
  (e) => {
    if (window.__wakandaLoading || window.__wakandaInactive) return;
    const modalEl = document.getElementById("modal-backdrop");
    const drawerEl = document.getElementById("dressing-drawer");
    if (modalEl && modalEl.classList.contains("open")) return;
    if (drawerEl && drawerEl.classList.contains("open")) return;

    const closeEnd = getCloseUpScrollEnd();
    // Allow natural scrolling inside #about-section only when intentionally unlocked
    if (isScrollingToAbout || (pathUiFlags.allowAboutScroll && window.scrollY > closeEnd + 24)) return;

    const dir = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0;
    if (dir === 0) return;

    // Hard stop: prevent fast Hero->CloseUp wheel momentum from jumping straight past closeEnd into #about-section
    if (dir > 0 && !pathUiFlags.allowAboutScroll && window.scrollY + e.deltaY >= closeEnd) {
      e.preventDefault();
      if (window.scrollY < closeEnd) {
        window.scrollTo({ top: closeEnd, behavior: "auto" });
        pathUiFlags.lastRawScrollChangeMs = performance.now();
        pathUiFlags.closeUpEntryLockUntil = performance.now() + 480;
        pathUiFlags.cardScrollAccum = 0;
        return;
      }
    }

    const sp = getRawScrollProgress();
    const inCloseUp = sp >= 0.85 && pathUiFlags.interactive;
    if (!inCloseUp) return;

    // Allow scrolling UP out of close-up only when already at index 0 (portrait)
    if (dir < 0 && pathUiFlags.cardScrollIndex <= 0 && !camState.lockedId) {
      pathUiFlags.cardScrollAccum = 0;
      return;
    }

    e.preventDefault();
    const now = performance.now();
    pathUiFlags.lastRawScrollChangeMs = now;

    // Reset accumulated scroll if user changes direction
    if (pathUiFlags.cardScrollAccum !== 0 && Math.sign(pathUiFlags.cardScrollAccum) !== dir) {
      pathUiFlags.cardScrollAccum = 0;
    }

    // Entry lock: prevent leftover Hero wheel momentum from skipping past portrait
    if (now < pathUiFlags.closeUpEntryLockUntil) {
      pathUiFlags.cardScrollAccum = 0;
      return;
    }

    // Cooldown ("scroll struggle"): ignore rapid wheel ticks between camera transitions
    if (now - lastWheelStepMs < WHEEL_COOLDOWN_MS) {
      if (scrollTrackerEl) {
        scrollTrackerEl.classList.add("struggling");
        clearTimeout(struggleTimer);
        struggleTimer = setTimeout(() => scrollTrackerEl.classList.remove("struggling"), 220);
      }
      return;
    }

    pathUiFlags.cardScrollAccum += e.deltaY;
    if (Math.abs(pathUiFlags.cardScrollAccum) < WHEEL_DELTA_THRESHOLD) {
      return;
    }

    pathUiFlags.cardScrollAccum = 0;
    lastWheelStepMs = now;

    const currentIdx = pathUiFlags.cardScrollIndex;

    // Linear end: scrolling down only from the distinct `about` close-up step enters #about-section
    if (dir > 0 && currentIdx >= PATH_SEQUENCE.length - 1 && camState.lockedId === "about") {
      scrollToAboutSection();
      return;
    }

    const nextIdx = Math.max(0, Math.min(PATH_SEQUENCE.length - 1, currentIdx + dir));
    pathUiFlags.cardScrollIndex = nextIdx;
    const nextId = PATH_SEQUENCE[nextIdx];
    camState.hoveredId = null;
    camState.lockedId = nextId === "portrait" ? null : nextId;
    if (nextId !== "commands") closeCraftingTableFocus();
    syncPathUI(nextId);
  },
  { passive: false },
);

// Safe Matrix Scramble controller: cancels previous timers whenever target text changes
const MATRIX_GLYPHS = "アイウエオカキクケコサシスセソ0123456789ABCDEF";
const scrambleState = new WeakMap();

export function cancelScramble(el) {
  if (!el) return;
  const prev = scrambleState.get(el);
  if (prev) {
    clearInterval(prev.timer);
    scrambleState.delete(el);
  }
}

export function scrambleText(el, txt, duration = 500) {
  if (!el || !txt) return;
  const prev = scrambleState.get(el);
  const now = performance.now();
  const isLine = el.classList.contains("glitch-line");

  const apply = (out) => {
    if (isLine) {
      if (el.firstChild && el.firstChild.nodeType === 3) {
        el.firstChild.textContent = out;
      } else {
        el.textContent = out;
      }
      el.dataset.text = out;
    } else {
      el.textContent = out;
    }
  };

  if (prev && prev.txt === txt) {
    prev.endAt = Math.max(prev.endAt, now + duration);
    return;
  }
  if (prev) cancelScramble(el);

  const start = now;
  const endAt = now + duration;
  const chars = Array.from(txt);
  const st = { endAt, txt };
  scrambleState.set(el, st);

  st.timer = setInterval(() => {
    const modalEl = document.getElementById("modal-backdrop");
    if (modalEl && modalEl.classList.contains("open")) return;
    const tNow = performance.now();
    const p = 1 - Math.max(0, st.endAt - tNow) / Math.max(1, st.endAt - start);
    const done = Math.floor(chars.length * Math.min(1, p));
    let out = chars.slice(0, done).join("");
    for (let i = done; i < chars.length; i++) {
      out +=
        chars[i] === " " || chars[i].codePointAt(0) > 0xffff
          ? chars[i]
          : MATRIX_GLYPHS[(Math.random() * MATRIX_GLYPHS.length) | 0];
    }
    apply(out);
    if (tNow >= st.endAt) {
      cancelScramble(el);
      apply(txt);
    }
  }, 40);
}

export function scrambleHeadingLines(preset, duration = 420) {
  const lines = pathHeadingMain.querySelectorAll(".glitch-line");
  if (lines.length < 2) return;
  scrambleText(lines[0], preset.titleMain, duration);
  scrambleText(lines[1], preset.titleAccent, duration);
}

export function scramblePresetTexts(preset, duration = 520) {
  scrambleHeadingLines(preset, duration);
  if (pathBadgeEl && preset.badge) scrambleText(pathBadgeEl, preset.badge, duration * 0.8);
  scrambleText(pathSubEl, preset.sub, duration * 1.15);
}

// Single source of truth for bottom-left Path UI card & right category highlights
export function syncPathUI(activeId) {
  const shouldShowActions = activeId !== "portrait";
  if (
    camState.lastUiId === activeId &&
    pathActionsEl.classList.contains("visible") === shouldShowActions
  ) {
    return;
  }
  camState.lastUiId = activeId;
  const preset = CAMERA_PRESETS[activeId] || CAMERA_PRESETS.portrait;
  pathUiFlags.cardScrollIndex = Math.max(0, PATH_SEQUENCE.indexOf(activeId || "portrait"));

  cancelScramble(pathBadgeEl);
  cancelScramble(pathSubEl);
  pathHeadingMain.querySelectorAll(".glitch-line").forEach(cancelScramble);

  if (pathBadgeEl) {
    pathBadgeEl.textContent = preset.badge || "";
    pathBadgeEl.style.display = preset.badge ? "" : "none";
  }
  pathHeadingBox.style.borderLeftColor = preset.accent;

  pathHeadingMain.setAttribute(
    "aria-label",
    `${preset.titleMain} ${preset.titleAccent}`,
  );
  pathHeadingMain.textContent = "";
  const titleMainSpan = document.createElement("span");
  titleMainSpan.className = "glitch-line";
  titleMainSpan.setAttribute("aria-hidden", "true");
  titleMainSpan.dataset.text = preset.titleMain;
  titleMainSpan.textContent = preset.titleMain;
  const titleAccentSpan = document.createElement("span");
  titleAccentSpan.className = "path-heading-accent glitch-line";
  titleAccentSpan.setAttribute("aria-hidden", "true");
  titleAccentSpan.dataset.text = preset.titleAccent;
  titleAccentSpan.style.color = preset.accent;
  titleAccentSpan.textContent = preset.titleAccent;
  pathHeadingMain.appendChild(titleMainSpan);
  pathHeadingMain.appendChild(titleAccentSpan);
  const subText =
    activeId === "portrait" && window.innerWidth <= 768
      ? "Geser atau ketuk kartu di bawah untuk close-up 3D."
      : preset.sub;
  pathSubEl.textContent = subText;
  pathSubEl.setAttribute("aria-label", subText);
  pathActionsEl.classList.toggle("visible", shouldShowActions);

  pathCards.forEach((card) => {
    const isMatch = card.dataset.path === activeId;
    card.classList.toggle("active-cam", isMatch);
    card.setAttribute("aria-selected", String(isMatch));
  });

  if (pathUiFlags.alpha > 0.05) {
    scramblePresetTexts(preset, 460);
  }
}
