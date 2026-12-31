import "./burn-transition.js";
import { renderer, scene, camera } from "./core.js";
import "./textures.js";
import "./shader-uniforms.js";
import "./sky.js";
import "./world.js";
import "./props.js";
import "./tent-painting.js";
import "./vault.js";
import "./pedestal.js";
import "./character.js";
import "./path-ui.js";
import "./camera-runtime.js";
import "./ui.js";
import "./model-outline.js";
import { startAnimation } from "./animation.js";
import { initLoadingScreen } from "./loading.js";

if (document.readyState === "complete") {
  startAnimation();
} else {
  window.addEventListener("load", startAnimation);
}

initLoadingScreen();
