from __future__ import annotations

import re

from fastapi import APIRouter, Depends, HTTPException

from ..auth import create_token, hash_password, verify_password
from ..deps import get_store
from ..models.schemas import RegisterIn, UserAuthOut, UserLoginIn
from ..store import Store

router = APIRouter(prefix="/auth", tags=["Akun Kolektor"])
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@router.post("/register", response_model=UserAuthOut, status_code=201, summary="Daftar akun kolektor baru")
def register(body: RegisterIn, store: Store = Depends(get_store)):
    email = body.email.strip().lower()
    if not _EMAIL_RE.match(email):
        raise HTTPException(422, "Format email tidak valid.")
    nama = body.nama.strip()
    if len(nama) < 2:
        raise HTTPException(422, "Nama lengkap minimal 2 karakter.")
    if store.get_user_by_email(email):
        raise HTTPException(409, "Email sudah terdaftar. Silakan masuk.")

    user = store.create_user(email, nama, hash_password(body.password))
    store.log_activity("register", "Mendaftar akun kolektor baru", user_email=user["email"], user_nama=user["nama"])
    return UserAuthOut(
        token=create_token(user["email"], role="user"),
        email=user["email"],
        nama=user["nama"],
    )


@router.post("/login", response_model=UserAuthOut, summary="Masuk sebagai kolektor")
def login(body: UserLoginIn, store: Store = Depends(get_store)):
    email = body.email.strip().lower()
    user = store.get_user_by_email(email)
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Email atau kata sandi salah. Belum punya akun? Silakan daftar dulu.")
    store.touch_user_login(user["email"])
    store.log_activity("login", "Masuk ke akun kolektor", user_email=user["email"], user_nama=user["nama"])
    return UserAuthOut(
        token=create_token(user["email"], role="user"),
        email=user["email"],
        nama=user["nama"],
    )
