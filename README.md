# Wakanda SMP — Web 3D Winter Christmas Edition

Aplikasi web statis 3D bertema **Minecraft Winter Christmas Night Camp** untuk Wakanda SMP. Dibangun dengan HTML, CSS, ES Module JavaScript, dan Three.js r128 lokal.

## Cara Menjalankan

Jalankan server HTTP lokal dari folder root proyek:

```bash
python3 -m http.server 8080
```

Atau gunakan Node.js:

```bash
npx serve .
```

Buka `http://localhost:8080` di browser modern.

## Struktur Folder

- `index.html` — Halaman utama 3D, menu, close-up section, dan modal.
- `play.html` — Halaman panduan bermain dan informasi koneksi server.
- `discord.html` — Halaman komunitas Discord.
- `marketplace.html` — Halaman katalog item dan peringkat.
- `style.css` — Gaya antarmuka, responsivitas, `:focus-visible`, dan `prefers-reduced-motion`.
- `vendor/three.min.js` — Runtime Three.js r128 lokal (tidak memerlukan CDN).
- `assets/default-skin.png` — Skin default karakter (64×64 PNG).
- `js/` — Modul ES terpisah untuk scene 3D (`core.js`, `sky.js`, `world.js`, `props.js`, `christmas-props.js`, `vault.js`, `pedestal.js`, `character.js`), UI (`ui.js`, `path-ui.js`, `burn-transition.js`), kontrol kamera, audio, dan animasi.

## Fitur Utama

- Environment musim dingin dengan langit malam, asap api unggun 2D (`big_smoke_0..11`), dan partikel salju turun.
- Aksesori topi Santa Claus 3D, pohon Natal berhias, kado, *wreath*, lampu *fairy lights*, 3 boneka salju di sisi kiri, dan 3D *Santa gnome*.
- **Lite Mode** di pengaturan untuk menyembunyikan objek jauh (`farWorldGroup`, `grassGroup`), partikel berat, dan kelap-kelip lampu.
- **Page Visibility API** untuk menghentikan render saat tab tidak aktif.
- Transisi halaman **Horizontal Organic Burn Mask** (`js/burn-transition.js`).
- Validasi upload skin PNG maksimal `1 MB`.
