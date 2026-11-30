"""Mesin pencarian: ubah gambar jadi embedding, lalu cari motif termirip dengan cosine similarity.

Model yang dimuat (semuanya SEKALI saat server mulai, lihat lifespan di main.py):

1. "histogram" — selalu ada
   Baseline non-neural: histogram warna HSV. Galerinya dihitung saat server mulai dari GALLERY_DIR
   (default data/raw/TRAIN).

2. "efficientnet_b0_finetuned" — model final dari tim pemodelan, dimuat lewat ml.inference.BatikRetriever
   kalau keempat file ini ada (semuanya sudah di Git):
       artifacts/final_config.json
       artifacts/models/final.pt
       artifacts/embeddings/final_gallery.npy              # (1031, 1280), L2-normal
       artifacts/embeddings/final_gallery_manifest.csv     # path, class, split; urutan sama dengan .npy
   Butuh torch + pandas (pip install -r requirements-ml.txt). Kalau tidak ada, backend jalan dengan histogram saja
   dan alasannya muncul di GET /health -> peringatan.

Ambang "motif tidak dikenal" per model hanya aktif kalau diisi di artifacts/thresholds.json,
mis. {"efficientnet_b0_finetuned": 0.31}. Untuk model CNN, tanpa nilai itu fitur nonaktif (yakin = null)
karena skor cosine-nya belum dikalibrasi. Cara menentukannya: backend/tools/kalibrasi_threshold.py.
"""
from __future__ import annotations

import json
import logging
import sys
import threading
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import numpy as np
from PIL import Image

from .config import REPO_DIR, settings

ARCH_NAMES = {
    "resnet50": "ResNet50",
    "mobilenet_v2": "MobileNetV2",
    "efficientnet_b0": "EfficientNet-B0",
}

log = logging.getLogger("batikmatch.engine")

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
Resolver = Callable[[str], str]


# --------------------------------------------------------------------------
# Ekstraktor baseline
# --------------------------------------------------------------------------
def histogram_embedding(image: Image.Image, bins: tuple[int, int, int] = (12, 4, 4)) -> np.ndarray:
    """Histogram warna HSV 3D yang dinormalisasi (12x4x4 = 192 dimensi)."""
    hsv = np.asarray(image.convert("RGB").resize((256, 256)).convert("HSV")).reshape(-1, 3)
    hist, _ = np.histogramdd(hsv, bins=bins, range=((0, 256), (0, 256), (0, 256)))
    vec = hist.astype(np.float32).ravel()
    return np.sqrt(vec / max(vec.sum(), 1.0))  # akar (Hellinger) agar warna dominan tidak terlalu berkuasa


def _l2norm(m: np.ndarray) -> np.ndarray:
    m = np.atleast_2d(m).astype(np.float32)
    n = np.linalg.norm(m, axis=1, keepdims=True)
    return m / np.clip(n, 1e-12, None)


# --------------------------------------------------------------------------
# Galeri per model
# --------------------------------------------------------------------------
@dataclass
class ModelIndex:
    key: str
    nama: str
    jenis: str  # "baseline" atau "finetuned"
    extract: Callable[[Image.Image], np.ndarray]
    threshold: float | None  # None = "motif tidak dikenal" belum aktif (belum dikalibrasi)
    motif_ids: list[str] = field(default_factory=list)
    files: list[Path] = field(default_factory=list)
    matrix: np.ndarray = field(default_factory=lambda: np.zeros((0, 1), dtype=np.float32))
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

    def embed(self, image: Image.Image) -> np.ndarray:
        return _l2norm(self.extract(image))[0]

    def add(self, motif_id: str, path: Path, vec: np.ndarray) -> None:
        vec = _l2norm(vec)
        with self._lock:
            self.matrix = vec if self.matrix.shape[0] == 0 else np.vstack([self.matrix, vec])
            self.motif_ids.append(motif_id)
            self.files.append(path)

    def remove_motif(self, motif_id: str) -> None:
        with self._lock:
            keep = [i for i, m in enumerate(self.motif_ids) if m != motif_id]
            self.matrix = self.matrix[keep] if keep else self.matrix[:0]
            self.motif_ids = [self.motif_ids[i] for i in keep]
            self.files = [self.files[i] for i in keep]

    def rank_motifs(self, query_vec: np.ndarray, allowed: set[str] | None = None) -> list[tuple[str, float]]:
        """Skor tiap motif = kemiripan tertinggi di antara gambar-gambar motif itu."""
        with self._lock:
            if self.matrix.shape[0] == 0:
                return []
            sims = self.matrix @ query_vec
            ids = list(self.motif_ids)
        best: dict[str, float] = {}
        for mid, s in zip(ids, sims):
            if allowed is not None and mid not in allowed:
                continue
            if s > best.get(mid, -np.inf):
                best[mid] = float(s)
        return sorted(best.items(), key=lambda kv: kv[1], reverse=True)

    def counts(self) -> dict[str, int]:
        out: dict[str, int] = {}
        for m in self.motif_ids:
            out[m] = out.get(m, 0) + 1
        return out


def scan_gallery(root: Path, resolve: Resolver) -> list[tuple[str, Path]]:
    """Baca galeri dari folder. Mendukung dua struktur:
    - root/<kelas>/*.jpg   (struktur dataset, mis. data/raw/TRAIN/Batik Kawung/...)
    - root/<id>.jpg        (satu gambar per motif)
    Nama folder/file diubah jadi id motif lewat `resolve` (mis. "Batik Ikat Celup" -> "celup").
    """
    items: list[tuple[str, Path]] = []
    if not root.is_dir():
        return items
    for p in sorted(root.iterdir()):
        if p.is_dir():
            mid = resolve(p.name)
            items += [(mid, f) for f in sorted(p.rglob("*")) if f.suffix.lower() in IMAGE_EXTS]
        elif p.suffix.lower() in IMAGE_EXTS:
            items.append((resolve(p.stem), p))
    return items


def _open(path: Path) -> Image.Image:
    with Image.open(path) as im:
        return im.convert("RGB")


def _class_of(path: str) -> str:
    """'TRAIN/Batik Kawung/img.jpg' -> 'Batik Kawung'."""
    parts = Path(path).parts
    return parts[-2] if len(parts) >= 2 else ""


# --------------------------------------------------------------------------
# Mesin utama
# --------------------------------------------------------------------------
class SearchEngine:
    def __init__(self) -> None:
        self.models: dict[str, ModelIndex] = {}
        self.default_model: str = ""
        self.warnings: list[str] = []
        self._thresholds: dict[str, float] = {}

    def _threshold(self, key: str, jenis: str) -> float | None:
        """Ambang dari thresholds.json. Tanpa itu: baseline memakai THRESHOLD_YAKIN, model CNN nonaktif (None)."""
        if key in self._thresholds:
            return float(self._thresholds[key])
        return settings.threshold_yakin if jenis == "baseline" else None

    def load(self, uploads: list[tuple[str, str]], resolve: Resolver) -> None:
        f = settings.artifacts_dir / "thresholds.json"
        if f.exists():
            try:
                self._thresholds = json.loads(f.read_text(encoding="utf-8"))
            except Exception as e:
                self.warnings.append(f"thresholds.json tidak bisa dibaca: {e}")

        self._load_histogram(resolve)
        self._load_finetuned(resolve)

        for key, idx in self.models.items():
            for motif_id, rel in uploads:
                path = settings.upload_dir / rel
                if path.exists():
                    try:
                        idx.add(motif_id, path, idx.extract(_open(path)))
                    except Exception as e:  # gambar rusak tidak boleh membuat server gagal start
                        log.warning("Gagal memuat upload %s untuk %s: %s", path, key, e)

        # Pemanasan: inferensi pertama torch biasanya lambat, lakukan sekarang supaya
        # permintaan pertama dari frontend (timeout 2,5 detik) tidak gagal.
        dummy = Image.new("RGB", (224, 224), (128, 128, 128))
        for key, idx in self.models.items():
            if idx.jenis != "baseline":
                try:
                    idx.embed(dummy)
                except Exception as e:
                    self.warnings.append(f"Model {key} gagal dijalankan: {e}")

        preferred = settings.default_model
        order = [k for k, m in self.models.items() if m.jenis == "finetuned"]
        if preferred in self.models:
            self.default_model = preferred
        else:
            self.default_model = order[0] if order else "histogram"
        for w in self.warnings:
            log.warning(w)
        log.info("Model dimuat: %s (default: %s)", list(self.models), self.default_model)

    def _load_histogram(self, resolve: Resolver) -> None:
        idx = ModelIndex(key="histogram", nama="Histogram Warna (baseline)", jenis="baseline",
                         extract=histogram_embedding, threshold=self._threshold("histogram", "baseline"))
        items = scan_gallery(settings.gallery_dir, resolve)
        if not items:
            self.warnings.append(
                f"Galeri kosong: {settings.gallery_dir}. Letakkan dataset di sana atau atur GALLERY_DIR di .env."
            )
        for motif_id, path in items:
            try:
                idx.add(motif_id, path, histogram_embedding(_open(path)))
            except Exception as e:
                log.warning("Lewati %s: %s", path, e)
        self.models["histogram"] = idx

    def _load_finetuned(self, resolve: Resolver) -> None:
        art = settings.artifacts_dir
        butuh = [art / "final_config.json", art / "models" / "final.pt",
                 art / "embeddings" / "final_gallery.npy", art / "embeddings" / "final_gallery_manifest.csv"]
        ada = [p.exists() for p in butuh]
        if not any(ada):
            return
        if not all(ada):
            hilang = ", ".join(str(p.relative_to(art)) for p, a in zip(butuh, ada) if not a)
            self.warnings.append(f"Artefak model tidak lengkap, belum ada: {hilang}. Jalankan git pull.")
            return

        if str(REPO_DIR) not in sys.path:
            sys.path.insert(0, str(REPO_DIR))
        try:
            from ml.inference import BatikRetriever  # import torch di sini, jadi backend tetap bisa start tanpa torch
        except Exception as e:  # ImportError, atau OSError kalau DLL torch gagal dimuat di Windows
            self.warnings.append(
                "Model CNN ditemukan tapi torch/pandas belum bisa dipakai "
                f"({type(e).__name__}: {e}). Jalankan: pip install -r requirements-ml.txt"
            )
            return

        try:
            retriever = BatikRetriever(artifacts_dir=art)
            arch = retriever.cfg["backbone"]
            df = retriever.gallery_df
            key = f"{arch}_finetuned"
            self.models[key] = ModelIndex(
                key=key,
                nama=f"{ARCH_NAMES.get(arch, arch)} (fine-tuned)",
                jenis="finetuned",
                extract=retriever.embed,
                threshold=self._threshold(key, "finetuned"),
                motif_ids=[resolve(c) for c in df["class"].tolist()],
                files=[settings.data_dir / p for p in df["path"].tolist()],
                matrix=_l2norm(retriever.gallery),
            )
            log.info("Model %s dimuat di %s (%d gambar galeri)", key, retriever.device, len(df))
        except Exception as e:
            self.warnings.append(f"Gagal memuat model fine-tuned: {type(e).__name__}: {e}")

    def get(self, key: str | None) -> ModelIndex | None:
        return self.models.get(key or self.default_model)

    def add_image(self, motif_id: str, path: Path, image: Image.Image) -> None:
        for idx in self.models.values():
            idx.add(motif_id, path, idx.extract(image))

    def remove_motif(self, motif_id: str) -> None:
        for idx in self.models.values():
            idx.remove_motif(motif_id)

    def counts(self) -> dict[str, int]:
        """Jumlah gambar per motif di galeri model default (atau histogram kalau lebih lengkap)."""
        best: dict[str, int] = {}
        for idx in self.models.values():
            c = idx.counts()
            if sum(c.values()) > sum(best.values()):
                best = c
        return best

    def image_path(self, motif_id: str, i: int = 0) -> Path | None:
        """Gambar ke-i motif dari galeri yang file-nya benar-benar ada di disk."""
        for idx in sorted(self.models.values(), key=lambda m: m.jenis != "baseline"):
            files = [f for m, f in zip(idx.motif_ids, idx.files) if m == motif_id and f.exists()]
            if files:
                return files[i] if 0 <= i < len(files) else None
        return None


# --- BATIKMATCH ENGINE REFINEMENT INTEGRATION ---
import sys as _bm_sys
from pathlib import Path as _bm_Path
_BM_BACKEND_DIR = str(_bm_Path(__file__).resolve().parents[1])
if _BM_BACKEND_DIR not in _bm_sys.path:
    _bm_sys.path.insert(0, _BM_BACKEND_DIR)

from model_refinements import (
    l2_normalize as _bm_l2_normalize,
    predict_with_ood_guard as _bm_predict_with_ood_guard,
    rank_similar_embeddings as _bm_rank_similar_embeddings,
    tta_predict_probs as _bm_tta_predict_probs,
)
from security_and_thresholds import evaluate_with_thresholds as _bm_evaluate_with_thresholds

def refine_scan_output(
    raw_result: dict,
    confidence_threshold: float = 0.65,
    similarity_min_score: float = 0.45,
    top_k: int = 5,
) -> dict:
    label = str(raw_result.get('predicted_label') or raw_result.get('label') or raw_result.get('motif') or 'Tidak Dikenali')
    conf = float(raw_result.get('confidence', raw_result.get('score', 0.0)) or 0.0)
    similar = list(raw_result.get('similar_motifs') or raw_result.get('similar') or [])
    evaluated = _bm_evaluate_with_thresholds(
        label=label,
        confidence=conf,
        similar=similar,
        conf_min=float(confidence_threshold),
        sim_min=float(similarity_min_score),
    )
    evaluated['similar_motifs'] = evaluated['similar_motifs'][: max(1, int(top_k))]
    out = dict(raw_result)
    out.update(evaluated)
    out['applied_params'] = {
        'confidence_threshold': float(confidence_threshold),
        'similarity_min_score': float(similarity_min_score),
        'top_k': int(max(1, int(top_k))),
    }
    return out
# --- END ENGINE INTEGRATION ---