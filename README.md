# SPK Prioritas Mitigasi Tanah Longsor — Kabupaten Flores Timur

Website Sistem Pendukung Keputusan (SPK) berbasis peta interaktif untuk memvisualisasikan **Indeks Bahaya Tanah Longsor (BNPB 2021)** dan **Kelas Elevasi (DEMNAS)** guna menentukan prioritas tindak lanjut mitigasi di Kabupaten Flores Timur.

Dibangun menggunakan HTML, CSS, dan JavaScript murni (tanpa framework build dan tanpa backend) dengan **MapLibre GL JS**, **geotiff.js**, dan **Chart.js**.

## Daftar File Raster di Folder `data/`

1. `data/flores_timur_raw.tif` — Raster elevasi DEMNAS (`Int16`, `EPSG:4326`, `2488 × 2098` piksel, NoData `32767`).
2. `data/flores_timur_rendered.png` — Gambar RGBA hasil render elevasi untuk overlay peta.
3. `data/longsor_indeks_4326.tif` — Raster indeks bahaya tanah longsor BNPB 2021 (`Float32`, `EPSG:4326`, `2488 × 2098` piksel, NoData `-3.4028230607370965e+38`) yang sudah diselaraskan ke grid elevasi.

## Fitur Utama

- **Panel Analisis (Kiri):**
  - Ringkasan KPI (Luas Wilayah Ber-Data, % Bahaya Tinggi + Sangat Tinggi, Elevasi Maksimum).
  - Tab **Analisis**: distribusi luas dan persentase kelas bahaya & kelas elevasi, serta grafik perbandingan **Bahaya × Elevasi** (Chart.js).
  - Tab **Prioritas**: 5 kategori prioritas tindak lanjut (*Pantau rutin*, *Pantau berkala*, *Perlu perhatian*, *Prioritas tinggi*, *Prioritas utama*) beserta luas dan persentase.
  - Tab **Metode & Data**: spesifikasi sumber data, klasifikasi interval sama, dan keterbatasan analisis.
- **Sidebar Kontrol Peta & Legenda (Kanan):**
  - **Daftar Layer**: checkbox aktif/nonaktif dan slider transparansi (0–100%) untuk layer Indeks Bahaya Longsor dan Kelas Elevasi.
  - **Peta Dasar**: pilihan **Jalan** (OpenStreetMap) dan **Satelit** (Esri World Imagery).
  - **Legenda Bahaya** & **Legenda Elevasi** dua kolom.
  - Dapat diciutkan/dibuka (pada tampilan HP tertutup secara default dan dibuka melalui tombol **Kontrol Peta**).
- **Popup Informasi Lokasi:**
  - Klik titik mana saja pada peta untuk melihat koordinat (5 desimal), nilai & kategori indeks bahaya, elevasi (mdpl) & kelasnya, label prioritas, rekomendasi tindak lanjut, serta catatan kehati-hatian.
  - Lokasi di laut atau area NoData ditampilkan sebagai data tidak tersedia (tidak diasumsikan aman).

## Cara Menjalankan Secara Lokal

Karena browser memblokir `fetch()` pada protokol `file://`, jalankan melalui server lokal di folder project:

- **VS Code Live Server:** Klik kanan `index.html` → **Open with Live Server**.
- **Node.js:** Jalankan `npx serve -l 8000` lalu buka `http://localhost:8000`.
