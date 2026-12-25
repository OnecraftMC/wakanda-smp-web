import THREE from "./three.js";

export const camState = {
  hoveredId: null,
  lockedId: null,
  currentPos: new THREE.Vector3(0.0, 1.55, 5.2),
  currentTarget: new THREE.Vector3(0.18, 1.15, 0.0),
  desiredPos: new THREE.Vector3(0.0, 1.55, 5.2),
  desiredTarget: new THREE.Vector3(0.18, 1.15, 0.0),
  lastUiId: null,
};

export function getActiveCamId(scrollProgress) {
  if (scrollProgress < 0.56) return "portrait";
  return camState.hoveredId || camState.lockedId || "portrait";
}

const pathUiEl = document.getElementById("path-ui");
const pathBadgeEl = document.getElementById("path-cam-badge");
const pathHeadingBox = document.getElementById("path-heading-box");
const pathHeadingMain = document.getElementById("path-heading-main");
const pathSubEl = document.getElementById("path-sub");
const pathActionsEl = document.getElementById("path-actions");
const pathCards = Array.from(document.querySelectorAll(".path-card"));
