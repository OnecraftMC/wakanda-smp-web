const THREE = globalThis.THREE;

if (!THREE) {
  throw new Error(
    "Three.js global tidak ditemukan. Pastikan vendor/three.min.js dimuat sebelum js/main.js."
  );
}

export default THREE;
