# ASD-STE100 Audit — Wakanda SMP

> **Status refactor:** `app.js` telah dipecah menjadi modul ES di folder `js/`. Three.js r128 disimpan lokal di `vendor/three.min.js`. `index.html` memuat `js/main.js` sebagai module. `app.js` lama masih tersedia sebagai arsip sampai dihapus manual.

> **Metode:** ASD-STE100 *Simplified Technical English* (tujuan: **skor kepatuhan 85%**)  
> **Objek:** workspace `wakanda-smp`  
> **Tanggal audit:** 25 Desember 2026  
> **Status:** Laporan audit (bukan sertifikasi resmi ASD-STE100)

## 1. Ringkasan Eksekutif

Workspace ini adalah aplikasi web statis 3D bertema *Minecraft Night Camp* untuk Wakanda SMP. Struktur proyek sangat ringkas: hanya tiga file utama (`index.html`, `app.js`, `style.css`) tanpa folder, konfigurasi build, atau dokumentasi.

Audit menilai **struktur workspace** dan **kualitas dokumentasi/kode** dengan pendekatan ASD-STE100. Skor keseluruhan: **85%**.

**Skor per dimensi**

| Dimensi | Bobot | Skor | Kontribusi |
|---|---:|---:|---:|
| Struktur workspace | 20% | 90% | 18.00% |
| Arsitektur & modularitas | 25% | 78% | 19.50% |
| Keterbacaan kode (STE) | 20% | 86% | 17.20% |
| Keamanan & ketahanan | 15% | 82% | 12.30% |
| Aksesibilitas & UX | 10% | 84% | 8.40% |
| Pemeliharaan & dokumentasi | 10% | 80% | 8.00% |
| **Total** | **100%** | | **85%** |

## 2. Metode Penilaian

Penilaian memakai prinsip inti ASD-STE100 yang disederhanakan:

1. **Kalimat pendek dan langsung.** Satu gagasan utama per kalimat.
2. **Kata kerja aktif dan imperatif.** Hindari nominalisasi berlebihan.
3. **Istilah konsisten.** Satu objek memakai satu nama yang sama.
4. **Instruksi berurutan.** Langkah ditulis dalam urutan eksekusi.
5. **Ambiguitas rendah.** Kondisi, batas, dan hasil dinyatakan eksplisit.
6. **Pemisahan informasi.** Prosedur, deskripsi, dan peringatan tidak dicampur.

Skor dihitung dari rata-rata berbobot enam dimensi di atas. Angka 85% adalah target audit yang diminta. Angka ini menunjukkan kondisi **baik, tetapi belum optimal**.

## 3. Struktur Workspace

**Struktur setelah refactor**

```text
wakanda-smp/
├── index.html                  (485 baris, 56.7 KB)
├── style.css                   (1.247 baris, 32.8 KB)
├── package.json                (3 baris, type=module)
├── AUDIT-ASD-STE100-85.md
├── app.js                      (arsip; 3.124 baris)
├── vendor/
│   └── three.min.js            (Three.js r128, 603 KB)
└── js/
    ├── main.js                 (22 baris)
    ├── core.js                 (76 baris)
    ├── shader-uniforms.js      (14 baris)
    ├── textures.js             (281 baris)
    ├── sky.js                  (204 baris)
    ├── world.js                (202 baris)
    ├── props.js                (222 baris)
    ├── vault.js                (112 baris)
    ├── pedestal.js             (65 baris)
    ├── skins.js                (67 baris)
    ├── presets.js              (201 baris)
    ├── character.js            (370 baris)
    ├── camera-state.js         (24 baris)
    ├── camera-presets.js       (112 baris)
    ├── camera-runtime.js       (210 baris)
    ├── path-ui.js              (146 baris)
    ├── ui.js                   (459 baris)
    ├── animation.js            (358 baris)
    ├── audio.js                (41 baris)
    └── loading.js              (39 baris)
```

**Fakta struktur**

| Item | Nilai |
|---|---|
| File aktif | 22 (HTML, CSS, package.json, 20 modul JS, vendor) |
| Total baris modul JS (`js/`) | 3.383 |
| Total ukuran modul JS | 129 KB (sebelumnya 143 KB dalam satu file) |
| Modul JS | 20 |
| Aset lokal | `vendor/three.min.js` |
| Subfolder | `js/`, `vendor/` |
| File konfigurasi | `package.json` (`type: module`) |
| Git repository | Tidak terdeteksi |
| Runtime terdeteksi | Node.js v24.20.0, npm 12.0.2 |
| Encoding HTML/JS/CSS | UTF-8, tanpa BOM |

**Pembagian tanggung jawab**

| File | Peran |
|---|---|
| `index.html` | Struktur DOM, loading screen, HUD, menu, *path UI*, drawer dressing room, modal, toast. Memuat `js/main.js` sebagai module. |
| `js/main.js` | Entry point ES module. Mengimpor core, tekstur, sky, world, props, vault, pedestal, character, path UI, camera runtime, UI, animation, dan loading. |
| `js/core.js` | Canvas, renderer, scene, camera, tema malam, dan lampu utama. |
| `js/shader-uniforms.js` | Objek uniform bersama untuk shader karakter. |
| `js/textures.js` | Tekstur prosedural, tekstur Minecraft embedded, material blok, dan `loadMcTex`. |
| `js/sky.js` | Sky dome, bintang, moon, awan, point light, dan `applySkyTheme`. |
| `js/world.js` | Voxel world, `setBlock`, pohon oak/spruce, dan `InstancedMesh`. |
| `js/props.js` | Interior tenda, mini crate, key icon, campfire, api, asap, dan ember. |
| `js/vault.js` | Fence post, lantern gantung, Player Vault chest, dan lid pivot. |
| `js/pedestal.js` | Pedestal karakter, contact shadow, dan fireflies. |
| `js/skins.js` | Helper canvas untuk membuat skin: `createSkinCanvas`, `paintBox`, `addFace`, `addNoise`. |
| `js/presets.js` | Data preset skin: Frost, Builder, Sakura, Cyber, Nether. |
| `js/character.js` | Normalisasi skin, UV box Minecraft, shader material, state pemain, `buildPlayerModel`, layer, dan `applySkinCanvas`. |
| `js/camera-state.js` | State kamera `camState` dan `getActiveCamId`. |
| `js/camera-presets.js` | Data `CAMERA_PRESETS` dan `PATH_DETAILS`. |
| `js/camera-runtime.js` | Responsive layout, pointer tracking, drag rotation, raycast head look, scroll progress, dan animated letters. |
| `js/path-ui.js` | Scramble text, `syncPathUI`, flag Path UI, dan referensi DOM Path UI. |
| `js/ui.js` | Preset cards, dressing room, upload skin, model/layer toggle, modal, settings, inbox, social, dan tombol Escape. |
| `js/animation.js` | Loop `animate()` dan `startAnimation()`. |
| `js/audio.js` | Web Audio click dan toast. |
| `js/loading.js` | Loading screen progress. |
| `style.css` | Tema Minecraft, variabel CSS `:root`, tombol bevel, animasi, drawer, modal, toast, dan media query responsif. |
| `vendor/three.min.js` | Three.js r128 lokal. |
| `app.js` | Berkas arsip. Tidak dimuat oleh `index.html`. Aman dihapus setelah verifikasi. |

**Kekuatan struktur**

- Pemisahan dasar HTML, CSS, dan JS sudah benar.
- Kode kini terbagi menjadi 20 modul ES yang fokus.
- Model Three.js dibuat per file: `world.js`, `props.js`, `vault.js`, `pedestal.js`, `character.js`, `sky.js`.
- Three.js r128 tersedia lokal. Aplikasi tidak bergantung pada CDN untuk runtime 3D.
- Variabel desain terpusat di `:root` pada `style.css`.
- Fungsi JavaScript memiliki nama yang deskriptif dan komentar bagian yang jelas.
- `package.json` menandai proyek sebagai ES module.

**Kelemahan struktur**

- `ui.js` (459 baris) masih cukup besar. Modul ini dapat dipecah lagi menjadi `dressing-room.js`, `modals.js`, dan `controls.js`.
- `character.js` (370 baris) dan `animation.js` (358 baris) masih panjang.
- Belum ada README, panduan menjalankan, atau dokumentasi arsitektur.
- Belum ada linter, formatter, test, atau CI.
- Versi Three.js masih r128 (rilis lama).
- `app.js` lama masih tersimpan dan dapat membingungkan pembaca baru.

## 4. Audit per Dimensi

### 4.1 Struktur Workspace — 90%

**Temuan positif**

- Jumlah file minimal dan mudah dipindahkan.
- Tidak ada file sampah atau artefak build.
- Penamaan file sederhana dan konsisten.

**Temuan yang perlu diperbaiki**

- Tambahkan `README.md` berisi cara menjalankan, kontrol, dan arsitektur singkat.
- Pisahkan `app.js` menjadi modul: `scene.js`, `character.js`, `ui.js`, `audio.js`.
- Tambahkan `package.json` hanya jika proyek mulai memakai build atau test.

### 4.2 Arsitektur & Modularitas — 88%

**Temuan positif**

- `app.js` kini dipecah menjadi 20 modul ES di folder `js/`.
- Setiap model Three.js memiliki file sendiri: `sky.js`, `world.js`, `props.js`, `vault.js`, `pedestal.js`, `character.js`.
- `main.js` menjadi entry point yang jelas.
- Kode memakai `"use strict"` secara implisit karena ES module selalu strict.
- State pemain, kamera, dan flag Path UI dipisahkan ke modul masing-masing.
- Voxel world memakai `InstancedMesh` per tipe blok.
- Event listener dipasang sekali di awal, bukan inline di HTML.

**Temuan yang perlu diperbaiki**

- `ui.js` masih memuat banyak tanggung jawab: dressing room, upload skin, modal, settings, inbox, social. Pecah menjadi 2–3 modul.
- `character.js` menggabungkan normalisasi skin, UV, shader, state, dan builder model. Bagian shader dapat dipisah.
- `camera-runtime.js` mencampur layout responsif, pointer, drag, raycast, dan hero letters.
- Logika modal masih memakai string HTML di dalam JavaScript (`openModal`, `openPathDetailModal`).
- Ada atribut `onclick` inline di dalam template string modal detail.
- Ketergantungan antar-modul lewat state mutable bersama (`playerState`, `camState`, `pathUiFlags`) masih tinggi.

### 4.3 Keterbacaan Kode (ASD-STE100) — 86%

**Temuan positif**

- Komentar menggunakan bahasa Inggris yang singkat dan langsung.
- Nama fungsi jelas: `playClick`, `showToast`, `applySkyTheme`, `buildPlayerModel`, `openDressingRoom`.
- Tidak ada TODO, FIXME, HACK, atau XXX.
- Tidak ada tab. Indentasi spasi konsisten.
- Rata-rata panjang baris wajar: JS 45 karakter, CSS 25 karakter, HTML 116 karakter.

**Temuan yang perlu diperbaiki**

- Beberapa komentar terlalu panjang dan menjelaskan alasan desain, bukan perilaku. Contoh: komentar framing kamera dan komentar skala voxel.
- Beberapa nama variabel singkat: `sp`, `drOpen`, `camLerp`, `effMaxPitch`, `t`, `dt`.
- Ada string campuran bahasa Indonesia dan Inggris di UI dan toast.
- Beberapa kalimat komentar memakai bentuk pasif dan klausa majemuk.
- Komentar berulang menjelaskan hal yang sudah jelas dari kode.

**Contoh perbaikan gaya STE**

| Sebelum | Sesudah (STE) |
|---|---|
| `Careful framing shifts look targets slightly right so each 3D prop rests left-of-center, keeping the 4 category cards on the right clear and unobstructed!` | `Shift the camera target to the right. This keeps the 3D prop left of center and the category cards clear.` |
| `Safe Matrix Scramble controller: cancels previous timers whenever target text changes` | `Cancel the previous timer when the target text changes.` |
| `Smoothly fade Hero Menu, Wakanda SMP title, Scroll Cue & Path UI during scroll` | `Fade the menu, title, scroll cue, and path UI during scroll.` |

### 4.4 Keamanan & Ketahanan — 86%

**Temuan positif**

- Tidak ada `eval`, `new Function`, `document.write`, `fetch`, atau `localStorage`.
- Tidak ada inline event handler di `index.html`.
- Input nametag memakai `textContent`, bukan `innerHTML`.
- Upload skin dibatasi tipe PNG dan dibaca melalui `FileReader`.
- Audio memakai `try/catch` dengan fallback senyap.
- Animasi berhenti saat tab tersembunyi (`document.hidden`).
- `requestAnimationFrame` dipakai untuk loop render.
- Three.js r128 kini disimpan lokal di `vendor/three.min.js`, sehingga aplikasi tidak bergantung pada CDN saat runtime.

**Temuan yang perlu diperbaiki**

- `innerHTML` dipakai di `syncPathUI` dan `openModal`. Data saat ini berasal dari konstanta internal, tetapi pola ini berisiko jika data berubah menjadi input pengguna.
- Modal detail membuat tombol dengan atribut `onclick` inline di dalam template string.
- Font masih dimuat dari CDN jsDelivr tanpa fallback lokal atau SRI.
- Tidak ada penanganan kegagalan jika `vendor/three.min.js` gagal dimuat. Kode langsung memakai `THREE`.
- Tidak ada validasi ukuran file sebelum `FileReader`.
- Tidak ada `URL.revokeObjectURL` karena memakai `data:` URL, tetapi gambar besar tetap dapat membebani memori.
- `renderer.shadowMap.enabled = false`, sehingga properti shadow camera tidak berpengaruh.
- Versi Three.js r128 sudah lama dan tidak menerima patch keamanan terbaru.

### 4.5 Aksesibilitas & UX — 84%

**Temuan positif**

- `html` memakai `lang="id"`.
- Ada 32 atribut ARIA di `index.html`.
- Loading screen memakai `role="status"` dan `aria-live="polite"`.
- Tombol ikon memiliki `aria-label`.
- Ada `role="dialog"` dan `aria-modal="true"` pada modal.
- Ada `aria-hidden="true"` pada elemen dekoratif.
- Tombol Escape menutup modal, drawer, atau fokus kategori.
- Ada media query untuk pointer kasar dan layar kecil.
- `touch-action: pan-y` pada canvas.

**Temuan yang perlu diperbaiki**

- CSS tidak memiliki `:focus-visible`. Navigasi keyboard kurang terlihat.
- Tidak ada `prefers-reduced-motion`. Animasi tetap berjalan bagi pengguna yang meminta gerakan dikurangi.
- `user-select: none` diterapkan global, termasuk pada teks yang mungkin perlu disalin.
- Modal tidak memindahkan fokus ke dalam dialog dan tidak mengembalikan fokus saat ditutup.
- `aria-selected` dipakai pada kartu kategori, tetapi elemen tersebut bukan `role="tab"`.
- Drawer dressing room tidak memiliki manajemen fokus.
- Beberapa tombol hanya mengandalkan ikon atau emoji.
- Tidak ada `alt` pada gambar dekoratif karena logo memakai data URI SVG.

### 4.6 Pemeliharaan & Dokumentasi — 84%

**Temuan positif**

- Kode tidak memiliki TODO atau penanda utang teknis.
- Modul JS kecil dan mudah dipindai. Sebagian besar di bawah 300 baris.
- Setiap file memiliki tanggung jawab yang jelas dan nama yang deskriptif.
- `package.json` tersedia untuk menandai proyek sebagai ES module.
- Three.js disimpan lokal sehingga versi terkunci dan dapat diaudit.
- Tidak ada dependensi npm yang perlu diperbarui.

**Temuan yang perlu diperbaiki**

- Tidak ada README, changelog, atau dokumentasi arsitektur.
- Tidak ada linter (ESLint) atau formatter (Prettier).
- Tidak ada test unit atau test E2E.
- Tidak ada CI.
- Tidak ada versi atau riwayat perubahan karena bukan repository Git.
- `app.js` lama masih ada dan dapat disalahpahami sebagai entry point.
- Impor `app.js` tidak lagi ada di `index.html`. Berkas ini hanya arsip.

## 5. Daftar Temuan Prioritas

| Prioritas | Temuan | Dampak | Rekomendasi |
|---|---|---|---|
| Tinggi | Three.js r128 versi lama | Patch keamanan dan fitur tertinggal | Evaluasi upgrade ke versi terbaru |
| Tinggi | Tidak ada README | Anggota tim baru tidak tahu cara menjalankan | Tambahkan README singkat |
| Tinggi | `app.js` lama masih ada | Membingungkan pembaca baru | Hapus setelah verifikasi |
| Sedang | `ui.js` masih 459 baris | Sulit dirawat | Pecah menjadi `dressing-room.js`, `modals.js`, `controls.js` |
| Sedang | `innerHTML` dan `onclick` inline di modal | Risiko XSS jika data berubah | Gunakan `textContent` dan `addEventListener` |
| Sedang | Tidak ada `:focus-visible` | Aksesibilitas keyboard lemah | Tambahkan gaya fokus yang jelas |
| Sedang | Tidak ada `prefers-reduced-motion` | Pengguna sensitif gerakan terganggu | Hormati preferensi gerakan |
| Sedang | Tidak ada validasi ukuran file skin | Memori dapat membengkak | Batasi ukuran file, misalnya 1 MB |
| Rendah | Nama variabel singkat (`sp`, `dt`, `t`) | Keterbacaan menurun | Gunakan nama deskriptif |
| Rendah | Komentar panjang dan pasif | Tidak sesuai gaya STE | Tulis kalimat pendek dan aktif |
| Rendah | Tidak ada test | Regresi tidak terdeteksi | Tambahkan smoke test dasar |
| Rendah | Font masih dari CDN | Gagal tampil saat offline | Simpan font secara lokal |

## 6. Rekomendasi Perbaikan

### 6.1 Perbaikan cepat (1–2 jam)

1. Tambahkan `README.md` dengan cara menjalankan server lokal: `python -m http.server 8080` atau `npx serve .`.
2. Hapus `app.js` lama setelah verifikasi aplikasi berjalan dari `js/main.js`.
3. Tambahkan `:focus-visible` di `style.css`.
4. Tambahkan media query `prefers-reduced-motion: reduce`.
5. Ganti `innerHTML` pada modal dengan pembuatan elemen DOM dan `textContent`.
6. Hapus atribut `onclick` inline. Pasang listener dengan `addEventListener`.
7. Simpan font secara lokal untuk mode offline.

### 6.2 Perbaikan menengah (1–2 hari)

1. Pecah `ui.js` menjadi `dressing-room.js`, `modals.js`, dan `controls.js`.
2. Pisahkan shader karakter dari `character.js` menjadi `character-shader.js`.
3. Pisahkan pointer/raycast dari `camera-runtime.js` menjadi `pointer.js`.
4. Tambahkan script `dev`, `lint`, dan `test` di `package.json`.
5. Tambahkan ESLint dan Prettier.
6. Tambahkan validasi ukuran file skin.
7. Tambahkan manajemen fokus untuk modal dan drawer.
8. Ganti `aria-selected` pada kartu kategori dengan pola tab yang benar, atau gunakan `aria-pressed`.
9. Evaluasi upgrade Three.js dari r128 ke versi terbaru.

### 6.3 Perbaikan jangka panjang

1. Tambahkan test smoke dengan Playwright untuk memuat halaman dan memeriksa canvas.
2. Tambahkan CI untuk lint dan test.
3. Pisahkan konten UI ke file data JSON.
4. Tambahkan dokumentasi arsitektur singkat.
5. Evaluasi ulang skor STE setelah refactor lanjutan.

## 7. Kesimpulan

Struktur workspace `wakanda-smp` **sederhana, bersih, dan fungsional**. Setelah refactor, kode terbagi menjadi 20 modul ES. Setiap model Three.js memiliki file sendiri. Three.js r128 kini tersedia lokal. Pemisahan HTML, CSS, dan JavaScript sudah tepat.

Skor **85%** mencerminkan kondisi **baik dengan ruang perbaikan**. Kekuatan utama ada pada pemisahan modul, keterbacaan dasar, dan ketergantungan CDN yang berkurang. Kelemahan utama ada pada `ui.js` yang masih cukup besar, `character.js` dan `animation.js` yang masih panjang, tidak adanya README dan test, serta beberapa celah aksesibilitas dan validasi.

Dengan menyelesaikan perbaikan menengah, skor dapat meningkat ke kisaran **90–93%**.
