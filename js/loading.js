export function initLoadingScreen() {
  const screen = document.getElementById("loading-screen");
  const fill = document.getElementById("loading-bar-fill");
  const pct = document.getElementById("loading-pct");
  const status = document.getElementById("loading-status");
  if (!screen || !fill || !pct || !status) return;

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
