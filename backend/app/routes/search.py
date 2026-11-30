from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool

from ..auth import optional_claims
from ..catalog import Catalog
from ..config import settings
from ..deps import get_catalog, get_engine, get_store, motif_out, read_image
from ..engine import SearchEngine
from ..models.schemas import FeedbackIn, OkResponse, PredictResponse, SearchResponse
from ..store import Store

router = APIRouter(tags=["Pencarian"])


def _actor(claims: tuple[str, str] | None, store: Store) -> tuple[str | None, str]:
    if not claims:
        return None, "Tamu"
    sub, role = claims
    if role == "admin":
        return sub, "Kurator Wastra (Admin)"
    u = store.get_user_by_email(sub)
    return sub, (u["nama"] if u else sub)


def _label(skor: float, jenis: str) -> str | None:
    """Label kata hanya untuk baseline histogram. Skor cosine model CNN rendah (Top-1 yang benar sekitar 0,39)
    dan belum dikalibrasi, jadi label seperti "Sangat mirip" akan menyesatkan."""
    if jenis != "baseline":
        return None
    if skor >= settings.label_sangat_mirip:
        return "Sangat mirip"
    if skor >= settings.label_cukup_mirip:
        return "Cukup mirip"
    return "Sedikit mirip"



# --- EVALUASI PER KELAS (TEST SET) ---
from pathlib import Path as _EvalPath
import pandas as _pd

_RESULTS_PER_CLASS_PATH = _EvalPath(__file__).resolve().parents[3] / "artifacts" / "results_test_per_class.csv"
_CLASS_EVAL_LOOKUP: dict[str, dict] = {}

if _RESULTS_PER_CLASS_PATH.exists():
    _df_eval = _pd.read_csv(_RESULTS_PER_CLASS_PATH)
    for _, _r in _df_eval.iterrows():
        _ap = float(_r["AP"])
        if _ap >= 0.80:
            _keandalan = "tinggi"
        elif _ap >= 0.60:
            _keandalan = "menengah"
        else:
            _keandalan = "perlu_verifikasi"

        _entry = {
            "ap": round(_ap, 4),
            "p_at_5": round(float(_r["P@5"]), 4),
            "p_at_10": round(float(_r["P@10"]), 4),
            "top1_benar": round(float(_r["top1_benar"]), 4),
            "n_query": int(_r["n_query"]),
            "tingkat_keandalan": _keandalan,
        }
        _nama_kelas = str(_r["kelas"]).strip()
        _CLASS_EVAL_LOOKUP[_nama_kelas] = _entry
        _CLASS_EVAL_LOOKUP[_nama_kelas.lower()] = _entry


def _with_class_eval(motif_obj: dict) -> dict:
    for candidate in (motif_obj.get("label"), motif_obj.get("nama")):
        if candidate:
            key = str(candidate).strip()
            if key in _CLASS_EVAL_LOOKUP:
                return {**motif_obj, "evaluasi_kelas": _CLASS_EVAL_LOOKUP[key]}
            if key.lower() in _CLASS_EVAL_LOOKUP:
                return {**motif_obj, "evaluasi_kelas": _CLASS_EVAL_LOOKUP[key.lower()]}
    return {**motif_obj, "evaluasi_kelas": None}
# --- END EVALUASI PER KELAS ---


async def _run_search(
    file, top_k, daerah, model, engine: SearchEngine, store: Store, catalog: Catalog, claims: tuple[str, str] | None
) -> dict:
    image, _ = await read_image(file)
    idx = engine.get(model or None)
    if idx is None:
        raise HTTPException(400, f"Model '{model}' tidak tersedia. Lihat GET /models.")
    top_k = min(top_k or settings.default_top_k, settings.max_top_k)

    motifs = {m["id"]: m for m in catalog.all()}
    allowed = set(motifs)
    if daerah:
        allowed = {mid for mid, m in motifs.items() if daerah.lower() in m["daerah"].lower()}

    # Inferensi model bisa lambat, jalankan di thread supaya server tetap responsif.
    vec = await run_in_threadpool(idx.embed, image)
    ranked = idx.rank_motifs(vec, allowed)

    query_id = uuid.uuid4().hex
    user_email, user_nama = _actor(claims, store)
    base = {"query_id": query_id, "model": idx.key, "threshold": idx.threshold}
    if not ranked:
        store.add_query(query_id, idx.key, None, None, False)
        store.log_activity("scan", "Memindai foto (galeri kosong)", user_email=user_email, user_nama=user_nama)
        return {**base, "tebakan": None, "skor": None, "yakin": False, "mirip": []}

    top_id, top_skor = ranked[0]
    # threshold None = belum dikalibrasi: jangan menyatakan yakin maupun tidak
    yakin = None if idx.threshold is None else top_skor >= idx.threshold
    store.add_query(query_id, idx.key, top_id, top_skor, yakin is not False)
    motif_nama = motifs[top_id]["nama"]
    store.log_activity(
        "scan",
        f"Memindai motif -> {motif_nama} (skor {top_skor:.2f})",
        user_email=user_email,
        user_nama=user_nama,
    )
    return {
        **base,
        "tebakan": _with_class_eval(motif_out(motifs[top_id], engine)),
        "skor": round(top_skor, 4),
        "yakin": yakin,
        "mirip": [
            {"motif": _with_class_eval(motif_out(motifs[mid], engine)), "peringkat": n, "skor": round(s, 4), "label": _label(s, idx.jenis)}
            for n, (mid, s) in enumerate(ranked[1 : top_k + 1], start=2)
        ],
    }


@router.post("/search", response_model=SearchResponse, summary="Cari motif termirip dari foto")
async def search(
    file: UploadFile = File(..., description="Foto kain batik (JPG/PNG/WEBP)"),
    top_k: int = Form(None, ge=1, description="Jumlah motif mirip selain tebakan utama"),
    daerah: str = Form("", description="Opsional: batasi hasil ke daerah tertentu"),
    model: str = Form("", description="Opsional: id model dari GET /models"),
    engine: SearchEngine = Depends(get_engine),
    store: Store = Depends(get_store),
    catalog: Catalog = Depends(get_catalog),
    claims: tuple[str, str] | None = Depends(optional_claims),
):
    return await _run_search(file, top_k, daerah, model, engine, store, catalog, claims)


@router.post(
    "/predict",
    response_model=PredictResponse,
    summary="Sama dengan /search, plus class_id & confidence (dipakai frontend saat ini)",
)
async def predict(
    file: UploadFile = File(..., description="Foto kain batik (JPG/PNG/WEBP)"),
    top_k: int = Form(None, ge=1),
    daerah: str = Form(""),
    model: str = Form(""),
    engine: SearchEngine = Depends(get_engine),
    store: Store = Depends(get_store),
    catalog: Catalog = Depends(get_catalog),
    claims: tuple[str, str] | None = Depends(optional_claims),
):
    r = await _run_search(file, top_k, daerah, model, engine, store, catalog, claims)
    return {**r, "class_id": r["tebakan"]["id"] if r["tebakan"] else None, "confidence": r["skor"]}


@router.post("/feedback", response_model=OkResponse, summary="Simpan umpan balik cocok / tidak cocok")
def feedback(
    body: FeedbackIn,
    store: Store = Depends(get_store),
    claims: tuple[str, str] | None = Depends(optional_claims),
):
    if not store.query_exists(body.query_id):
        raise HTTPException(404, "Pencarian tidak ditemukan.")
    store.set_feedback(body.query_id, body.cocok)
    user_email, user_nama = _actor(claims, store)
    store.log_activity(
        "feedback",
        f"Memberi feedback: {'Akurat' if body.cocok else 'Kurang Tepat'}",
        user_email=user_email,
        user_nama=user_nama,
    )
    return OkResponse()


# --- BATIKMATCH ROUTE SECURITY & MODEL HOOK ---
import sys as _sys
from pathlib import Path as _Path
_BACKEND_ROOT = str(_Path(__file__).resolve().parents[2])
if _BACKEND_ROOT not in _sys.path:
    _sys.path.insert(0, _BACKEND_ROOT)

try:
    from security_and_thresholds import (
        ALLOWED_IMAGE_MIME,
        MAX_UPLOAD_BYTES,
        ensure_admin_role,
        evaluate_with_thresholds,
        read_validated_image,
        require_admin,
    )
    from model_refinements import (
        compute_classification_report,
        l2_normalize,
        predict_with_ood_guard,
        rank_similar_embeddings,
        tta_predict_probs,
    )
except Exception as _route_exc:
    print(f'[BatikMatch] Peringatan hook route: {_route_exc}')
# --- END ROUTE HOOK ---

# --- BATIKMATCH SEARCH POLICY HELPER ---
from fastapi import UploadFile
from app.engine import refine_scan_output as _bm_refine_scan_output
from security_and_thresholds import read_validated_image as _bm_read_validated_image

async def prepare_validated_scan_input(
    file: UploadFile,
    confidence_threshold: float = 0.4612,
    similarity_min_score: float = 0.45,
    top_k: int = 5,
):
    image = await _bm_read_validated_image(file)
    params = {
        'confidence_threshold': float(confidence_threshold),
        'similarity_min_score': float(similarity_min_score),
        'top_k': int(max(1, int(top_k))),
    }
    return image, params

def finalize_search_payload(payload: dict, params: dict) -> dict:
    return _bm_refine_scan_output(
        raw_result=payload,
        confidence_threshold=params.get('confidence_threshold', 0.65),
        similarity_min_score=params.get('similarity_min_score', 0.45),
        top_k=params.get('top_k', 5),
    )
# --- END SEARCH POLICY HELPER ---