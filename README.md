# Semasa Villa - Luxury Architectural Retreat

Semasa Villa adalah aplikasi web interaktif 3D yang menyajikan pengalaman eksplorasi sinematik dari sebuah villa mewah berarsitektur surealisme. Proyek ini dibangun menggunakan **HTML**, **CSS (Vanilla CSS)**, **JavaScript (ES Modules)**, dan **Three.js** yang dibundel dengan **Vite**.

## Fitur Utama

1. **Perjalanan Interaktif 3D (Scroll-Driven Animation)**:
   - Pergerakan kamera meluncur di sepanjang jalur spline (`CatmullRomCurve3`) yang halus seiring pengguna menggulir halaman.
   - 6 zona eksplorasi unik: **Gate (Pintu Masuk)**, **Pavilion (Paviliun Utama)**, **Horizon (Kolam Renang Infinity)**, **Springs (Pemandian Air Panas Basalt)**, **Zenith (Observatorium Langit)**, dan **Inquiry (Reservasi)**.

2. **Perubahan Lingkungan Dinamis (Dynamic Day/Night Cycle)**:
   - Warna langit, intensitas kabut (`FogExp2`), warna matahari, dan pencahayaan berubah secara bertahap berdasarkan posisi scroll untuk merepresentasikan transisi waktu (Fajar -> Siang -> Senja -> Malam -> Senja Redup).

3. **Hotspot Interaktif 3D**:
   - Titik-titik interaktif yang memancar (`pulsing halo`) di lingkungan 3D.
   - Pengguna dapat mengarahkan kursor (`raycasting` menggunakan mouse) dan mengeklik hotspot untuk memunculkan modal detail dengan informasi arsitektural dan gambar visual yang menawan.

4. **Efek Atmosferik**:
   - Sistem partikel debu halus yang bersinar redup (`dust particles`) dan kelopak bunga yang berguguran (`falling cherry blossoms / petals`) memberikan nuansa yang hidup dan imersif.
   - Goyangan daun palem (`foliage sway`) yang dipengaruhi oleh hembusan angin prosedural.

5. **Audio Latar Belakang (Soundscape)**:
   - Musik ambient yang menenangkan untuk meningkatkan imersi, dilengkapi visualisasi equalizer dinamis yang dapat diaktifkan/dinonaktifkan oleh pengguna.

6. **Formulir Reservasi Interaktif**:
   - Halaman reservasi terintegrasi di akhir perjalanan dengan validasi data masukan dan konfirmasi transmisi visual yang mewah.

## Teknologi yang Digunakan

*   **Vite**: Alat bundel generasi berikutnya yang super cepat.
*   **Three.js**: Pustaka 3D JavaScript utama untuk merender scene WebGL, pencahayaan, material, dan efek bayangan.
*   **Vanilla CSS**: Desain UI premium menggunakan efek glassmorphism, tipografi modern, dan animasi mikro responsif.

## Cara Menjalankan Proyek Secara Lokal

1.  **Kloning Repositori**:
    ```bash
    git clone https://github.com/cupiz/SemasaWeb.git
    cd SemasaWeb
    ```

2.  **Instal Dependensi**:
    Pastikan Anda telah menginstal [Node.js](https://nodejs.org/). Jalankan perintah berikut di terminal:
    ```bash
    npm install
    ```

3.  **Jalankan Server Pengembangan**:
    Untuk melihat proyek secara lokal dengan reload otomatis:
    ```bash
    npm run dev
    ```
    Buka tautan lokal yang muncul (biasanya `http://localhost:5173`) di peramban Anda.

4.  **Bangun untuk Produksi**:
    Untuk mengompilasi dan mengoptimalkan aset untuk deployment:
    ```bash
    npm run build
    ```
    Hasil kompilasi akan berada di folder `dist/`.

## Struktur Direktori

```text
├── public/               # Aset statis (audio ambient, ikon, favicon)
├── src/
│   ├── assets/           # Gambar dan aset internal
│   ├── main.js           # Logika interaksi DOM, event listener scroll, audio, dan form
│   ├── scene.js          # Pengaturan utama Three.js (kamera, pencahayaan, objek 3D, animasi)
│   └── style.css         # Desain UI, layouting, tipografi, dan tema Glassmorphism
├── index.html            # Halaman HTML utama
├── package.json          # Manajemen dependensi dan script npm
└── README.md             # Dokumentasi proyek (file ini)
```

---
Dibuat dengan ✦ oleh [cupiz](https://github.com/cupiz)
