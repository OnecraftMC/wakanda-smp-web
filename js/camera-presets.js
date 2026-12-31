import THREE from "./three.js";

export const CAMERA_PRESETS = {
  portrait: {
    id: "portrait",
    badge: "",
    badgeClass: "",
    accent: "#4ee6c8",
    titleMain: "CHOOSE",
    titleAccent: "YOUR PATH.",
    sub: "Jelajahi fitur Wakanda SMP",
    pos: new THREE.Vector3(0.0, 1.58, 5.2),
    target: new THREE.Vector3(-0.08, 1.18, -0.6),
    parallaxPos: 0.28,
    parallaxLook: 0.12,
  },
  ranks: {
    id: "ranks",
    badge: "",
    badgeClass: "",
    accent: "#ff9c42",
    titleMain: "RANKS",
    titleAccent: "CAMPFIRE.",
    sub: "Dapatkan prefix eksklusif, kuota sethome tambahan, dan benefit survival di Wakanda SMP.",
    pos: new THREE.Vector3(-0.45, 1.24, 0.85),
    target: new THREE.Vector3(-1.0, 0.62, -1.65),
    parallaxPos: 0.18,
    parallaxLook: 0.06,
  },
  keys: {
    id: "keys",
    badge: "",
    badgeClass: "",
    accent: "#63d9ff",
    titleMain: "WAKANDA",
    titleAccent: "CRATE.",
    sub: "Crate Wakanda SMP, uji keberuntunganmu disini!",
    pos: new THREE.Vector3(0.86, 1.18, 1.22),
    target: new THREE.Vector3(1.58, 0.44, -0.78),
    parallaxPos: 0.14,
    parallaxLook: 0.05,
  },
  tent: {
    id: "tent",
    badge: "",
    badgeClass: "",
    accent: "#e9c46a",
    titleMain: "GALERI",
    titleAccent: "TENDA.",
    sub: "Klik Lihat Detail untuk fokus ke painting 2x1 asli Minecraft di dalam tenda.",
    pos: new THREE.Vector3(-0.35, 1.54, -5.05),
    target: new THREE.Vector3(-2.46, 1.48, -6.55),
    parallaxPos: 0.14,
    parallaxLook: 0.05,
  },
};

export const PATH_DETAILS = {
  ranks: {
    title: "Ranks — Wakanda SMP",
    desc: "Prefix eksklusif di chat dan tablist, batas /sethome lebih banyak, akses warna nick, dan benefit harian di server.",
    items: [
      "Ketua RT hingga President (permanen)",
      "Kuota claim, sethome, PV, dan AH meningkat",
      "Pembelian langsung via WhatsApp",
    ],
  },
  keys: {
    title: "Crate",
    desc: "Uji keberuntunganmu dengan membuka Crate di dalam server.",
    items: [
      "Hadiah gear dan item langka",
      "Bonus key dan bundle komunitas",
    ],
  },
  tent: {
    title: "Galeri Painting Tenda",
    desc: "Koleksi painting 2x1 asli Minecraft yang dipajang di dinding belakang tenda.",
    items: [
      "5 varian painting klasik 32x16",
      "Gunakan tombol panah saat mode fokus",
    ],
  },
};
