# Kalimantan River Rush — PWA v1.0

Game perahu sungai bertema Kalimantan dengan tiga rute: Mahakam, Kapuas, dan Kahayan.

## Jalankan lokal
Buka folder ini melalui server statis (service worker tidak aktif dari `file://`).
Contoh:
- GitHub: upload seluruh isi folder ke repository, aktifkan **Settings → Pages → Deploy from branch → main / root**.
- Lokal: `python -m http.server 8000`, lalu buka `http://localhost:8000`.

## Instal di Android
1. Buka URL GitHub Pages di Chrome.
2. Putar perangkat ke landscape.
3. Menu Chrome → **Install app** / **Tambahkan ke layar utama**.
4. Jalankan dari ikon River Rush.

## Kontrol
- Geser layar ke kiri/kanan untuk mengubah jalur.
- Tombol kiri/kanan di layar juga tersedia.
- Tombol pause di kanan atas.

## Catatan teknis v1.0
- PWA offline cache melalui service worker.
- Manifest meminta orientasi landscape; browser dapat membatasi penguncian orientasi sampai aplikasi dipasang/layar penuh.
- Render 3D WebGL prosedural tanpa dependensi eksternal. Aset tekstur dan audio original dibuat lokal.
- Pengaturan grafis/FPS adalah preset dan target pembatasan render; kualitas detail akan terus ditingkatkan pada versi berikutnya.
- Untuk performa HP, mulai dari preset Medium atau Low.

## Struktur
- `index.html`, `style.css`, `game.js`
- `manifest.webmanifest`, `sw.js`
- `assets/textures/` — tekstur permukaan
- `assets/audio/` — ambience dan efek suara
- `assets/icons/` — ikon instalasi PWA
