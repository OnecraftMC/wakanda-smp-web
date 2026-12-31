import { CAMERA_PRESETS, PATH_DETAILS } from "./camera-presets.js";
import { camState } from "./camera-state.js";
import { pathUiFlags, scrambleText, syncPathUI, pathCards } from "./path-ui.js";
import { getRawScrollProgress, getCloseUpScrollEnd } from "./camera-runtime.js";
import { playerState, applySkinCanvas, buildPlayerModel, applyAccessoryVisibility, shaderState } from "./character.js";
import { audioState, playClick, showToast, toggleAmbientAudio } from "./audio.js";
import { snowPoints } from "./pedestal.js";
import { farWorldGroup, grassGroup } from "./world.js";
import { embers } from "./props.js";
import { camera, renderer, isMobileDevice } from "./core.js";
import { navigateWithBurn } from "./burn-transition.js";
import { playRanksFlameTransition, openTentPaintingFocus, closeTentPaintingFocus } from "./closeup-transitions.js";

// ============================================================
// LITE MODE (Replaces Custom GLSL Shader toggle)
// ============================================================
export const liteModeState = { enabled: false };

export function applyLiteMode(enabled) {
  liteModeState.enabled = !!enabled;
  shaderState.enabled = !liteModeState.enabled;
  document.body.classList.toggle("lite-mode", liteModeState.enabled);

  // Far render-distance / LOD culling
  if (farWorldGroup) farWorldGroup.visible = !liteModeState.enabled;
  if (grassGroup) grassGroup.visible = !liteModeState.enabled;
  if (snowPoints) snowPoints.visible = !liteModeState.enabled && playerState.showSnow;
  embers.forEach((em) => {
    em.visible = !liteModeState.enabled;
  });

  // Tighten camera far plane & cap pixel ratio on low-end devices
  camera.far = liteModeState.enabled ? 32 : 56;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    liteModeState.enabled
      ? 1
      : Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.25 : 2),
  );
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ============================================================
// UI WIRING, DRESSING ROOM, MODALS & HOVER MOUSE TRACKING
// ============================================================
export const dressingDrawer = document.getElementById("dressing-drawer");
export const menuColumn = document.getElementById("menu-column");
export const nametagEl = document.getElementById("nametag");
export const modalBackdrop = document.getElementById("modal-backdrop");
export const modalTitle = document.getElementById("modal-title");
export const modalBody = document.getElementById("modal-body");

// Hover Mouse Tracking (spotlight + subtle 3D tilt) for every section menu button
function attachMouseTracking(btn) {
  if (!btn) return;
  btn.classList.add("track-hover");
  btn.addEventListener("pointermove", (e) => {
    if (liteModeState.enabled) return;
    const rect = btn.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    const rx = ((py - 50) / 50) * -4.5;
    const ry = ((px - 50) / 50) * 5.5;
    btn.style.setProperty("--mx", `${px.toFixed(1)}%`);
    btn.style.setProperty("--my", `${py.toFixed(1)}%`);
    btn.style.transform = `perspective(520px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-1px)`;
  });
  btn.addEventListener("pointerleave", () => {
    btn.style.transform = "";
    btn.style.setProperty("--mx", "50%");
    btn.style.setProperty("--my", "50%");
  });
}

[
  "btn-play",
  "btn-discord",
  "btn-marketplace",
  "btn-dressing",
  "btn-settings",
  "btn-inbox",
  "btn-social",
].forEach((id) => attachMouseTracking(document.getElementById(id)));

// Dressing Room open/close
export function openDressingRoom() {
  playClick(440);
  camState.hoveredId = null;
  camState.lockedId = null;
  if (getRawScrollProgress() > 0.08) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  dressingDrawer.classList.add("open");
  menuColumn.classList.add("hidden");
}
export function closeDressingRoom() {
  playClick(340);
  dressingDrawer.classList.remove("open");
  menuColumn.classList.remove("hidden");
}
document.getElementById("btn-dressing").addEventListener("click", openDressingRoom);
document.getElementById("close-dressing").addEventListener("click", closeDressingRoom);

// Nametag input
document.getElementById("input-nametag").addEventListener("input", (e) => {
  const val = e.target.value.trim() || "Player";
  playerState.nametag = val;
  nametagEl.textContent = val;
});

// Skin PNG Upload & Drag-and-Drop
const MAX_SKIN_BYTES = 1024 * 1024;
export function handleSkinFile(file) {
  if (!file || !file.type.includes("png")) {
    showToast("Pilih file skin berformat .PNG!");
    return;
  }
  if (file.size > MAX_SKIN_BYTES) {
    showToast("Ukuran file skin maksimal 1 MB.");
    return;
  }
  const reader = new FileReader();
  reader.onload = (evt) => {
    const img = new Image();
    img.onload = () => {
      if (
        !(
          (img.width === 64 && img.height === 64) ||
          (img.width === 64 && img.height === 32)
        )
      ) {
        showToast(
          `Ukuran PNG (${img.width}x${img.height}) tidak standar; dicoba otomatis.`,
        );
      }
      playerState.skinId = "custom";
      applySkinCanvas(img);
      playClick(620);
      showToast(`Skin "${file.name}" berhasil dimuat!`);
    };
    img.onerror = () => showToast("Gagal membaca gambar skin.");
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

export const fileInput = document.getElementById("skin-file-input");
fileInput.addEventListener("change", (e) => {
  handleSkinFile(e.target.files[0]);
  fileInput.value = "";
});

export const dropzone = document.getElementById("skin-dropzone");
["dragenter", "dragover"].forEach((ev) => {
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
});
["dragleave", "drop"].forEach((ev) => {
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
  });
});
dropzone.addEventListener("drop", (e) => {
  handleSkinFile(e.dataTransfer.files[0]);
});

document.getElementById("btn-reset-rot").addEventListener("click", () => {
  playClick(420);
  playerState.targetRotationY = -0.32;
  showToast("Posisi karakter direset.");
});

// Arm model toggle
export function setArmModel(type) {
  playerState.modelType = type;
  document.getElementById("btn-model-classic").classList.toggle("active", type === "classic");
  document.getElementById("btn-model-slim").classList.toggle("active", type === "slim");
  buildPlayerModel(type);
}
document.getElementById("btn-model-classic").addEventListener("click", () => {
  playClick(460);
  setArmModel("classic");
  showToast("Model Classic (4px) aktif.");
});
document.getElementById("btn-model-slim").addEventListener("click", () => {
  playClick(460);
  setArmModel("slim");
  showToast("Model Slim (3px) aktif.");
});

// Animations (only Idle, Wave, Hero Pose kept)
document.querySelectorAll(".anim-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    playClick(470);
    playerState.animation = btn.dataset.anim;
    document.querySelectorAll(".anim-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

// Modal helpers
export function openModal(title, htmlContent) {
  playClick(440);
  modalTitle.textContent = title;
  modalBody.innerHTML = htmlContent;
  modalBackdrop.classList.add("open");
  document.body.classList.add("modal-open");
}
export function closeModal() {
  playClick(340);
  modalBackdrop.classList.remove("open");
  document.body.classList.remove("modal-open");
}
document.getElementById("close-modal").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeModal();
});

export function openPathDetailModal(pathId) {
  const info = PATH_DETAILS[pathId];
  if (!info) return;
  playClick(440);
  modalTitle.textContent = info.title;
  modalBody.textContent = "";

  const desc = document.createElement("p");
  desc.style.cssText = "margin:0; font-size:12px; color:#d1d5db; line-height:1.55;";
  desc.textContent = info.desc;
  modalBody.appendChild(desc);

  const listWrap = document.createElement("div");
  listWrap.style.cssText = "display:flex; flex-direction:column; gap:7px; margin-top:4px;";
  info.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.style.cssText = "padding:8px 10px;";
    const span = document.createElement("span");
    span.style.cssText = "font-size:12px; color:#4ee6c8; font-weight:700;";
    span.textContent = `▸ ${item}`;
    row.appendChild(span);
    listWrap.appendChild(row);
  });
  modalBody.appendChild(listWrap);

  const actions = document.createElement("div");
  actions.style.cssText = "display:flex; gap:8px; margin-top:6px;";
  const okBtn = document.createElement("button");
  okBtn.className = "mc-btn mc-btn-green";
  okBtn.style.cssText = "height:38px; flex:1;";
  okBtn.textContent = "Mengerti";
  okBtn.addEventListener("click", closeModal);
  actions.appendChild(okBtn);
  modalBody.appendChild(actions);

  modalBackdrop.classList.add("open");
  document.body.classList.add("modal-open");
}

// Category Card hover & click -> 3D Close-Up Camera Glide!
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

pathCards.forEach((card) => {
  const pathId = card.dataset.path;
  const titleEl = card.querySelector(".path-card-title");
  if (titleEl && !titleEl.dataset.text) {
    titleEl.dataset.text = titleEl.textContent.trim();
  }

  if (canHover) {
    card.addEventListener("mouseenter", () => {
      const drOpen = dressingDrawer.classList.contains("open");
      const isScrolling = performance.now() - pathUiFlags.lastRawScrollChangeMs < 220;
      if (drOpen || isScrolling || !pathUiFlags.interactive) return;
      // Hovering `about` cleanly frames the character close-up step
      if (pathId !== "tent") closeTentPaintingFocus();
      camState.hoveredId = pathId;
      if (titleEl) scrambleText(titleEl, titleEl.dataset.text, 220);
    });
    card.addEventListener("mouseleave", () => {
      if (camState.hoveredId === pathId) camState.hoveredId = null;
    });
  }

  function activatePathTarget(targetId) {
    if (targetId === "ranks") {
      playRanksFlameTransition("ranks.html");
    } else if (targetId === "tent") {
      openTentPaintingFocus();
    } else if (targetId === "keys") {
      // Crate uses the 3D chest model without a further dive/page
      showToast("Crate — uji keberuntunganmu di dalam server!");
    }
  }

  card.addEventListener("click", () => {
    if (!pathUiFlags.interactive) return;
    playClick(540);

    if (pathId !== "tent") closeTentPaintingFocus();
    if (camState.lockedId === pathId) {
      activatePathTarget(pathId);
    } else {
      camState.lockedId = pathId;
      camState.hoveredId = null;
      const labels = {
        ranks: "Ranks — klik lagi untuk masuk via api unggun.",
        keys: "Crate — peti hadiah Wakanda SMP.",
        tent: "About — klik lagi untuk fokus ke painting 2x1.",
        
      };
      showToast(labels[pathId] || "Klik lagi untuk membuka.");
    }
  });
});

document.getElementById("btn-path-detail").addEventListener("click", () => {
  const active = camState.lockedId || camState.hoveredId;
  if (!active || active === "portrait") return;
  if (active === "ranks") {
    playRanksFlameTransition("ranks.html");
  } else if (active === "tent") {
    openTentPaintingFocus();
  } else if (active === "keys") {
    showToast("Crate — uji keberuntunganmu di dalam server!");

  }
});

document.getElementById("btn-path-reset").addEventListener("click", () => {
  playClick(380);
  camState.lockedId = null;
  camState.hoveredId = null;
  closeTentPaintingFocus();
  syncPathUI("portrait");
  showToast("Kamera kembali ke karakter.");
});

// ============================================================
// Page Navigation with Horizontal Organic Burn Mask Transition
// ============================================================
document.getElementById("btn-play").addEventListener("click", () => {
  playClick(500);
  navigateWithBurn("play.html");
});

document.getElementById("btn-discord").addEventListener("click", () => {
  playClick(480);
  navigateWithBurn("discord.html");
});

document.getElementById("btn-marketplace").addEventListener("click", () => {
  playClick(480);
  navigateWithBurn("marketplace.html");
});

// ============================================================
// Settings Modal (includes Lite Mode)
// ============================================================
document.getElementById("btn-settings").addEventListener("click", () => {
  openModal(
    "Settings",
    `
  <div class="list-item">
    <div>
      <div class="list-item-title">Suara Klik UI (Web Audio)</div>
      <div class="list-item-sub">Efek suara retro tombol Minecraft</div>
    </div>
    <button id="toggle-sfx" class="toggle-btn ${audioState.enabled ? "active" : ""}" style="min-width:72px;">${audioState.enabled ? "ON" : "OFF"}</button>
  </div>
  <div class="list-item">
    <div>
      <div class="list-item-title">Lite Mode (Low-End Device)</div>
      <div class="list-item-sub">Matikan shader karakter, partikel & objek jauh agar FPS lebih ringan</div>
    </div>
    <button id="toggle-lite" class="toggle-btn ${liteModeState.enabled ? "active" : ""}" style="min-width:72px;">${liteModeState.enabled ? "ON" : "OFF"}</button>
  </div>
  <div class="list-item">
    <div>
      <div class="list-item-title">Salju Turun</div>
      <div class="list-item-sub">Efek hujan salju ringan di sekitar perkemahan</div>
    </div>
    <button id="toggle-snow" class="toggle-btn ${playerState.showSnow ? "active" : ""}" style="min-width:72px;">${playerState.showSnow ? "ON" : "OFF"}</button>
  </div>
  <div class="list-item">
    <div>
      <div class="list-item-title">Reset Sudut Karakter</div>
      <div class="list-item-sub">Kembalikan rotasi menghadap menu</div>
    </div>
    <button id="modal-reset-char" class="mc-btn" style="height:32px;font-size:11px;">Reset</button>
  </div>
`,
  );
  document.getElementById("toggle-sfx").addEventListener("click", (e) => {
    audioState.enabled = !audioState.enabled;
    e.target.textContent = audioState.enabled ? "ON" : "OFF";
    e.target.classList.toggle("active", audioState.enabled);
  });
  document.getElementById("toggle-lite").addEventListener("click", (e) => {
    applyLiteMode(!liteModeState.enabled);
    e.target.textContent = liteModeState.enabled ? "ON" : "OFF";
    e.target.classList.toggle("active", liteModeState.enabled);
    playClick(520);
    showToast(
      liteModeState.enabled
        ? "Lite Mode aktif — performa dioptimalkan."
        : "Mode Standar aktif.",
    );
  });
  document.getElementById("toggle-snow").addEventListener("click", (e) => {
    playerState.showSnow = !playerState.showSnow;
    snowPoints.visible = playerState.showSnow && !liteModeState.enabled;
    e.target.textContent = playerState.showSnow ? "ON" : "OFF";
    e.target.classList.toggle("active", playerState.showSnow);
  });
  document.getElementById("modal-reset-char").addEventListener("click", () => {
    playerState.targetRotationY = -0.32;
    showToast("Sudut karakter direset.");
  });
});

// ============================================================
// Inbox / Notification Modal (Real history only — mockup items removed)
// ============================================================
const CHRISTMAS_VIDEO_EMBED = "https://drive.google.com/file/d/1BSOGAj7y5BVUBkwTuPLP2VBS_mVc_Pz-/preview";
const INBOX_STORAGE_KEY = "wakanda_inbox_history_v1";

function loadInboxHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(INBOX_STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (_) {
    return [];
  }
}

function saveInboxHistory() {
  try {
    localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(INBOX_ITEMS));
  } catch (_) {}
}

const INBOX_ITEMS = loadInboxHistory();

function pushInboxNotification(item) {
  if (!item || !item.id) return;
  const existing = INBOX_ITEMS.find((x) => x.id === item.id);
  if (existing) {
    existing.time = item.time;
    existing.unread = true;
  } else {
    INBOX_ITEMS.unshift(item);
  }
  saveInboxHistory();
  const dot = document.getElementById("inbox-dot");
  if (dot) dot.style.display = "block";
}

export function openChristmasVideoModal() {
  openModal(
    "Christmas With Wakanda-SMP",
    `
    <div class="video-embed-wrap">
      <iframe
        src="${CHRISTMAS_VIDEO_EMBED}"
        allow="autoplay; fullscreen"
        allowfullscreen
        title="Christmas With Wakanda-SMP Video"
      ></iframe>
    </div>
    <p style="margin:12px 0 0;font-size:12.5px;color:#cbd5e1;line-height:1.5;">
      Selamat menikmati video spesial <strong>Christmas With Wakanda-SMP</strong>. Video ini tersimpan di riwayat <strong>Inbox</strong> agar bisa kamu tonton ulang kapan saja.
    </p>
    `,
  );
}

function renderInboxModal(filter = "all") {
  const list = filter === "all" ? INBOX_ITEMS : INBOX_ITEMS.filter((i) => i.cat === filter);
  const unreadCount = INBOX_ITEMS.filter((i) => i.unread).length;
  const listHtml = list.length
    ? list
        .map(
          (item) => `
        <div class="rich-card ${item.unread ? "is-unread" : ""} ${item.videoId === "christmas" ? "is-clickable" : ""}" data-inbox-id="${item.id}">
          <div class="rich-card-head">
            <span class="pill-tag tag-${item.cat || "event"}">${item.badge || "EVENT"}</span>
            <span class="rich-time">${item.time || "Baru saja"}</span>
          </div>
          <div class="list-item-title">${item.title}</div>
          <div class="list-item-sub" style="line-height:1.45;">${item.body}</div>
        </div>
      `,
        )
        .join("")
    : `<div class="rich-card" style="text-align:center;color:#94a3b8;">Belum ada notifikasi di riwayat inbox.</div>`;

  openModal(
    `Inbox & Notifikasi${unreadCount ? ` (${unreadCount})` : ""}`,
    `
    <div class="modal-tabs" role="tablist">
      <button class="modal-tab ${filter === "all" ? "active" : ""}" data-tab="all">Semua</button>
      <button class="modal-tab ${filter === "event" ? "active" : ""}" data-tab="event">Event</button>
      <button class="modal-tab ${filter === "notif" ? "active" : ""}" data-tab="notif">Notifikasi</button>
    </div>
    <div class="rich-list">
      ${listHtml}
    </div>
    ${INBOX_ITEMS.length ? '<button id="btn-mark-all-read" class="toggle-btn" style="margin-top:4px;">Tandai Semua Dibaca</button>' : ""}
    `,
  );
  modalBody.querySelectorAll(".modal-tab").forEach((tab) => {
    tab.addEventListener("click", () => renderInboxModal(tab.dataset.tab));
  });
  modalBody.querySelectorAll(".rich-card.is-clickable").forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.inboxId;
      const item = INBOX_ITEMS.find((x) => x.id === id);
      if (item && item.videoId === "christmas") {
        item.unread = false;
        saveInboxHistory();
        openChristmasVideoModal();
      }
    });
  });
  const markBtn = document.getElementById("btn-mark-all-read");
  if (markBtn) {
    markBtn.addEventListener("click", () => {
      INBOX_ITEMS.forEach((i) => { i.unread = false; });
      saveInboxHistory();
      const dot = document.getElementById("inbox-dot");
      if (dot) dot.style.display = "none";
      renderInboxModal(filter);
      showToast("Semua notifikasi ditandai dibaca.");
    });
  }
}

document.getElementById("btn-inbox").addEventListener("click", () => {
  const dot = document.getElementById("inbox-dot");
  if (dot) dot.style.display = "none";
  renderInboxModal("all");
});

// Show "Christmas With Wakanda-SMP" Minecraft toast from the left on initial load
function launchChristmasToast() {
  const nowStr = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
  let pushed = false;
  const recordInInbox = () => {
    if (pushed) return;
    pushed = true;
    pushInboxNotification({
      id: "christmas-wakanda-video",
      cat: "event",
      badge: "VIDEO",
      title: "Christmas With Wakanda-SMP",
      time: `Hari ini • ${nowStr}`,
      body: "Klik untuk menonton video spesial Christmas With Wakanda-SMP.",
      videoId: "christmas",
      unread: true,
    });
  };
  showToast({
    title: "Christmas With Wakanda-SMP",
    sub: "Klik untuk menonton video spesial ▸",
    iconImg: "assets/wakanda-logo.png",
    duration: 7500,
    onClick: () => {
      recordInInbox();
      openChristmasVideoModal();
    },
    onFinish: recordInInbox,
  });
}

// Delay slightly so it appears right after loading screen clears
setTimeout(launchChristmasToast, 1800);

// ============================================================
// Social Modal (Friends List with Search & Status)
// ============================================================
const FRIENDS = [
  { name: "RakaBuilds", status: "online", activity: "Survival • Spawn Camp", ping: "28ms" },
  { name: "NadiaCraft", status: "ingame", activity: "Resource World • Mining", ping: "34ms" },
  { name: "BimaRedstone", status: "online", activity: "Player Vaults • Trading", ping: "41ms" },
  { name: "AlyaPixel", status: "offline", activity: "Terakhir aktif 3 jam lalu", ping: "-" },
  { name: "DimasPvP", status: "offline", activity: "Terakhir aktif kemarin", ping: "-" },
];

const onlineCount = FRIENDS.filter((f) => f.status !== "offline").length;
const socialLabelEl = document.getElementById("social-label");
if (socialLabelEl) socialLabelEl.textContent = "WhatsApp";

// Link undangan grup WhatsApp — isi URL grup di sini bila sudah tersedia.
const WHATSAPP_GROUP_URL = "";

function renderSocialModal(query = "") {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? FRIENDS.filter((f) => f.name.toLowerCase().includes(q) || f.activity.toLowerCase().includes(q))
    : FRIENDS;
  openModal(
    `Social • ${onlineCount} Online`,
    `
    <input id="social-search" class="mc-input" type="text" value="${query}" placeholder="Cari nama teman atau lokasi..." />
    <div class="rich-list" id="social-list">
      ${filtered
        .map(
          (f) => `
        <div class="friend-row">
          <div class="friend-left">
            <span class="status-dot ${f.status}"></span>
            <div>
              <div class="list-item-title">${f.name}</div>
              <div class="list-item-sub">${f.activity}${f.ping !== "-" ? ` • ${f.ping}` : ""}</div>
            </div>
          </div>
          ${
            f.status !== "offline"
              ? `<button class="toggle-btn friend-action" data-name="${f.name}" style="width:auto;padding:6px 10px;">Invite</button>`
              : `<span class="rich-time">Offline</span>`
          }
        </div>
      `,
        )
        .join("")}
    </div>
    `,
  );
  const searchInput = document.getElementById("social-search");
  if (searchInput) {
    searchInput.focus();
    searchInput.setSelectionRange(searchInput.value.length, searchInput.value.length);
    searchInput.addEventListener("input", (e) => renderSocialModal(e.target.value));
  }
  modalBody.querySelectorAll(".friend-action").forEach((btn) => {
    btn.addEventListener("click", () => {
      playClick(540);
      showToast(`Undangan party dikirim ke ${btn.dataset.name}!`);
    });
  });
}

const waGroupModal = document.getElementById("wa-group-modal");
const waCancelBtn = document.getElementById("wa-cancel-btn");
const waJoinBtn = document.getElementById("wa-join-btn");

function openWaGroupModal() {
  if (!waGroupModal) return;
  playClick(460);
  waGroupModal.hidden = false;
}

function closeWaGroupModal() {
  if (!waGroupModal) return;
  playClick(340);
  waGroupModal.hidden = true;
}

document.getElementById("btn-social").addEventListener("click", openWaGroupModal);
if (waCancelBtn) waCancelBtn.addEventListener("click", closeWaGroupModal);
if (waGroupModal) {
  waGroupModal.addEventListener("click", (e) => {
    if (e.target === waGroupModal) closeWaGroupModal();
  });
}
if (waJoinBtn) {
  waJoinBtn.addEventListener("click", () => {
    playClick(540);
    if (WHATSAPP_GROUP_URL && WHATSAPP_GROUP_URL.trim()) {
      window.open(WHATSAPP_GROUP_URL.trim(), "_blank", "noopener,noreferrer");
    } else {
      showToast("Link grup WhatsApp belum diisi.");
    }
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && waGroupModal && !waGroupModal.hidden) {
    closeWaGroupModal();
  }
});

// ============================================================
// Page Visibility API — Inactivity Overlay Modal
// ============================================================
const inactivityModal = document.getElementById("inactivity-modal");
window.__wakandaInactive = false;

function showInactivityModal() {
  window.__wakandaInactive = true;
  if (inactivityModal) inactivityModal.classList.add("open");
}

function hideInactivityModal() {
  window.__wakandaInactive = false;
  if (inactivityModal) inactivityModal.classList.remove("open");
  playClick(460);
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    showInactivityModal();
  }
});

if (inactivityModal) {
  inactivityModal.addEventListener("click", hideInactivityModal);
}

// Keyboard shortcuts: Escape closes overlays / resets category focus
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (window.__wakandaInactive) hideInactivityModal();
    else if (modalBackdrop.classList.contains("open")) closeModal();
    else if (dressingDrawer.classList.contains("open")) closeDressingRoom();
    else if (camState.lockedId) {
      camState.lockedId = null;
      camState.hoveredId = null;
      syncPathUI("portrait");
      showToast("Kamera kembali ke karakter.");
    }
  }
});


// ============================================================
// Ambient Camp Audio Toggle (Web Audio API procedural)
// ============================================================
const ambientBtn = document.getElementById("btn-ambient");
if (ambientBtn) {
  ambientBtn.addEventListener("click", () => {
    const on = toggleAmbientAudio();
    ambientBtn.classList.toggle("ambient-active", on);
    ambientBtn.setAttribute("aria-pressed", String(on));
    playClick(on ? 580 : 340);
    showToast(on ? "Ambient api & angin malam aktif." : "Ambient dinonaktifkan.");
  });
}

// ============================================================
// 1-Click Server IP Widget (auto-hides inside close-up section)
// ============================================================
const serverIpWidget = document.getElementById("server-ip-widget");
const copyIpBtn = document.getElementById("btn-copy-ip");
if (copyIpBtn) {
  copyIpBtn.addEventListener("click", () => {
    const ip = "wakandasmp.xyz";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ip).then(
        () => showToast(`IP disalin: ${ip}`),
        () => showToast(`Salin manual: ${ip}`),
      );
    } else {
      showToast(`Salin manual: ${ip}`);
    }
    playClick(620);
  });
}
function syncIpWidgetScroll() {
  if (!serverIpWidget) return;
  const closeEnd = getCloseUpScrollEnd();
  const sp = Math.min(1, Math.max(0, window.scrollY / closeEnd));
  serverIpWidget.classList.toggle("is-hidden", sp > 0.25);
}
window.addEventListener("scroll", syncIpWidgetScroll, { passive: true });
syncIpWidgetScroll();

// ============================================================
// Keyboard Shortcuts inside Close-Up Section (1-4 & Esc)
// ============================================================
const KEY_MAP = { "1": "ranks", "2": "keys", "3": "tent", "4": "about" };
document.addEventListener("keydown", (e) => {
  if (window.__wakandaLoading || window.__wakandaInactive) return;
  const tag = (e.target && e.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (modalBackdrop.classList.contains("open")) return;
  if (dressingDrawer.classList.contains("open")) return;


  if (!pathUiFlags.interactive) return;

  if (KEY_MAP[e.key]) {
    const targetId = KEY_MAP[e.key];
    if (targetId === "about") {
      scrollToAboutSection();
      playClick(520);
      return;
    }
    camState.hoveredId = null;
    camState.lockedId = targetId;
    syncPathUI(targetId);
    playClick(520);
  } else if (e.key === "Escape") {
    camState.hoveredId = null;
    camState.lockedId = null;
    syncPathUI("portrait");
    playClick(360);
  }
});

// ============================================================
// About Section Actions (Copy IP & Back to Top)
// ============================================================
const aboutCopyBtn = document.getElementById("btn-about-copy-ip");
if (aboutCopyBtn) {
  aboutCopyBtn.addEventListener("click", () => {
    const ip = "wakandasmp.xyz";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ip).then(
        () => showToast(`IP disalin: ${ip}`),
        () => showToast(`Salin manual: ${ip}`),
      );
    } else {
      showToast(`Salin manual: ${ip}`);
    }
    playClick(620);
  });
}
const aboutTopBtn = document.getElementById("btn-about-top");
if (aboutTopBtn) {
  aboutTopBtn.addEventListener("click", () => {
    playClick(420);
    closeAboutSection(true);
  });
}

// ============================================================
// 3D Character Accessory Customizer (Demo Panel)
// ============================================================
const customizerPanel = document.getElementById("customizer-panel");
const openCustomizerBtn = document.getElementById("btn-open-customizer");
const closeCustomizerBtn = document.getElementById("close-customizer");
const accResetBtn = document.getElementById("btn-acc-reset");
const accToggles = Array.from(document.querySelectorAll(".acc-toggle"));

function syncAccButtons() {
  const acc = playerState.accessories;
  accToggles.forEach((btn) => {
    const slot = btn.dataset.slot;
    const val = btn.dataset.val;
    if (slot === "head") {
      btn.classList.toggle("active", acc.head === val);
    } else if (slot === "back") {
      btn.classList.toggle("active", acc.back === val);
    } else if (slot === "fx") {
      btn.classList.toggle("active", Boolean(acc[val]));
    }
  });
}

if (openCustomizerBtn && customizerPanel) {
  openCustomizerBtn.addEventListener("click", () => {
    playClick(540);
    customizerPanel.classList.add("open");
    syncAccButtons();
    showToast("Demo kustomisasi 3D aktif — putar karakter untuk melihat.");
  });
}
if (closeCustomizerBtn && customizerPanel) {
  closeCustomizerBtn.addEventListener("click", () => {
    playClick(340);
    customizerPanel.classList.remove("open");
  });
}
accToggles.forEach((btn) => {
  btn.addEventListener("click", () => {
    const slot = btn.dataset.slot;
    const val = btn.dataset.val;
    const acc = playerState.accessories;
    if (!slot || !val || !acc) return;
    if (slot === "head") {
      acc.head = acc.head === val ? "none" : val;
    } else if (slot === "back") {
      acc.back = acc.back === val ? "none" : val;
    } else if (slot === "fx") {
      acc[val] = !acc[val];
    }
    applyAccessoryVisibility();
    syncAccButtons();
    playClick(600);
  });
});
if (accResetBtn) {
  accResetBtn.addEventListener("click", () => {
    playerState.accessories.head = "santaHat";
    playerState.accessories.back = "none";
    playerState.accessories.haloRing = false;
    playerState.accessories.sparkleAura = false;
    applyAccessoryVisibility();
    syncAccButtons();
    playClick(420);
    showToast("Aksesoris dikembalikan ke default.");
  });
}
