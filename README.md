# BatikLens --- Wastra AI Studio

> Aplikasi pengenalan motif batik, pencarian kemiripan visual, dan
> eksplorasi budaya wastra Nusantara berbasis *Computer Vision*.

**BatikLens** merupakan aplikasi web *full-stack* yang menggabungkan
klasifikasi citra menggunakan *Convolutional Neural Network* (CNN)
berbasis **EfficientNet-B0** dan *Content-Based Image Retrieval* (CBIR).
Aplikasi ini dirancang untuk membantu pengguna mengenali motif batik
dari gambar, menemukan motif dengan pola visual serupa, serta
mempelajari informasi budaya yang berkaitan dengan setiap motif.

------------------------------------------------------------------------

## Daftar Isi

-   [Latar Belakang](#latar-belakang)
-   [Fitur Utama](#fitur-utama)
-   [Arsitektur Sistem](#arsitektur-sistem)
-   [Cakupan Kelas Motif](#cakupan-kelas-motif)
-   [Struktur Direktori](#struktur-direktori)
-   [Tech Stack](#tech-stack)
-   [Prasyarat](#prasyarat)
-   [Instalasi dan Menjalankan
    Aplikasi](#instalasi-dan-menjalankan-aplikasi)
-   [Pengujian dan Build Produksi](#pengujian-dan-build-produksi)
-   [Evaluasi Model](#evaluasi-model)
-   [Lisensi](#lisensi)

------------------------------------------------------------------------

## Latar Belakang

Indonesia memiliki kekayaan motif batik dengan karakteristik visual,
filosofi, dan asal daerah yang beragam. Sebagian motif memiliki pola
atau ornamen yang tampak mirip sehingga tidak selalu mudah dibedakan,
terutama oleh orang yang belum mengenal ragam batik Nusantara.

BatikLens dikembangkan untuk menghubungkan pelestarian budaya dengan
pemanfaatan teknologi kecerdasan buatan melalui tiga tujuan utama:

1.  **Identifikasi motif:** membantu pengguna mengenali motif batik
    berdasarkan gambar yang diunggah atau diambil menggunakan kamera.
2.  **Pencarian kemiripan visual:** memberikan rekomendasi motif yang
    memiliki karakteristik visual serupa, bukan hanya menampilkan satu
    hasil klasifikasi.
3.  **Edukasi budaya:** menyediakan informasi mengenai filosofi,
    karakteristik, dan daerah asal motif agar pengguna dapat mengenal
    batik secara lebih mendalam.

## Fitur Utama

### 1. Studio Pemindaian (`/studio`)

-   Mengunggah gambar melalui pemilihan berkas atau *drag-and-drop*.
-   Mengambil gambar secara langsung menggunakan kamera perangkat.
-   Memotong gambar dengan rasio `1:1` untuk memusatkan area motif yang
    akan dianalisis.
-   Menampilkan panduan pengambilan gambar agar pola batik terlihat
    lebih jelas.

### 2. Hasil Analisis (`/hasil`)

-   Menampilkan prediksi kelas motif beserta *confidence score*.
-   Menampilkan hingga lima rekomendasi motif berdasarkan kemiripan
    visual.
-   Menggunakan *feature embedding* dari CNN dan perhitungan *Cosine
    Similarity* untuk pencarian kemiripan.
-   Menyajikan informasi budaya terkait motif yang teridentifikasi.

### 3. Katalog Motif (`/katalog`)

-   Menjelajahi koleksi motif batik yang tersedia.
-   Mencari motif berdasarkan nama atau informasi yang ditampilkan.
-   Melihat gambar, daerah asal, kategori, dan ringkasan filosofi motif.
-   Menyimpan motif pilihan ke daftar favorit.

### 4. Komparasi Motif (`/bandingkan`)

-   Memilih dua motif untuk dibandingkan.
-   Melihat perbedaan karakteristik visual, kategori, daerah asal, dan
    filosofi secara berdampingan.

### 5. Riwayat dan Favorit (`/riwayat`, `/favorit`)

-   Melihat kembali riwayat pemindaian.
-   Menyimpan dan mengelola motif favorit.
-   Mengakses kembali informasi motif yang pernah dipelajari.

### 6. Informasi Sistem dan Admin (`/tentang`, `/admin`)

-   Menampilkan informasi mengenai aplikasi dan alur kerja sistem.
-   Menyediakan informasi teknis terkait model dan dataset.
-   Menyediakan halaman pengelolaan data referensi bagi administrator
    atau kurator.

------------------------------------------------------------------------

## Arsitektur Sistem

BatikLens menggunakan EfficientNet-B0 untuk melakukan klasifikasi citra
sekaligus menghasilkan representasi fitur visual yang digunakan pada
proses pencarian kemiripan.

``` text
                 [Gambar / Kamera]
                         |
                         v
              [Preprocessing & Crop]
                         |
                         v
                [EfficientNet-B0]
                    /       \
                   v         v
          [Classification] [Feature Extraction]
                   |         |
                   v         v
          [Prediksi Kelas] [Feature Embedding]
                   |         |
                   |         v
                   |  [Cosine Similarity]
                   |         |
                   v         v
              [Hasil Analisis dan Top-5 Motif]
                         |
                         v
                [Informasi Budaya]
```

### Komponen Sistem

-   **Frontend --- React, Vite, dan Tailwind CSS**\
    Menyediakan antarmuka aplikasi, interaksi pengguna, pengolahan
    gambar di sisi klien, serta komunikasi dengan backend melalui REST
    API.

-   **Backend --- FastAPI dan Python**\
    Menyediakan layanan API untuk menerima gambar, menjalankan proses
    inferensi, dan mengirimkan hasil analisis kepada frontend.

-   **Model Computer Vision --- EfficientNet-B0**\
    Menggunakan pendekatan *transfer learning* untuk mempelajari
    karakteristik visual motif batik dan melakukan klasifikasi ke dalam
    kelas yang tersedia.

-   **Mesin Pencarian Kemiripan --- CBIR**\
    Memanfaatkan *feature embedding* hasil ekstraksi CNN. Kemiripan
    antara vektor fitur dihitung menggunakan *Cosine Similarity*,
    kemudian digunakan untuk mengurutkan rekomendasi motif.

-   **Penyimpanan Data --- SQLite dan LocalStorage**\
    SQLite digunakan untuk penyimpanan data pada sisi backend sesuai
    implementasi aplikasi, sedangkan LocalStorage dapat digunakan untuk
    menyimpan data riwayat dan favorit pada sisi browser.

## Cakupan Kelas Motif

Dokumentasi awal proyek mencantumkan 15 kelas motif berikut. Nama dan
jumlah kelas final perlu disesuaikan dengan label pada metadata model
yang benar-benar digunakan saat inferensi.

    No. Motif
  ----- ---------------------
      1 Parang
      2 Kawung
      3 Sidomukti
      4 Sidoluhur
      5 Truntum
      6 Sekar Jagad
      7 Tambal
      8 Ceplok
      9 Nitik
     10 Sogan
     11 Megamendung
     12 Tujuh Rupa
     13 Gentongan
     14 Priyangan
     15 Batik Bali / Simbut

> **Catatan:** Entri kelas ke-15 pada daftar di atas masih perlu
> diverifikasi. Pastikan satu nama kelas yang digunakan sama persis
> dengan label pada berkas metadata model dan dataset.

## Struktur Direktori

Struktur berikut merupakan gambaran direktori utama proyek. Sesuaikan
nama atau lokasi berkas apabila implementasi aktual berbeda.

``` text
batiklens/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── services/
│   ├── tests/
│   └── tools/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── data/
│       ├── pages/
│       └── ...
├── artifacts/
│   ├── model/
│   └── ...
├── data/
│   ├── raw/
│   ├── train/
│   ├── validation/
│   └── test/
├── .env.example
├── requirements.txt
├── requirements-dev.txt
├── requirements-ml.txt
└── README.md
```

Folder `artifacts/` digunakan untuk menyimpan berkas model, label kelas,
atau indeks fitur apabila komponen tersebut digunakan oleh implementasi.
Folder `data/` merupakan lokasi dataset apabila dataset disimpan secara
lokal dan tidak dikelola di luar repositori.

## Tech Stack

  Lapisan                  Teknologi
  ------------------------ ---------------------------------------
  Frontend                 React, Vite, Tailwind CSS, JavaScript
  Backend API              Python, FastAPI, Uvicorn, Pydantic
  Deep Learning            PyTorch, Torchvision
  Arsitektur Model         EfficientNet-B0
  Image Processing         Pillow dan/atau OpenCV
  Numerical Computing      NumPy
  Similarity Search        Feature Embedding, Cosine Similarity
  Database                 SQLite
  Penyimpanan sisi klien   LocalStorage
  Version Control          Git dan GitHub

------------------------------------------------------------------------

## Prasyarat

Pastikan perangkat telah memiliki:

-   **Python** versi 3.10 atau lebih baru.
-   **Node.js** versi 18 atau lebih baru beserta npm.
-   **Git** untuk mengkloning repositori.
-   Berkas model dan metadata yang dibutuhkan aplikasi, jika tidak
    disertakan di repositori.

## Instalasi dan Menjalankan Aplikasi

### 1. Kloning repositori

Ganti `<URL-REPOSITORI>` dengan alamat repositori GitHub proyek.

``` powershell
git clone <URL-REPOSITORI>
cd batiklens
```

### 2. Konfigurasi environment

Jika proyek menyediakan `.env.example`, salin berkas tersebut menjadi
`.env`.

``` powershell
Copy-Item .env.example .env
```

Sesuaikan konfigurasi di dalam `.env`, terutama alamat API, konfigurasi
CORS, lokasi database, serta lokasi artefak model apabila variabel
tersebut digunakan oleh aplikasi.

### 3. Menyiapkan backend

Dari direktori utama proyek, buat dan aktifkan virtual environment:

``` powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Instal dependensi:

``` powershell
pip install -r requirements.txt
```

Jika proyek memisahkan dependensi machine learning atau pengembangan,
instal berkas yang diperlukan:

``` powershell
pip install -r requirements-ml.txt
```

Jalankan backend sesuai lokasi modul FastAPI pada proyek. Contoh berikut
berlaku apabila objek aplikasi tersedia pada `backend/app/main.py`
dengan nama `app`:

``` powershell
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

Apabila terminal dijalankan dari dalam direktori `backend/`, gunakan:

``` powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Dokumentasi API FastAPI umumnya tersedia melalui:

``` text
http://localhost:8000/docs
```

### 4. Menyiapkan frontend

Buka terminal baru, lalu jalankan:

``` powershell
cd frontend
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan oleh Vite di terminal. Secara
default, alamatnya adalah:

``` text
http://localhost:5173
```

------------------------------------------------------------------------

## Pengujian dan Build Produksi

### Pengujian backend

Jalankan pengujian dari direktori yang sesuai dengan konfigurasi proyek:

``` powershell
pytest
```

Jika dependensi pengujian dipisahkan, instal terlebih dahulu:

``` powershell
pip install -r requirements-dev.txt
```

### Build frontend

Dari direktori `frontend/`, jalankan:

``` powershell
npm run build
```

Hasil build produksi Vite secara default tersimpan di:

``` text
frontend/dist/
```

Untuk menjalankan pratinjau hasil build secara lokal:

``` powershell
npm run preview
```

------------------------------------------------------------------------

## Evaluasi Model

Evaluasi model klasifikasi dan pencarian kemiripan sebaiknya dilaporkan
secara terpisah karena keduanya mengukur kemampuan sistem yang berbeda.

  -----------------------------------------------------------------------
  Komponen                Metrik                  Keterangan
  ----------------------- ----------------------- -----------------------
  Klasifikasi             Accuracy                Proporsi prediksi kelas
                                                  yang benar

  Klasifikasi             Precision               Ketepatan prediksi pada
                                                  setiap kelas

  Klasifikasi             Recall                  Kemampuan model
                                                  menemukan sampel dari
                                                  setiap kelas

  Klasifikasi             F1-score                Rata-rata harmonis
                                                  precision dan recall

  Pencarian kemiripan     Precision@5             Proporsi hasil relevan
                                                  pada lima rekomendasi
                                                  teratas

  Pencarian kemiripan     Mean Average Precision  Kualitas urutan hasil
                          (mAP)                   pencarian berdasarkan
                                                  relevansi

  Performa sistem         Latensi inferensi       Waktu yang dibutuhkan
                                                  untuk menghasilkan
                                                  prediksi
  -----------------------------------------------------------------------

**Nilai evaluasi belum dicantumkan dalam dokumentasi ini.** Masukkan
hasil pengujian aktual berdasarkan data validasi atau data uji. Hindari
mencantumkan angka estimasi sebagai hasil eksperimen.

------------------------------------------------------------------------

## Lisensi

Informasi lisensi perlu disesuaikan dengan lisensi yang benar-benar
dipilih dan disertakan dalam repositori. Jika menggunakan MIT License,
sertakan berkas `LICENSE` yang sesuai pada direktori utama proyek.
