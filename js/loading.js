export function initLoadingScreen() {
  const screen = document.getElementById("loading-screen");
  const fill = document.getElementById("loading-bar-fill");
  const pct = document.getElementById("loading-pct");
  const status = document.getElementById("loading-status");
  if (!screen || !fill || !pct || !status) return;

  // True loading lock: prevent any scrolling or scroll-restoration jump while loading
  window.__wakandaLoading = true;
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  document.documentElement.classList.add("loading-lock");
  document.body.classList.add("loading-lock");
  window.scrollTo(0, 0);

  const blockScrollKeys = new Set([
    " ",
    "ArrowUp",
    "ArrowDown",
    "PageUp",
    "PageDown",
    "Home",
    "End",
  ]);
  const preventScroll = (e) => {
    if (window.__wakandaLoading) e.preventDefault();
  };
  const preventKeyScroll = (e) => {
    if (window.__wakandaLoading && blockScrollKeys.has(e.key)) {
      e.preventDefault();
    }
  };
  window.addEventListener("wheel", preventScroll, { passive: false, capture: true });
  window.addEventListener("touchmove", preventScroll, { passive: false, capture: true });
  window.addEventListener("keydown", preventKeyScroll, { passive: false, capture: true });

  const unlockScroll = () => {
    window.scrollTo(0, 0);
    window.__wakandaLoading = false;
    document.documentElement.classList.remove("loading-lock");
    document.body.classList.remove("loading-lock");
    window.removeEventListener("wheel", preventScroll, { capture: true });
    window.removeEventListener("touchmove", preventScroll, { capture: true });
    window.removeEventListener("keydown", preventKeyScroll, { capture: true });
  };

  const minDuration = 2400;
  const startTime = performance.now();
  let pageLoaded = document.readyState === "complete";
  if (!pageLoaded) {
    window.addEventListener("load", () => { pageLoaded = true; }, { once: true });
  }

  function tick(now) {
    const elapsed = now - startTime;
    const timeProgress = Math.min(1, elapsed / minDuration);
    const eased = 1 - Math.pow(1 - timeProgress, 2.2);
    const displayTarget = pageLoaded ? eased : Math.min(eased, 0.92);
    const percent = Math.round(displayTarget * 100);

    fill.style.width = percent + "%";
    pct.textContent = percent + "%";

    if (pageLoaded && timeProgress >= 1) {
      status.textContent = "READY";
      setTimeout(() => {
        screen.classList.add("is-done");
        unlockScroll();
        setTimeout(() => {
          if (screen.parentNode) screen.parentNode.removeChild(screen);
        }, 1050);
      }, 180);
      return;
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
