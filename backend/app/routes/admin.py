from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.concurrency import run_in_threadpool

from ..auth import check_credentials, create_token, require_admin
from ..catalog import Catalog, slugify
from ..config import settings
from ..deps import get_catalog, get_engine, get_store, motif_out, read_image
from ..engine import SearchEngine
from ..models.schemas import (
    ActivityItem,
    AdminStats,
    FeedbackItem,
    LoginIn,
    LoginOut,
    Motif,
    MotifCreate,
    OkResponse,
    UserSummary,
)
from ..store import Store

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.post("/login", response_model=LoginOut, summary="Login admin, dapatkan token Bearer")
def login(body: LoginIn, store: Store = Depends(get_store)):
    if not check_credentials(body.username, body.password):
        raise HTTPException(401, "Username atau password salah.")
    store.log_activity("admin_login", "Masuk ke Panel Kurator Admin", user_email=body.username, user_nama="Kurator Wastra")
    return LoginOut(token=create_token(body.username), username=body.username)


@router.get("/stats", response_model=AdminStats, dependencies=[Depends(require_admin)])
def stats(store: Store = Depends(get_store), catalog: Catalog = Depends(get_catalog)):
    return {**store.stats(), "total_motifs": len(catalog.all())}


@router.get("/motifs", response_model=list[Motif], dependencies=[Depends(require_admin)])
def list_collection(engine: SearchEngine = Depends(get_engine), catalog: Catalog = Depends(get_catalog)):
    return [motif_out(m, engine) for m in catalog.all()]


@router.post("/motifs", response_model=Motif, status_code=201, dependencies=[Depends(require_admin)],
             summary="Tambah motif baru (info saja, gambar lewat endpoint images)")
def create_motif(
    body: MotifCreate,
    store: Store = Depends(get_store),
    engine: SearchEngine = Depends(get_engine),
    catalog: Catalog = Depends(get_catalog),
):
    motif_id = slugify(body.nama)
    if not motif_id:
        raise HTTPException(422, "Nama motif harus mengandung huruf atau angka.")
    if motif_id in catalog.ids():
        raise HTTPException(409, f"Motif '{body.nama}' sudah ada di koleksi.")
    m = {"id": motif_id, **body.model_dump(), "nama": body.nama.strip(), "daerah": body.daerah.strip()}
    store.add_custom_motif(m)
    return motif_out({**m, "tambahan": True}, engine)


@router.post("/motifs/{motif_id}/images", response_model=Motif, status_code=201,
             dependencies=[Depends(require_admin)],
             summary="Tambah gambar ke galeri motif tanpa melatih ulang (fitur bonus)")
async def add_motif_image(
    motif_id: str,
    file: UploadFile = File(...),
    store: Store = Depends(get_store),
    engine: SearchEngine = Depends(get_engine),
    catalog: Catalog = Depends(get_catalog),
):
    m = catalog.get(motif_id)
    if not m:
        raise HTTPException(404, "Motif tidak ditemukan.")
    image, _ = await read_image(file)
    rel = f"{motif_id}/{uuid.uuid4().hex}.jpg"
    path = settings.upload_dir / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "JPEG", quality=92)
    try:
        await run_in_threadpool(engine.add_image, motif_id, path, image)
    except Exception:
        path.unlink(missing_ok=True)
        raise
    store.add_upload(motif_id, rel)
    return motif_out(m, engine)


@router.delete("/motifs/{motif_id}", response_model=OkResponse, dependencies=[Depends(require_admin)],
               summary="Hapus motif tambahan (motif bawaan dataset tidak bisa dihapus)")
def delete_motif(
    motif_id: str,
    store: Store = Depends(get_store),
    engine: SearchEngine = Depends(get_engine),
    catalog: Catalog = Depends(get_catalog),
):
    if catalog.is_builtin(motif_id):
        raise HTTPException(403, "Motif bawaan dataset tidak bisa dihapus.")
    if not catalog.get(motif_id):
        raise HTTPException(404, "Motif tidak ditemukan.")
    for rel in store.delete_custom_motif(motif_id):
        (settings.upload_dir / rel).unlink(missing_ok=True)
    engine.remove_motif(motif_id)
    return OkResponse()


@router.get("/feedback", response_model=list[FeedbackItem], dependencies=[Depends(require_admin)],
            summary="Daftar umpan balik pengguna (terbaru dulu)")
def list_feedback(
    limit: int = Query(100, ge=1, le=1000),
    semua: bool = Query(False, description="True untuk ikut menampilkan yang sudah ditandai selesai"),
    store: Store = Depends(get_store),
    catalog: Catalog = Depends(get_catalog),
):
    nama = {m["id"]: m["nama"] for m in catalog.all()}
    return [
        {**f, "motif_id": f["tebakan"], "motif_nama": nama.get(f["tebakan"], f["tebakan"])}
        for f in store.list_feedback(limit, termasuk_selesai=semua)
    ]


@router.post("/feedback/{query_id}/selesai", response_model=OkResponse, dependencies=[Depends(require_admin)],
             summary="Tandai umpan balik sudah ditinjau (data tetap tersimpan untuk statistik)")
def mark_feedback_done(query_id: str, store: Store = Depends(get_store)):
    if not store.mark_feedback_done(query_id):
        raise HTTPException(404, "Umpan balik tidak ditemukan.")
    return OkResponse()


@router.get("/users", response_model=list[UserSummary], dependencies=[Depends(require_admin)],
            summary="Daftar akun kolektor terdaftar")
def list_users(store: Store = Depends(get_store)):
    return store.list_users()


@router.get("/activity", response_model=list[ActivityItem], dependencies=[Depends(require_admin)],
            summary="Log aktivitas pendaftaran, login, pindai, dan feedback (terbaru dulu)")
def list_activity(limit: int = Query(100, ge=1, le=500), store: Store = Depends(get_store)):
    return store.list_activity(limit)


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

# --- BATIKMATCH ADMIN GUARD HELPER ---
from typing import Any
from security_and_thresholds import ensure_admin_role as _bm_ensure_admin_role

def guard_admin_operation(user: Any) -> Any:
    _bm_ensure_admin_role(user)
    return user
# --- END ADMIN GUARD HELPER ---