import THREE from "./three.js";
import { canvas, camera, renderer, isMobileDevice } from "./core.js";
import { camState } from "./camera-state.js";
import { pedestalGroup } from "./pedestal.js";
import { playerState, parts, playerRoot } from "./character.js";
import { playClick } from "./audio.js";

export const playerBasePos = { x: 1.32, z: 0.55 };
export function updateResponsiveLayout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.25 : 2),
  );
  renderer.setSize(w, h);

  const isNarrow = w < 640;
  const px = isNarrow ? 0.72 : w < 960 ? 1.05 : 1.32;
  const pz = isNarrow ? 0.35 : 0.55;
  playerBasePos.x = px;
  playerBasePos.z = pz;
  pedestalGroup.position.set(px, 0.0, pz);
}
window.addEventListener("resize", updateResponsiveLayout);
updateResponsiveLayout();

// Mouse / touch tracking for head look & drag-to-rotate
export let isDragging = false;
let lastX = 0;
export let pointerNDC = { x: 0, y: 0 };
export let smoothPointer = { x: 0, y: 0 };

function resetPointerAndHover() {
  pointerNDC.x = 0;
  pointerNDC.y = 0;
  camState.hoveredId = null;
}
window.addEventListener("pointerleave", resetPointerAndHover);
document.documentElement.addEventListener(
  "mouseleave",
  resetPointerAndHover,
);
window.addEventListener("blur", resetPointerAndHover);

canvas.addEventListener("pointerdown", (e) => {
  isDragging = true;
  lastX = e.clientX;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (_) {}
});
canvas.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  if (isDragging) {
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    playerState.targetRotationY += dx * 0.012;
  }
});
window.addEventListener("pointermove", (e) => {
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
});
window.addEventListener("pointerup", () => {
  isDragging = false;
});

// Stable raycasted head-look helper:
// Uses a fixed head center in playerRoot space & places lookPlane in front of the eyes
// so angles remain natural without snapping, diagonal roll illusion, or scarf clipping.
export const lookRaycaster = new THREE.Raycaster();
const eyeWorldVec = new THREE.Vector3();
const lookPlane = new THREE.Plane();
const lookPlaneOrigin = new THREE.Vector3();
const lookTargetWorld = new THREE.Vector3();
const lookDirLocal = new THREE.Vector3();
const camForward = new THREE.Vector3();
const lookPlaneNormal = new THREE.Vector3();
const invPlayerQuat = new THREE.Quaternion();
const lookPointerVec = new THREE.Vector2();

export function computePreciseHeadAngles(maxYaw = 0.62, maxPitch = 0.30) {
  if (!parts.headPivot) return { yaw: 0, pitch: 0 };

  // Fixed head center in playerRoot space (avoids feedback loop from headPivot rotation)
  eyeWorldVec.set(0, 28, 0);
  playerRoot.localToWorld(eyeWorldVec);

  // Place target plane strictly between character eyes and camera
  camera.getWorldDirection(camForward);
  const camDist = camera.position.distanceTo(eyeWorldVec);
  const lookDist = THREE.MathUtils.clamp(camDist * 0.45, 0.85, 2.8);
  lookPlaneNormal.copy(camForward).negate();
  lookPlaneOrigin
    .copy(eyeWorldVec)
    .addScaledVector(lookPlaneNormal, lookDist);
  lookPlane.setFromNormalAndCoplanarPoint(
    lookPlaneNormal,
    lookPlaneOrigin,
  );

  lookPointerVec.set(pointerNDC.x, pointerNDC.y);
  lookRaycaster.setFromCamera(lookPointerVec, camera);
  const hit = lookRaycaster.ray.intersectPlane(
    lookPlane,
    lookTargetWorld,
  );
  if (!hit) return { yaw: 0, pitch: 0 };

  lookDirLocal.copy(lookTargetWorld).sub(eyeWorldVec).normalize();
  playerRoot.getWorldQuaternion(invPlayerQuat);
  invPlayerQuat.invert();
  lookDirLocal.applyQuaternion(invPlayerQuat);

  // Prevent snapping behind character head
  if (lookDirLocal.z < 0.05) return { yaw: 0, pitch: 0 };

  const yaw = THREE.MathUtils.clamp(
    Math.atan2(lookDirLocal.x, Math.max(0.05, lookDirLocal.z)),
    -maxYaw,
    maxYaw,
  );

  // Attenuate vertical pitch near max yaw so the head stays upright and clears the scarf/shoulders
  const yawRatio = Math.abs(yaw) / Math.max(0.001, maxYaw);
  const effMaxPitch = maxPitch * (1 - 0.28 * yawRatio * yawRatio);
  const horizDist = Math.hypot(lookDirLocal.x, lookDirLocal.z);
  let pitch = -Math.atan2(lookDirLocal.y, Math.max(0.05, horizDist));
  // Slightly tighter downward clamp so chin does not clip into red scarf
  const downLimit = effMaxPitch * 0.82;
  pitch = THREE.MathUtils.clamp(pitch, -effMaxPitch, downLimit);

  return { yaw, pitch };
}

// Scroll progress helper driving smooth 3D character choreography
export const scrollState = { smooth: 0, lastScramble: 0, prevRaw: 0 };
export function getCloseUpScrollEnd() {
  const spacer = document.getElementById("scroll-spacer");
  if (!spacer) {
    return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }
  return Math.max(1, spacer.offsetHeight - window.innerHeight);
}

export function getRawScrollProgress() {
  const closeEnd = getCloseUpScrollEnd();
  return THREE.MathUtils.clamp(window.scrollY / closeEnd, 0, 1);
}

export function getAboutParallaxProgress() {
  const closeEnd = getCloseUpScrollEnd();
  return THREE.MathUtils.clamp((window.scrollY - closeEnd) / Math.max(1, window.innerHeight), 0, 1);
}

// Smooth scroll helper button at bottom of hero view
document
  .getElementById("btn-scroll-cue")
  .addEventListener("click", () => {
    playClick(500);
    window.scrollTo({ top: getCloseUpScrollEnd(), behavior: "smooth" });
  });

// Build Wakanda SMP animated letter spans (Northbound-style hover physics)
export const heroLetters = [];
export function populateWakandaRow(containerId, text, extraClass = "") {
  const row = document.getElementById(containerId);
  for (const ch of text) {
    if (ch === " ") {
      const sp = document.createElement("span");
      sp.className = "hero-space";
      row.appendChild(sp);
    } else {
      const span = document.createElement("span");
      span.className = `hero-letter ${extraClass}`.trim();
      span.textContent = ch;
      row.appendChild(span);
      heroLetters.push(span);
    }
  }
}
populateWakandaRow("wakanda-row-1", "WAKANDA");
populateWakandaRow("wakanda-row-2", "SMP SERVER", "smp-word");

window.addEventListener("pointermove", (e) => {
  const mx = e.clientX;
  const my = e.clientY;
  for (let i = 0; i < heroLetters.length; i++) {
    const el = heroLetters[i];
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = mx - cx;
    const dy = my - cy;
    const dist = Math.hypot(dx, dy);
    const radius = 120;
    if (dist < radius) {
      const strength = 1 - dist / radius;
      const lift = -strength * 14;
      const tilt =
        THREE.MathUtils.clamp(-dx * 0.08, -10, 10) * strength;
      const scale = 1 + strength * 0.16;
      el.style.transform = `translateY(${lift.toFixed(1)}px) rotate(${tilt.toFixed(1)}deg) scale(${scale.toFixed(2)})`;
      el.classList.toggle("lit", strength > 0.35);
    } else {
      el.style.transform = "";
      el.classList.remove("lit");
    }
  }
});

