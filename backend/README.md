# BatikMatch Backend (FastAPI)

## Menjalankan (Windows PowerShell)

Dari folder `backend`:

```powershell
# sekali saja
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m pip install -r requirements-ml.txt   # untuk model CNN (torch, ukuran besar)
copy .env.example .env

# setiap kali menjalankan server
.venv\Scripts\python -m uvicorn app.main:app --reload
```

macOS/Linux: ganti `.venv\Scripts\python` dengan `.venv/bin/python` dan `copy` dengan `cp`.

- API: http://localhost:8000
- Dokumentasi + coba endpoint: http://localhost:8000/docs
- Kontrak API: [`docs/api-contract.md`](../docs/api-contract.md)

Frontend (`frontend/.env`) cukup berisi `VITE_API_URL=http://localhost:8000`.

## Data dan Model

Dataset dan model **sudah ada di Git**, cukup `git pull` dari root repo. Backend memakai:

```
data/raw/TRAIN/Batik Bali/*.jpg ...              galeri untuk gambar hasil & model histogram
artifacts/final_config.json                      konfigurasi model final (EfficientNet-B0 fine-tuned)
artifacts/models/final.pt                        bobot model CNN
artifacts/embeddings/final_gallery.npy           embedding galeri (1.031 gambar)
artifacts/embeddings/final_gallery_manifest.csv  manifest kelas & path galeri
artifacts/thresholds.json                        ambang "motif tidak dikenal" hasil kalibrasi (0.4612)
```

Model dimuat lewat `ml.inference.BatikRetriever` (membutuhkan `torch` dan `pandas` dari `requirements-ml.txt`).

Cek status model di http://localhost:8000/health:
- `default_model` = `efficientnet_b0_finetuned` dan `peringatan` kosong → model CNN aktif.
- `peringatan` tidak kosong → isinya menjelaskan apa yang kurang (mis. `torch` belum terpasang); server tetap berjalan dengan model **histogram warna** sebagai cadangan.
- `galeri` harus lebih dari `0` (`1031` untuk dataset penuh).

Untuk memeriksa modul ML secara terpisah, jalankan dari **root repo** (`batikmacth/`):

```powershell
backend\.venv\Scripts\python -m ml.verify
```

**Catatan skor & ambang ("motif tidak dikenal"):**
- Skor model CNN adalah **cosine similarity mentah**, bukan persentase. Yang utama adalah urutannya; pada evaluasi 295 foto `TEST`, median skor Top-1 yang benar adalah `0.647` (p05 = `0.435`).
- Fitur "motif tidak dikenal" (`yakin = true/false`) aktif selama `artifacts/thresholds.json` tersedia (saat ini dikalibrasi di `0.4612`, balanced accuracy `82.4%`). Jika file tersebut tidak ada, backend mengembalikan `yakin = null`.
- Untuk mengkalibrasi ulang dari folder `backend`:

```powershell
.venv\Scripts\python -m tools.kalibrasi_threshold --tulis
```

Startup memerlukan beberapa detik karena galeri histogram dihitung dari 1.031 gambar dan model CNN dipanaskan saat server mulai.

## Autentikasi & Log Aktivitas

Backend menyimpan data di SQLite (`batikmatch.db`):
- **Kolektor (User)**: `POST /auth/register` dan `POST /auth/login` (kata sandi di-hash dengan PBKDF2-HMAC-SHA256, token HMAC ber-role `user`). Token kolektor tidak bisa mengakses endpoint `/admin/*`.
- **Admin / Kurator**: `POST /admin/login` memakai kredensial `ADMIN_USERNAME` dan `ADMIN_PASSWORD` dari `backend/.env` (token HMAC ber-role `admin`).
- **Pantauan Admin**: `GET /admin/users` (daftar kolektor terdaftar & waktu login terakhir) dan `GET /admin/activity` (log pendaftaran, login, pindai motif, dan umpan balik).

## Struktur

```
app/
  main.py           # buat app, CORS, lifespan (memuat model & DB SEKALI saat start)
  config.py         # baca backend/.env
  engine.py         # embedding + cosine similarity; memuat histogram & model final (ml.inference.BatikRetriever)
  calibration.py    # hitungan ambang "motif tidak dikenal" (numpy)
  catalog.py        # info motif + peta label dataset -> id ("Batik Ikat Celup" -> "celup")
  store.py          # SQLite: queries, feedback, custom_motifs, uploads, users, activity_logs
  auth.py           # token HMAC + hash PBKDF2 untuk admin dan kolektor
  deps.py           # validasi upload & helper
  data/motifs.json  # info 15 motif (10 katalog utama, 5 draf)
  models/schemas.py # skema request/response Pydantic
  routes/           # auth, search (+ predict), motifs, admin, meta
tools/
  kalibrasi_threshold.py
tests/
  test_api.py
```

## Tes

Dari folder `backend`:

```powershell
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m pytest -q
```

## Demo Lewat Internet (ngrok)

```powershell
# terminal 1: backend
.venv\Scripts\python -m uvicorn app.main:app --port 8000
# terminal 2: ekspos backend
ngrok http 8000
```

Isi `VITE_API_URL` di `frontend/.env` dengan URL `https` dari ngrok, lalu jalankan dan ekspos frontend dengan cara yang sama (`ngrok http 5173` di terminal lain). Tambahkan URL frontend ngrok ke `CORS_ORIGINS` di `backend/.env`.

**Sebelum demo publik, wajib ganti `ADMIN_PASSWORD` dan `SECRET_KEY` di `backend/.env`.**
