import THREE from "./three.js";

export const charShaderUniforms = {
  uMap: { value: null },
  uTime: { value: 0 },
  uShaderStrength: { value: 1.0 },
  uRimIntensity: { value: 0.25 },
  uFirePos: { value: new THREE.Vector3(-1.0, 0.95, -1.5) },
  uSunDir: { value: new THREE.Vector3(-0.78, 0.25, 0.56).normalize() },
  uKeyDir: { value: new THREE.Vector3(-0.48, 0.62, 0.72).normalize() },
  uRimWarm: { value: new THREE.Color(0xff8e2b) },
  uRimCool: { value: new THREE.Color(0x120c08) },
  uAmbientTint: { value: new THREE.Color(0x05070d) },
};
