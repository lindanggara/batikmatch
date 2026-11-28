"""Menentukan ambang "motif tidak dikenal" untuk model final.

Jalankan dari folder backend (butuh torch, pandas, dan data/raw dari Git):

    python -m tools.kalibrasi_threshold                  # hanya menampilkan hasil
    python -m tools.kalibrasi_threshold --tulis          # simpan ke artifacts/thresholds.json
    python -m tools.kalibrasi_threshold --asing FOLDER   # tambahkan foto non-batik (jpg/png) sebagai contoh "asing"

Hasilnya perlu dibaca, bukan ditelan mentah: kalau kemiripan foto yang benar dan foto asing saling tumpang
tindih, tidak ada ambang yang bagus dan fitur lebih baik dibiarkan nonaktif.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

BACKEND = Path(__file__).resolve().parents[1]
REPO = BACKEND.parent
for p in (str(REPO), str(BACKEND)):
    if p not in sys.path:
        sys.path.insert(0, p)

from app.calibration import hitung_distribusi, l2norm, pilih_threshold, ringkas  # noqa: E402

BATAS_LAYAK = 0.70  # balanced accuracy minimal supaya ambang layak diaktifkan


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--tulis", action="store_true", help="simpan ke artifacts/thresholds.json bila hasilnya layak")
    ap.add_argument("--paksa", action="store_true", help="tulis walaupun balanced accuracy di bawah batas layak")
    ap.add_argument("--asing", type=Path, help="folder foto non-batik sebagai contoh tambahan 'motif asing'")
    args = ap.parse_args()

    import pandas as pd
    from PIL import Image

    from ml.inference import BatikRetriever

    art = REPO / "artifacts"
    r = BatikRetriever(artifacts_dir=art)
    key = f"{r.cfg['backbone']}_finetuned"

    manifest = pd.read_csv(REPO / "data" / "manifest.csv")
    test = manifest[manifest["split"] == "test"].reset_index(drop=True)
    print(f"Model {key} di {r.device}. Menghitung embedding {len(test)} foto TEST ...")
    q = np.stack([r.embed(REPO / "data" / "raw" / p) for p in test["path"]])

    d = hitung_distribusi(q, test["class"].to_numpy(), r.gallery, r.gallery_df["class"].to_numpy())
    known, benar, unknown = d["known"], d["benar"], d["unknown"]

    if args.asing:
        files = sorted(f for f in args.asing.iterdir() if f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
        if not files:
            sys.exit(f"Tidak ada gambar di {args.asing}")
        asing = l2norm(np.stack([r.embed(Image.open(f)) for f in files])) @ l2norm(r.gallery).T
        unknown = np.concatenate([unknown, asing.max(axis=1)])
        print(f"Menambahkan {len(files)} foto asing dari {args.asing}")

    print(f"\nTop-1 benar: {benar.mean():.1%} dari {len(benar)} foto TEST")
    for nama, x in (("known, Top-1 benar", known[benar]), ("known, Top-1 salah", known[~benar]),
                    ("unknown (motif dikeluarkan)", unknown)):
        if len(x):
            s = ringkas(x)
            print(f"  {nama:30s} n={s['n']:4d}  p05={s['p05']:.3f}  median={s['median']:.3f}  p95={s['p95']:.3f}")

    h = pilih_threshold(known, unknown)
    print(f"\nAmbang terbaik: {h['threshold']:.4f}")
    print(f"  foto motif dikenal yang diterima : {h['known_diterima']:.1%}")
    print(f"  foto motif asing yang ditolak    : {h['unknown_ditolak']:.1%}")
    print(f"  balanced accuracy                : {h['balanced_accuracy']:.1%} (50% = sama dengan menebak)")

    layak = h["balanced_accuracy"] >= BATAS_LAYAK
    if not layak:
        print(f"\nTIDAK DISARANKAN diaktifkan: di bawah {BATAS_LAYAK:.0%}. Skor foto dikenal dan foto asing terlalu tumpang tindih.")

    if args.tulis and (layak or args.paksa):
        f = art / "thresholds.json"
        cur = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
        cur[key] = round(h["threshold"], 4)
        f.write_text(json.dumps(cur, indent=2), encoding="utf-8")
        print(f"\nDitulis ke {f}. Restart backend supaya terpakai.")
    elif args.tulis:
        print("\nTidak ditulis. Pakai --paksa kalau tetap ingin mengaktifkan.")


if __name__ == "__main__":
    main()
