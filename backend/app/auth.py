"""Autentikasi sederhana dengan token HMAC dan hash kata sandi PBKDF2 (tanpa library tambahan).

Format token: base64url("<sub>|<kedaluwarsa_unix>|<role>").<tanda_tangan_hex>
Token lama 2 bagian ("<username>|<exp>") tetap diperlakukan sebagai role "admin".
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import time

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import settings

_bearer = HTTPBearer(auto_error=False)
_PBKDF2_ITERS = 120_000


def _sign(payload: str) -> str:
    return hmac.new(settings.secret_key.encode(), payload.encode(), hashlib.sha256).hexdigest()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("ascii"), _PBKDF2_ITERS)
    return f"{salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, expected_hex = stored.split("$", 1)
    except ValueError:
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("ascii"), _PBKDF2_ITERS)
    return hmac.compare_digest(dk.hex(), expected_hex)


def create_token(subject: str, role: str = "admin") -> str:
    exp = int(time.time() + settings.token_hours * 3600)
    payload = base64.urlsafe_b64encode(f"{subject}|{exp}|{role}".encode()).decode()
    return f"{payload}.{_sign(payload)}"


def verify_token_claims(token: str) -> tuple[str, str] | None:
    try:
        payload, sig = token.rsplit(".", 1)
        if not hmac.compare_digest(sig, _sign(payload)):
            return None
        parts = base64.urlsafe_b64decode(payload.encode()).decode().split("|")
        if len(parts) == 2:
            subject, exp = parts
            role = "admin"
        elif len(parts) == 3:
            subject, exp, role = parts
        else:
            return None
        if int(exp) < time.time():
            return None
        return subject, role
    except Exception:
        return None


def verify_token(token: str) -> str | None:
    claims = verify_token_claims(token)
    return claims[0] if claims else None


def check_credentials(username: str, password: str) -> bool:
    ok_user = hmac.compare_digest(username, settings.admin_username)
    ok_pass = hmac.compare_digest(password, settings.admin_password)
    return ok_user and ok_pass


def require_admin(cred: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> str:
    claims = verify_token_claims(cred.credentials) if cred else None
    if not claims or claims[1] != "admin":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi admin tidak valid atau sudah habis. Silakan login lagi.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return claims[0]


def optional_claims(cred: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> tuple[str, str] | None:
    """Kembalikan (subject, role) bila request membawa token valid, selain itu None (tamu)."""
    return verify_token_claims(cred.credentials) if cred else None
