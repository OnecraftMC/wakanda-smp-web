import THREE from "./three.js";
import { scene, camera, renderer } from "./core.js";
import { camState, getActiveCamId } from "./camera-state.js";
import { CAMERA_PRESETS } from "./camera-presets.js";
import { pathUiFlags, resetCloseUpState, syncPathUI, scrambleHeadingLines, pathUiEl, pathHeadingMain, updateScrollTracker } from "./path-ui.js";
import { getRawScrollProgress, getAboutParallaxProgress, computePreciseHeadAngles, isDragging, pointerNDC, smoothPointer, playerBasePos, scrollState } from "./camera-runtime.js";
import { charShaderUniforms, shaderState, playerRoot, playerScale, frostBreathPuffs, frostBreathGroup, frostBreathGeo, frostBreathMat } from "./character.js";
import { playerState } from "./character.js";
import { parts } from "./character.js";
import { sunHaloUniforms, cloudGroup, campfireLight, lanternLight, tentLight, vaultLight } from "./sky.js";
import { campfireFireTex } from "./textures.js";
import { flames, smokePuffs, smokeGeo, embers, christmasBulbs } from "./props.js";
import { updateCraftingTableOverlay } from "./crafting-table-ui.js";
import { vaultLidPivot, vaultCoreMat } from "./vault.js";
import { pedestalGroup, contactShadow, snowGeo, snowMat, snowCount, fireflySeeds, snowPoints } from "./pedestal.js";
import { dressingDrawer, menuColumn, nametagEl, modalBackdrop, liteModeState } from "./ui.js";

export const clock = new THREE.Clock();
// Cached DOM references for 60 FPS two-way parallax
const sceneCanvasEl = document.getElementById("scene-canvas");
const trackerEl = document.getElementById("closeup-scroll-tracker");
const aboutSectionEl = document.getElementById("about-section");
const aboutBgImgEl = document.querySelector(".about-bg-img");
const aboutBandEl = document.querySelector(".about-parallax-band");
const aboutLeftEl = document.querySelector(".about-left");
const aboutRightEl = document.querySelector(".about-right");
export const tagWorldPos = new THREE.Vector3();
export let vaultLidAngle = 0;
export let sceneAnimTime = 0;

export function animate() {
  requestAnimationFrame(animate);
  if (document.hidden || window.__wakandaInactive) {
    clock.getDelta();
    return;
  }
  const rawDt = Math.min(clock.getDelta(), 0.05);
  const modalOpen = modalBackdrop.classList.contains("open");
  if (modalOpen) {
    if (charShaderUniforms) {
      charShaderUniforms.uShaderStrength.value +=
        ((shaderState.enabled ? 1.0 : 0.0) -
          charShaderUniforms.uShaderStrength.value) *
        Math.min(1, rawDt * 8);
      charShaderUniforms.uRimIntensity.value =
        shaderState.rimIntensity;
    }
    if (playerState.animation === "spin") {
      playerState.targetRotationY += rawDt * 1.1;
    }
    playerState.rotationY +=
      (playerState.targetRotationY - playerState.rotationY) * 0.12;
    playerRoot.rotation.y = playerState.rotationY;
    renderer.render(scene, camera);
    return;
  }
  const dt = rawDt;
  sceneAnimTime += dt;
  const t = sceneAnimTime;

  // Smooth scroll progression (0 = Hero Camp view, 1 = Choose Your Path close-up)
  const rawScroll = getRawScrollProgress();
  const rawChanged = Math.abs(rawScroll - scrollState.prevRaw) > 0.0004;
  scrollState.prevRaw = rawScroll;
  if (rawChanged) {
    pathUiFlags.lastRawScrollChangeMs = performance.now();
  }
  scrollState.smooth += (rawScroll - scrollState.smooth) * Math.min(1, dt * 6.5);
  const sp = scrollState.smooth;
  const isScrollingNow =
    performance.now() - pathUiFlags.lastRawScrollChangeMs < 200 && sp > 0.01;

  const drOpen = dressingDrawer.classList.contains("open");
  const closeEndPx = (typeof window.__wakandaGetCloseEnd === "function") ? window.__wakandaGetCloseEnd() : 0;
  if (closeEndPx > 0 && !pathUiFlags.allowAboutScroll && window.scrollY > closeEndPx) {
    window.scrollTo({ top: closeEndPx, behavior: "auto" });
  } else if (closeEndPx > 0 && pathUiFlags.allowAboutScroll && window.scrollY < closeEndPx - 24) {
    pathUiFlags.allowAboutScroll = false;
  }
  const aboutP = getAboutParallaxProgress();
  const basePathAlpha = THREE.MathUtils.clamp((sp - 0.68) / 0.28, 0, 1);
  const aboutFade = 1 - THREE.MathUtils.clamp(aboutP * 2.2, 0, 1);
  pathUiFlags.alpha = basePathAlpha * aboutFade;
  pathUiFlags.interactive = pathUiFlags.alpha > 0.45 && aboutP < 0.08 && !drOpen;

  // Track Hero -> Close-Up entry so residual wheel momentum never skips portrait
  const inCloseUpNow = rawScroll >= 0.86 && aboutP < 0.08;
  if (inCloseUpNow && !pathUiFlags.wasInCloseUp && rawScroll < 0.999) {
    pathUiFlags.closeUpEntryLockUntil = performance.now() + 480;
  }
  pathUiFlags.wasInCloseUp = inCloseUpNow;

  // Dynamic tapered (/\) About section reveal + two-way parallax
  if (!liteModeState.enabled && aboutP > 0) {
    const inv = 1 - aboutP;
    const taperDrop = (inv * 22).toFixed(2);
    const sideInset = (inv * 9).toFixed(2);
    const upperShift = -(aboutP * 14).toFixed(2);
    const upperScale = (1 + aboutP * 0.045).toFixed(4);
    const bgScale = (1.08 - aboutP * 0.08).toFixed(4);
    const bgShift = (inv * 5.5).toFixed(2);
    if (aboutSectionEl) {
      aboutSectionEl.style.clipPath = `polygon(${sideInset}% ${taperDrop}%, 50% 0%, ${(100 - Number(sideInset)).toFixed(2)}% ${taperDrop}%, 100% 100%, 0% 100%)`;
    }
    if (aboutBgImgEl) {
      aboutBgImgEl.style.transform = `translate3d(0, ${bgShift}%, 0) scale(${bgScale})`;
    }
    if (sceneCanvasEl) {
      sceneCanvasEl.style.transform = `translate3d(0, ${upperShift}vh, 0) scale(${upperScale})`;
    }
    if (pathUiEl) {
      pathUiEl.style.transform = `translate3d(0, ${-(aboutP * 150).toFixed(1)}px, 0)`;
    }
    if (trackerEl) {
      trackerEl.style.transform = `translate3d(0, calc(-50% - ${(aboutP * 110).toFixed(1)}px), 0)`;
    }
    if (aboutBandEl) aboutBandEl.style.transform = `translate3d(0, ${(inv * 34).toFixed(1)}px, 0)`;
    if (aboutLeftEl) aboutLeftEl.style.transform = `translate3d(0, ${(inv * 56).toFixed(1)}px, 0)`;
    if (aboutRightEl) aboutRightEl.style.transform = `translate3d(0, ${(inv * 86).toFixed(1)}px, 0)`;
  } else {
    if (aboutSectionEl) aboutSectionEl.style.clipPath = "";
    if (aboutBgImgEl) aboutBgImgEl.style.transform = "";
    if (sceneCanvasEl) sceneCanvasEl.style.transform = "";
    if (pathUiEl) pathUiEl.style.transform = "";
    if (trackerEl) trackerEl.style.transform = "";
    if (aboutBandEl) aboutBandEl.style.transform = "";
    if (aboutLeftEl) aboutLeftEl.style.transform = "";
    if (aboutRightEl) aboutRightEl.style.transform = "";
  }

  // Immediately reset close-up step to portrait (0) when rawScroll drops back toward Hero
  if (rawScroll < 0.5 || sp < 0.45) {
    resetCloseUpState();
  } else if (!pathUiFlags.interactive && camState.hoveredId) {
    camState.hoveredId = null;
  }

  // Determine active close-up camera preset & synchronize HUD from single source of truth
  const activeCamId = getActiveCamId(sp);
  syncPathUI(activeCamId);

  pathHeadingMain.classList.toggle("fx-neon", sp > 0.01);
  pathHeadingMain.classList.toggle("fx-scrolling", isScrollingNow);
  pathHeadingMain.classList.toggle(
    "fx-portrait",
    (activeCamId === "portrait" || activeCamId === "about") && sp >= 0.5,
  );
  if (
    isScrollingNow &&
    pathUiFlags.alpha > 0.1 &&
    t - scrollState.lastScramble > 0.25
  ) {
    scrollState.lastScramble = t;
    const preset =
      CAMERA_PRESETS[activeCamId] || CAMERA_PRESETS.portrait;
    scrambleHeadingLines(preset, 420);
  }

  // Update custom GLSL shader uniforms smoothly
  if (charShaderUniforms) {
    charShaderUniforms.uTime.value = t;
    const targetStrength = shaderState.enabled ? 1.0 : 0.0;
    charShaderUniforms.uShaderStrength.value +=
      (targetStrength - charShaderUniforms.uShaderStrength.value) *
      Math.min(1, dt * 8);
    charShaderUniforms.uRimIntensity.value = shaderState.rimIntensity;
  }
  if (sunHaloUniforms) {
    sunHaloUniforms.uTime.value = t;
  }

  // Smooth pointer lerp for gentle parallax
  smoothPointer.x += (pointerNDC.x - smoothPointer.x) * 0.06;
  smoothPointer.y += (pointerNDC.y - smoothPointer.y) * 0.06;

  const activePreset =
    CAMERA_PRESETS[activeCamId] || CAMERA_PRESETS.portrait;
  camState.desiredPos.copy(activePreset.pos);
  camState.desiredPos.x += smoothPointer.x * activePreset.parallaxPos;
  camState.desiredPos.y +=
    smoothPointer.y * (activePreset.parallaxPos * 0.55);

  camState.desiredTarget.copy(activePreset.target);
  camState.desiredTarget.x +=
    smoothPointer.x * activePreset.parallaxLook;
  camState.desiredTarget.y +=
    smoothPointer.y * (activePreset.parallaxLook * 0.55);

  if (window.__wakandaDiveTarget) {
    camState.desiredPos.copy(window.__wakandaDiveTarget.pos);
    camState.desiredTarget.copy(window.__wakandaDiveTarget.target);
  } else if (camera.aspect < 1.0 && sp > 0.35) {
    // Portrait mobile framing: pull camera back so Santa hat, face, and props stay clear above bottom UI
    const isPortraitClose = activeCamId === "portrait";
    camState.desiredPos.z += isPortraitClose ? 1.35 : 0.95;
    camState.desiredPos.y += 0.12;
    camState.desiredTarget.y -= isPortraitClose ? 0.28 : 0.16;
  }

  const camLerp = 1 - Math.exp((window.__wakandaDiveTarget ? -7.2 : -4.6) * dt);
  camState.currentPos.lerp(camState.desiredPos, camLerp);
  camState.currentTarget.lerp(camState.desiredTarget, camLerp);

  camera.position.copy(camState.currentPos);
  camera.lookAt(camState.currentTarget);

  // Animate Campfire sprite strip (8 frames stacked vertically), light flicker, embers & smoke
  const fireFrame = Math.floor(t * 10) % 8;
  campfireFireTex.offset.y = 1 - (fireFrame + 1) / 8;
  campfireLight.intensity =
    3.4 + Math.sin(t * 11) * 0.42 + Math.cos(t * 17.5) * 0.24;
  flames.forEach((f) => {
    f.scale.y = 0.94 + Math.sin(t * 9 + f.userData.phase) * 0.1;
  });
  const smokePosAttr = smokeGeo.attributes.position;
  const smokeFrameAttr = smokeGeo.attributes.aFrame;
  const smokeSizeAttr = smokeGeo.attributes.aSize;
  const smokeAlphaAttr = smokeGeo.attributes.aAlpha;
  for (let i = 0; i < smokePuffs.length; i++) {
    const s = smokePuffs[i];
    s.y += s.speed * dt;
    if (s.y > 4.2) s.y = 0.95;
    const life = Math.max(0, Math.min(1, (s.y - 0.95) / 3.25));
    const swayX = s.baseX + Math.sin(t * 0.9 + s.phase) * 0.16;
    const swayZ = s.baseZ + Math.cos(t * 0.65 + s.phase) * 0.08;
    smokePosAttr.setXYZ(i, swayX, s.y, swayZ);
    smokeFrameAttr.setX(i, Math.min(11, Math.floor(life * 12)));
    smokeSizeAttr.setX(i, 0.55 + life * 0.42);
    smokeAlphaAttr.setX(i, (1.0 - life * 0.72) * 0.85);
  }
  smokePosAttr.needsUpdate = true;
  smokeFrameAttr.needsUpdate = true;
  smokeSizeAttr.needsUpdate = true;
  smokeAlphaAttr.needsUpdate = true;
  if (!liteModeState.enabled) embers.forEach((em) => {
    em.position.y += em.userData.speed * dt;
    const swirl = em.userData.ang + t * 1.4;
    em.position.x = Math.cos(swirl) * em.userData.radius;
    em.position.z = Math.sin(swirl) * em.userData.radius;
    if (em.position.y > 2.25) {
      em.position.y = 0.45 + Math.random() * 0.2;
    }
  });
  lanternLight.intensity = 1.8 + Math.sin(t * 4.5) * 0.22;
  tentLight.intensity =
    1.7 + Math.sin(t * 3.8) * 0.18 + Math.cos(t * 7.2) * 0.08;

  // Subtle Christmas fairy lights & ornament twinkle
  if (!liteModeState.enabled) {
    for (let i = 0; i < christmasBulbs.length; i++) {
      const b = christmasBulbs[i];
      const pulse = 0.68 + 0.32 * Math.sin(t * 3.1 + b.userData.phase);
      b.material.color.setHex(b.userData.baseColor).multiplyScalar(pulse);
    }
  }

  // Animate Crate chest lid opening smoothly when focused on Crate
  const targetLidAngle = activeCamId === "keys" ? -0.98 : 0.0;
  vaultLidAngle +=
    (targetLidAngle - vaultLidAngle) * (1 - Math.exp(-5.0 * dt));
  vaultLidPivot.rotation.x = vaultLidAngle;
  const lidOpenNorm = Math.min(1, Math.abs(vaultLidAngle) / 0.98);
  vaultLight.intensity = 0;
  vaultCoreMat.opacity = 0.25 + lidOpenNorm * 0.65;
  updateCraftingTableOverlay(dt, activeCamId);

  // Drift clouds gently across the night sky
  cloudGroup.children.forEach((c, idx) => {
    c.position.x += (0.18 + (idx % 3) * 0.05) * dt;
    if (c.position.x > 80) c.position.x = -80;
  });

  // Animate volumetric frost breath smoke (hidden in Lite Mode)
  if (frostBreathGroup) {
    frostBreathGroup.visible = !liteModeState.enabled;
    if (!liteModeState.enabled) {
      frostBreathMat.uniforms.uTime.value = t;
      const posArr = frostBreathGeo.attributes.position.array;
      const sizeArr = frostBreathGeo.attributes.aSize.array;
      const alphaArr = frostBreathGeo.attributes.aAlpha.array;
      // Exhale rhythm: gentle breath out for ~55% of each 3.6s cycle
      const breathRate = 0.28;
      for (let i = 0; i < frostBreathPuffs.length; i++) {
        const p = frostBreathPuffs[i];
        const phase = (t * breathRate + p.offset * 0.42) % 1;
        if (phase > 0.62) {
          alphaArr[i] = 0;
          continue;
        }
        const u = phase / 0.62;
        const swirl = Math.sin(t * 1.8 + i * 1.3) * 0.48 * u;
        posArr[i * 3] = p.spreadX * (0.35 + u * 1.55) + swirl;
        posArr[i * 3 + 1] = p.spreadY * u + u * 1.15;
        posArr[i * 3 + 2] = u * 6.2 * p.drift;
        sizeArr[i] = 0.36 + u * 0.92;
        alphaArr[i] = Math.sin(u * Math.PI) * (0.28 - u * 0.08);
      }
      frostBreathGeo.attributes.position.needsUpdate = true;
      frostBreathGeo.attributes.aSize.needsUpdate = true;
      frostBreathGeo.attributes.aAlpha.needsUpdate = true;
    }
  }

  // Gently bob glowing fireflies through the forest camp
  if (playerState.showSnow && !liteModeState.enabled) {
    const posArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const sd = fireflySeeds[i];
      posArr[i * 3] = sd.bx + Math.sin(t * sd.speed * 0.55 + sd.phase) * 0.55;
      posArr[i * 3 + 1] -= (0.42 + sd.speed * 0.38) * dt;
      if (posArr[i * 3 + 1] < 0.05) posArr[i * 3 + 1] = 4.8 + (i % 5) * 0.18;
      posArr[i * 3 + 2] = sd.bz + Math.cos(t * sd.speed * 0.45 + sd.phase * 1.2) * 0.35;
    }
    snowGeo.attributes.position.needsUpdate = true;
    snowMat.opacity = 0.78;
  }

  // Smoothly fade Hero Menu, Wakanda SMP title, Scroll Cue & Path UI during scroll
  const menuAlpha = drOpen ? 0 : 1 - THREE.MathUtils.clamp(sp / 0.25, 0, 1);
  menuColumn.style.opacity = menuAlpha;
  menuColumn.style.pointerEvents =
    !drOpen && menuAlpha > 0.2 ? "auto" : "none";
  const wakandaTitleEl = document.getElementById("wakanda-title");
  wakandaTitleEl.style.opacity = menuAlpha;
  wakandaTitleEl.style.pointerEvents =
    !drOpen && menuAlpha > 0.2 ? "auto" : "none";

  const scrollCueEl = document.getElementById("btn-scroll-cue");
  scrollCueEl.style.opacity = drOpen
    ? 0
    : Math.max(0, 1 - sp * 4.5);
  scrollCueEl.style.pointerEvents =
    !drOpen && sp < 0.1 ? "auto" : "none";

  pathUiEl.style.opacity = pathUiFlags.alpha;
  pathUiEl.classList.toggle("active", pathUiFlags.interactive);
  updateScrollTracker(sp, activeCamId);

  // Choreographed 3D Character Scroll Path (Hero side -> leaping 360 spin -> close-up portrait)
  const moveT = THREE.MathUtils.smoothstep(sp, 0.0, 1.0);
  const heroX = playerBasePos.x;
  const heroZ = playerBasePos.z;
  const portX = window.innerWidth < 720 ? 0.0 : 0.04;
  const portZ = window.innerWidth < 720 ? 2.75 : 3.05;
  const leapArc = Math.sin(moveT * Math.PI) * 0.52;
  const scrollSpinAngle = moveT * Math.PI * 2;
  const portY = -0.34;

  playerRoot.position.x = THREE.MathUtils.lerp(heroX, portX, moveT);
  playerRoot.position.z = THREE.MathUtils.lerp(heroZ, portZ, moveT);
  playerRoot.position.y =
    THREE.MathUtils.lerp(0.0, portY, moveT) + leapArc;

  pedestalGroup.position.x = playerRoot.position.x;
  pedestalGroup.position.z = playerRoot.position.z;
  const shadowScale = THREE.MathUtils.clamp(
    1 - leapArc * 0.45,
    0.65,
    1.0,
  );
  contactShadow.scale.setScalar(shadowScale);
  contactShadow.material.opacity = THREE.MathUtils.clamp(
    (1 - moveT) * (1 - leapArc * 0.7),
    0,
    1,
  );

  // Character rotation (hero yaw smoothly aligns to camera + dramatic scroll 360 spin)
  if (playerState.animation === "spin" && !isDragging) {
    playerState.targetRotationY += dt * 1.1;
  }
  playerState.rotationY +=
    (playerState.targetRotationY - playerState.rotationY) * 0.12;
  const baseYaw = THREE.MathUtils.lerp(
    playerState.rotationY,
    0.0,
    moveT,
  );
  playerRoot.rotation.y = baseYaw + scrollSpinAngle;

  // Character limb animations + airborne leap tuck when jumping into portrait
  const {
    headPivot,
    rightArmPivot,
    leftArmPivot,
    rightLegPivot,
    leftLegPivot,
  } = parts;
  if (headPivot) {
    const leapSwing = Math.sin(moveT * Math.PI);
    const headDamp = 1 - Math.exp(-7.5 * dt);

    if (
      playerState.animation === "idle" ||
      playerState.animation === "spin"
    ) {
      const breathe = Math.sin(t * 2.2) * 0.04;
      const isClosePortrait =
        (activeCamId === "portrait" || activeCamId === "about") && sp > 0.85;
      const targetLook = computePreciseHeadAngles(
        isClosePortrait ? 0.62 : 0.58,
        isClosePortrait ? 0.30 : 0.28,
      );
      headPivot.rotation.y +=
        (targetLook.yaw * (1 - leapSwing) - headPivot.rotation.y) *
        headDamp;
      headPivot.rotation.x +=
        (targetLook.pitch * (1 - leapSwing) - headPivot.rotation.x) *
        headDamp;
      rightArmPivot.rotation.x =
        Math.sin(t * 2.0) * 0.05 - leapSwing * 0.85;
      leftArmPivot.rotation.x =
        -Math.sin(t * 2.0) * 0.05 + leapSwing * 0.65;
      rightArmPivot.rotation.z = 0.04 + breathe + leapSwing * 0.22;
      leftArmPivot.rotation.z = -0.04 - breathe - leapSwing * 0.22;
      rightLegPivot.rotation.x = leapSwing * 0.45;
      leftLegPivot.rotation.x = -leapSwing * 0.35;
    } else if (playerState.animation === "walk") {
      const w = Math.sin(t * 6.5);
      headPivot.rotation.y += (0 - headPivot.rotation.y) * headDamp;
      headPivot.rotation.x +=
        (Math.sin(t * 13) * 0.03 - headPivot.rotation.x) * headDamp;
      rightArmPivot.rotation.x = w * 0.72;
      leftArmPivot.rotation.x = -w * 0.72;
      rightLegPivot.rotation.x = -w * 0.75;
      leftLegPivot.rotation.x = w * 0.75;
      rightArmPivot.rotation.z = 0.04;
      leftArmPivot.rotation.z = -0.04;
    } else if (playerState.animation === "wave") {
      const waveLook = computePreciseHeadAngles(0.55, 0.26);
      headPivot.rotation.y +=
        (waveLook.yaw - headPivot.rotation.y) * headDamp;
      headPivot.rotation.x +=
        (waveLook.pitch - headPivot.rotation.x) * headDamp;
      leftArmPivot.rotation.x = -2.45;
      leftArmPivot.rotation.z = -0.35 - Math.sin(t * 10) * 0.28;
      rightArmPivot.rotation.x = Math.sin(t * 2.0) * 0.04;
      rightArmPivot.rotation.z = 0.06;
      rightLegPivot.rotation.x = 0;
      leftLegPivot.rotation.x = 0;
    } else if (playerState.animation === "pose") {
      headPivot.rotation.y += (-0.12 - headPivot.rotation.y) * headDamp;
      headPivot.rotation.x += (-0.06 - headPivot.rotation.x) * headDamp;
      rightArmPivot.rotation.x = -0.45;
      rightArmPivot.rotation.z = 0.28;
      leftArmPivot.rotation.x = -0.95;
      leftArmPivot.rotation.z = -0.22;
      rightLegPivot.rotation.x = -0.18;
      leftLegPivot.rotation.x = 0.22;
    }
  }

  renderer.render(scene, camera);

  // Project floating nametag above character head & fade out smoothly during close-up
  tagWorldPos.set(
    playerRoot.position.x,
    playerRoot.position.y + 34.8 * playerScale,
    playerRoot.position.z,
  );
  tagWorldPos.project(camera);
  const nx = (tagWorldPos.x * 0.5 + 0.5) * window.innerWidth;
  const ny = (-tagWorldPos.y * 0.5 + 0.5) * window.innerHeight;
  nametagEl.style.left = `${nx}px`;
  nametagEl.style.top = `${ny}px`;
  const hideTagForCloseUp =
    tagWorldPos.z >= 1 ||
    drOpen ||
    sp > 0.38 ||
    activeCamId !== "portrait";
  nametagEl.style.opacity = hideTagForCloseUp ? "0" : "1";
}

// Start animation loop strictly after window onload event
export function startAnimation() {
  animate();
}
if (document.readyState === "complete") {
  startAnimation();
} else {
  window.addEventListener("load", startAnimation);
}
