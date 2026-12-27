import { playClick, showToast } from "./audio.js";

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function initCopyButtons() {
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const targetSel = btn.dataset.copy;
    const target = targetSel ? document.querySelector(targetSel) : null;
    const value = (btn.dataset.copyValue || (target ? target.textContent : "")).trim();
    if (!value) return;

    playClick(520);
    const ok = await copyText(value);
    const statusSel = btn.dataset.copyStatus;
    const status = statusSel ? document.querySelector(statusSel) : null;
    const original = btn.dataset.label || btn.textContent;
    btn.dataset.label = original;

    if (ok) {
      btn.textContent = "Tersalin!";
      btn.classList.add("is-copied");
      if (status) {
        status.textContent = `${value} berhasil disalin ke clipboard.`;
        status.classList.remove("is-error");
        status.classList.add("is-success");
      }
      showToast("Alamat disalin!");
    } else {
      btn.textContent = "Salin manual";
      if (status) {
        status.textContent = `Clipboard diblokir browser. Salin manual: ${value}`;
        status.classList.remove("is-success");
        status.classList.add("is-error");
      }
    }
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("is-copied");
    }, 2000);
  });
}

export function spawnStageParticles(container) {
  if (!container) return;
  const wrap = document.createElement("div");
  wrap.className = "stage-particles";
  wrap.setAttribute("aria-hidden", "true");
  const positions = [12, 24, 38, 50, 63, 74, 86];
  positions.forEach((left, i) => {
    const s = document.createElement("span");
    s.style.left = `${left}%`;
    s.style.animationDelay = `${(i * 0.65).toFixed(2)}s`;
    s.style.animationDuration = `${(3.8 + (i % 3) * 0.6).toFixed(1)}s`;
    wrap.appendChild(s);
  });
  container.appendChild(wrap);
}
