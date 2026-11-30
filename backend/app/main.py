"""BatikMatch API.

Jalankan dari folder backend:
    uvicorn app.main:app --reload
Dokumentasi otomatis: http://localhost:8000/docs
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .catalog import Catalog
from .config import settings
from .engine import SearchEngine
from .routes import admin, auth, meta, motifs, search
from .store import Store

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Semua yang berat dimuat SEKALI di sini, bukan di tiap request.
    store = Store(settings.database_path)
    catalog = Catalog(store)
    engine = SearchEngine()
    engine.load(store.list_uploads(), catalog.resolve)
    app.state.store = store
    app.state.engine = engine
    app.state.catalog = catalog
    yield
    store.close()


app = FastAPI(
    title="BatikMatch API",
    description="Pencocokan dan pencarian motif batik berbasis citra digital.",
    version="0.1.0",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?" if settings.cors_allow_localhost else None,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (meta.router, search.router, motifs.router, admin.router, auth.router):
    app.include_router(r)


# --- BATIKMATCH SECURITY & MODEL REFINEMENTS HOOK ---
import sys as _sys
from pathlib import Path as _Path
_BACKEND_ROOT = str(_Path(__file__).resolve().parents[1])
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
        wire_security_into_app,
    )
    from model_refinements import (
        compute_classification_report,
        l2_normalize,
        predict_with_ood_guard,
        rank_similar_embeddings,
        tta_predict_probs,
    )
    if 'app' in globals():
        wire_security_into_app(app)
except Exception as _exc:
    print(f'[BatikMatch] Peringatan hook modul tambahan: {_exc}')
# --- END HOOK ---