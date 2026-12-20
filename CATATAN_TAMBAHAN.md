# Catatan tambahan (tempel SETELAH prompt utama dari Dila)

## Data yang sudah disiapkan
Folder `data/` sudah berisi tiga file dengan nama persis seperti di prompt:
- `flores_timur_raw.tif` (Int16, EPSG:4326, 2488 x 2098, NoData 32767, elevasi -9 sampai 1701 mdpl)
- `flores_timur_rendered.png` (2488 x 2098, extent penuh, sama dengan raw)
- `flores_timur_kelas.geojson` (59 poligon; properti `kelas` 1-5 dan `elevasi_maks` = elevasi tertinggi di dalam poligon itu)
Jangan ubah, ganti nama, atau buat ulang file di folder `data/`.

## Kebutuhan teknis
1. Pin versi library di CDN (jangan `latest`): MapLibre GL JS versi 4 ke atas (`setSky` butuh versi baru) dan geotiff.js versi stabil terbaru. Pakai CSS MapLibre dengan versi yang sama.
2. Baca raster dengan geotiff.js; nilai 32767 dan nilai di luar extent diperlakukan sebagai laut.
3. Kelas elevasi memakai batas atas `<=`: 50, 200, 500, 1000. Ini sama dengan klasifikasi di QGIS, jadi warna popup harus cocok dengan warna overlay.

## Perhatikan di mode 3D
Terrain DEM dan fill-extrusion dinyalakan bersamaan. Di MapLibre, extrusion ikut menempel di permukaan terrain, jadi tinggi bisa terhitung dua kali (tinggi terrain + tinggi extrusion). Setelah selesai, uji di browser. Kalau tampilannya terlalu tinggi atau berantakan, pilih salah satu cara ini dan jelaskan di ringkasan akhir:
- skala tinggi extrusion dikecilkan, atau
- extrusion dinyalakan hanya saat terrain mati.
Jangan menghapus fitur terrain atau extrusion tanpa memberi tahu.

## Pengujian sebelum selesai
Jalankan lewat server lokal, lalu cek:
- Klik puncak Lewotobi (sekitar -8.554, 122.782) memberi elevasi mendekati 1.701 mdpl.
- Klik di laut memunculkan pesan "Di luar daratan Flores Timur...".
- Mode 2D dan 3D bisa bolak-balik tanpa error di console.
- Overlay PNG pas dengan garis pantai OpenStreetMap.
