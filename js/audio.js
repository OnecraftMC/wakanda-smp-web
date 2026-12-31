export const audioState = {
  ctx: null,
  enabled: true,
  ambientOn: true,
  windNode: null,
  windGain: null,
  crackleTimer: null,
};

function ensureAudioCtx() {
  if (!audioState.ctx) {
    audioState.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioState.ctx.state === "suspended") {
    audioState.ctx.resume();
  }
  return audioState.ctx;
}

export function playClick(pitch = 420) {
  if (!audioState.enabled) return;
  try {
    const ctx = ensureAudioCtx();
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

// Procedural winter wind + campfire crackle (zero external audio files!)
export function setAmbientAudio(enable) {
  audioState.ambientOn = Boolean(enable);
  if (!enable) {
    if (audioState.windNode) {
      try { audioState.windNode.stop(); } catch (_) {}
      audioState.windNode = null;
    }
    if (audioState.crackleTimer) {
      clearInterval(audioState.crackleTimer);
      audioState.crackleTimer = null;
    }
    return false;
  }
  try {
    const ctx = ensureAudioCtx();
    // Soft winter wind using low-pass filtered looping noise buffer
    const bufLen = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const wind = ctx.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.value = 0.032;

    wind.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    wind.start();

    audioState.windNode = wind;
    audioState.windGain = gain;

    // Gentle randomized campfire crackles
    audioState.crackleTimer = setInterval(() => {
      if (!audioState.ambientOn || document.hidden || window.__wakandaInactive) return;
      if (Math.random() > 0.55) return;
      try {
        const popLen = Math.floor(ctx.sampleRate * 0.025);
        const popBuf = ctx.createBuffer(1, popLen, ctx.sampleRate);
        const pData = popBuf.getChannelData(0);
        for (let i = 0; i < popLen; i++) {
          pData[i] = (Math.random() * 2 - 1) * (1 - i / popLen);
        }
        const src = ctx.createBufferSource();
        src.buffer = popBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1200 + Math.random() * 1400;
        const pg = ctx.createGain();
        pg.gain.value = 0.018 + Math.random() * 0.022;
        src.connect(bp);
        bp.connect(pg);
        pg.connect(ctx.destination);
        src.start();
      } catch (_) {}
    }, 380);
    return true;
  } catch (e) {
    audioState.ambientOn = false;
    return false;
  }
}

export function toggleAmbientAudio() {
  return setAmbientAudio(!audioState.ambientOn);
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

// Auto-start ambient sound on first user interaction (browser autoplay policy)
let ambientAutoBooted = false;
function bootAmbientOnGesture() {
  if (ambientAutoBooted) return;
  ambientAutoBooted = true;
  if (audioState.ambientOn && !audioState.windNode) {
    setAmbientAudio(true);
  }
}
window.addEventListener("pointerdown", bootAmbientOnGesture, { once: true, passive: true });
window.addEventListener("keydown", bootAmbientOnGesture, { once: true, passive: true });
