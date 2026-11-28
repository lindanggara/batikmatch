# BatikMatch Backend (FastAPI)

## Menjalankan (Windows PowerShell)

Dari folder `backend`:

```powershell
# sekali saja
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m pip install -r requirements-ml.txt   # untuk model CNN (torch, ukurannya besar)
copy .env.example .env

# setiap kali menjalankan server
.venv\Scripts\python -m uvicorn app.main:app --reload
```

macOS/Linux: ganti `.venv\Scripts\python` dengan `.venv/bin/python` dan `copy` dengan `cp`.

- API: http://localhost:8000
- Dokumentasi + coba endpoint: http://localhost:8000/docs
- Kontrak lengkap: [`docs/api-contract.md`](../docs/api-contract.md)

Frontend (`frontend/.env`) cukup berisi `VITE_API_URL=http://localhost:8000`.

## Data dan model

Dataset dan model **sudah ada di Git**, cukup `git pull` dari root repo. Backend memakai:

```
data/raw/TRAIN/Batik Bali/*.jpg ...      galeri untuk gambar hasil dan model histogram
artifacts/final_config.json              model final (EfficientNet-B0 fine-tuned)
artifacts/models/final.pt
artifacts/embeddings/final_gallery.npy
artifacts/embeddings/final_gallery_manifest.csv
```

Model dimuat lewat `ml.inference.BatikRetriever` (dari tim pemodelan), jadi butuh torch dan pandas:

```powershell
.venv\Scripts\python -m pip install -r requirements-ml.txt
```

Cek hasilnya di http://localhost:8000/health:
- `default_model` = `efficientnet_b0_finetuned` dan `peringatan` kosong → model CNN aktif.
- `peringatan` tidak kosong → isinya menjelaskan apa yang kurang (mis. torch belum terpasang). Server tetap jalan
  dengan model **histogram warna** sebagai cadangan.
- `galeri` harus lebih dari 0.

Untuk memeriksa instalasi model secara terpisah dari backend, dari root repo: `python -m ml.verify` (harus tertulis LULUS).

**Skor bukan persentase.** Cosine similarity model ini rendah (Top-1 yang benar sekitar 0,39). Yang bermakna adalah
urutannya. Lihat catatan di `docs/api-contract.md`. Fitur "motif tidak dikenal" nonaktif sampai ambangnya dikalibrasi
dengan `python -m tools.kalibrasi_threshold`.

Startup memerlukan beberapa detik karena galeri histogram dihitung dari 1.031 gambar dan model dipanaskan.

## Struktur

```
app/
  main.py           # buat app, CORS, lifespan (memuat model SEKALI saat start)
  config.py         # baca .env
  engine.py         # embedding + cosine similarity; memuat histogram dan model final (ml.inference.BatikRetriever)
  calibration.py    # hitungan ambang "motif tidak dikenal" (numpy)
  catalog.py        # info motif + peta label dataset -> id ("Batik Ikat Celup" -> "celup")
  store.py          # SQLite: riwayat pencarian, umpan balik, motif & gambar tambahan
  auth.py           # login admin + token
  deps.py           # validasi upload, helper
  data/motifs.json  # info 15 motif (10 dari katalog frontend, 5 masih draf)
  models/schemas.py # bentuk request/response
  routes/           # search (+ predict), motifs, admin, meta
tools/            # kalibrasi_threshold.py
tests/test_api.py
```

## Tes

```powershell
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m pytest -q
```

## Demo lewat internet (ngrok)

```powershell
# terminal 1: backend
.venv\Scripts\python -m uvicorn app.main:app --port 8000
# terminal 2: ekspos backend
ngrok http 8000
```

Isi `VITE_API_URL` di frontend dengan URL https dari ngrok, lalu jalankan dan ekspos frontend dengan cara yang sama
(`ngrok http 5173` di terminal lain). Tambahkan URL frontend ngrok ke `CORS_ORIGINS` di `backend/.env`.
**Sebelum demo publik, ganti `ADMIN_PASSWORD` dan `SECRET_KEY` di `.env`.**
