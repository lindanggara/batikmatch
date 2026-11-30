"""Bentuk data request/response. Mengikuti yang sudah dipakai frontend."""
from __future__ import annotations

from pydantic import BaseModel, Field




class EvaluasiKelas(BaseModel):
    ap: float | None = Field(None, description="Average Precision kelas pada test set")
    p_at_5: float | None = Field(None, description="Precision@5 kelas pada test set")
    p_at_10: float | None = Field(None, description="Precision@10 kelas pada test set")
    top1_benar: float | None = Field(None, description="Akurasi Top-1 kelas pada test set")
    n_query: int | None = Field(None, description="Jumlah query uji kelas tersebut")
    tingkat_keandalan: str | None = Field(
        None, description="tinggi (AP>=0.8), menengah (0.6<=AP<0.8), atau perlu_verifikasi (AP<0.6)"
    )


class Motif(BaseModel):
    id: str = Field(examples=["kawung"])
    label: str = Field("", description="Nama kelas di dataset", examples=["Batik Kawung"])
    nama: str = Field(examples=["Batik Kawung"])
    daerah: str = Field(examples=["Yogyakarta"])
    aliran: str = ""
    ciri: str = ""
    sejarah: str = ""
    anatomi: str = ""
    filosofi: str = ""
    pakem: str = ""
    busana: str = ""
    deskripsi: str = ""
    draf: bool = Field(False, description="True kalau info motif masih draf dan perlu dicek")
    gambar: str | None = Field(None, description="Path gambar contoh, relatif ke base URL API", examples=["/images/kawung"])
    jumlah_gambar: int = 0
    tambahan: bool = Field(False, description="True kalau motif ditambahkan admin, bukan bawaan dataset")
    evaluasi_kelas: EvaluasiKelas | None = None


class MotifMirip(BaseModel):
    motif: Motif
    peringkat: int = Field(description="Peringkat motif ini (tebakan utama = 1, jadi mulai dari 2)", examples=[2])
    skor: float = Field(description="Cosine similarity mentah, BUKAN persentase", examples=[0.35])
    label: str | None = Field(None, description="Hanya untuk model baseline. Model CNN: null", examples=["Cukup mirip"])


class SearchResponse(BaseModel):
    query_id: str
    model: str = Field(examples=["histogram"])
    tebakan: Motif | None = Field(None, description="Motif dengan skor tertinggi. null kalau galeri kosong")
    skor: float | None = Field(
        None, description="Cosine similarity mentah tebakan utama. Bukan persentase dan bukan peluang benar", examples=[0.39]
    )
    yakin: bool | None = Field(
        None,
        description="False = motif kemungkinan tidak ada di koleksi (skor < threshold). "
        "null = fitur belum aktif karena threshold model ini belum dikalibrasi",
    )
    threshold: float | None = Field(None, description="Ambang 'motif tidak dikenal'. null = belum dikalibrasi")
    mirip: list[MotifMirip]


class PredictResponse(SearchResponse):
    """Sama dengan SearchResponse, ditambah field yang sudah dipakai frontend (pencarianLokal.js)."""
    class_id: str | None = Field(None, description="Sama dengan tebakan.id", examples=["kawung"])
    confidence: float | None = Field(None, description="Sama dengan skor. Nama dipertahankan untuk frontend lama; ini bukan peluang", examples=[0.39])


class FeedbackIn(BaseModel):
    query_id: str
    cocok: bool


class OkResponse(BaseModel):
    ok: bool = True


class LoginIn(BaseModel):
    username: str
    password: str


class LoginOut(BaseModel):
    token: str
    username: str


class RegisterIn(BaseModel):
    nama: str = Field(min_length=2, max_length=60)
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=6, max_length=128)


class UserLoginIn(BaseModel):
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=1, max_length=128)


class UserAuthOut(BaseModel):
    token: str
    email: str
    nama: str
    role: str = "user"


class AdminStats(BaseModel):
    total_queries: int
    total_motifs: int
    total_users: int = 0
    feedback_positif: int
    feedback_negatif: int
    pencarian_tidak_dikenal: int


class UserSummary(BaseModel):
    id: int
    email: str
    nama: str
    created_at: str
    last_login_at: str | None = None
    total_aktivitas: int = 0


class ActivityItem(BaseModel):
    id: int
    created_at: str
    user_email: str | None = None
    user_nama: str | None = None
    aksi: str
    detail: str = ""


class FeedbackItem(BaseModel):
    query_id: str
    cocok: bool
    created_at: str
    selesai: bool
    motif_id: str | None = Field(None, description="Motif yang ditebak sistem")
    motif_nama: str | None = None
    skor: float | None = None
    yakin: bool
    model: str


class MotifCreate(BaseModel):
    nama: str = Field(min_length=2, max_length=60)
    daerah: str = Field(min_length=2, max_length=80)
    deskripsi: str = Field("", max_length=2000)
    ciri: str = Field("", max_length=500)


class ModelInfo(BaseModel):
    id: str
    nama: str
    jenis: str
    jumlah_galeri: int
    threshold: float | None = Field(None, description="null = 'motif tidak dikenal' belum aktif untuk model ini")
    default: bool


class DatasetStats(BaseModel):
    total_motif: int
    total_gambar: int
    per_motif: dict[str, int] = Field(description="Jumlah gambar per id motif (TRAIN + TEST)")
    train: dict[str, int] = {}
    test: dict[str, int] = {}
    ringkasan: dict = Field({}, description="Angka lain dari dataset_stats.json (duplikat dikeluarkan, dsb.)")
    sumber: str


class Health(BaseModel):
    status: str
    models: list[str]
    default_model: str
    galeri: int = Field(description="Jumlah gambar di galeri model default")
    peringatan: list[str] = []
