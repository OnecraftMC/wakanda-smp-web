export const audioState = {
  ctx: null,
  enabled: true,
};

export function playClick(pitch = 420) {
  if (!audioState.enabled) return;
  try {
    if (!audioState.ctx) {
      audioState.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = audioState.ctx;
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      pitch * 0.55,
      ctx.currentTime + 0.045,
    );
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch (e) {
    /* silent fallback */
  }
}

let toastTimer = null;
export function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}
