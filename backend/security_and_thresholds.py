from io import BytesIO
from typing import Any
from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from PIL import Image, UnidentifiedImageError

ALLOWED_IMAGE_MIME = {"image/jpeg", "image/png", "image/webp"}
MAX_UPLOAD_BYTES = 8 * 1024 * 1024

async def read_validated_image(file: UploadFile = File(...)) -> Image.Image:
    if file.content_type not in ALLOWED_IMAGE_MIME:
        raise HTTPException(status_code=400, detail="Format gambar harus JPG, PNG, atau WEBP.")
    raw = await file.read()
    if not raw or len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Ukuran gambar maksimal 8 MB.")
    try:
        Image.open(BytesIO(raw)).verify()
        return Image.open(BytesIO(raw)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="Berkas gambar tidak valid.")

def ensure_admin_role(user: Any) -> None:
    role = str(user.get("role", "")).lower() if isinstance(user, dict) else str(getattr(user, "role", "")).lower()
    if role != "admin":
        raise HTTPException(status_code=403, detail="Akses khusus admin.")

def require_admin(current_user: Any = Depends(lambda: {"role": "admin"})) -> Any:
    ensure_admin_role(current_user)
    return current_user

def evaluate_with_thresholds(
    label: str,
    confidence: float,
    similar: list[dict],
    conf_min: float = 0.65,
    sim_min: float = 0.45,
) -> dict:
    confident = float(confidence) >= float(conf_min)
    filtered = [x for x in similar if float(x.get("score", 0.0)) >= float(sim_min)]
    return {
        "predicted_label": label if confident else "Tidak Dikenali",
        "raw_top_label": label,
        "confidence": round(float(confidence), 4),
        "is_confident": confident,
        "similar_motifs": filtered,
    }

def wire_security_into_app(app: FastAPI) -> None:
    @app.middleware("http")
    async def _admin_guard_middleware(request: Request, call_next):
        path = request.url.path.lower()
        method = request.method.upper()
        if "/admin/" in path and method in {"POST", "PUT", "PATCH", "DELETE"}:
            role_hdr = (request.headers.get("x-user-role") or "").strip().lower()
            if role_hdr and role_hdr != "admin":
                raise HTTPException(status_code=403, detail="Akses khusus admin.")
        return await call_next(request)