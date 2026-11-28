"""Hitungan untuk menentukan ambang "motif tidak dikenal". Murni numpy, tanpa torch, jadi bisa diuji.

Idenya: ambang yang baik menerima foto dari motif yang ADA di galeri (kemiripan Top-1 tinggi)
dan menolak foto dari motif yang TIDAK ADA di galeri (kemiripan Top-1 rendah).
Foto "motif asing" disimulasikan dengan leave-one-class-out: tiap kelas bergiliran dikeluarkan dari galeri,
lalu foto TEST kelas itu dicari ke galeri yang tidak lagi memuat kelasnya.
"""
from __future__ import annotations

import numpy as np


def l2norm(m: np.ndarray) -> np.ndarray:
    m = np.atleast_2d(m).astype(np.float32)
    return m / np.clip(np.linalg.norm(m, axis=1, keepdims=True), 1e-12, None)


def hitung_distribusi(
    queries: np.ndarray, q_kelas: np.ndarray, galeri: np.ndarray, g_kelas: np.ndarray
) -> dict[str, np.ndarray]:
    """Kemiripan Top-1 tiap query.

    known   : terhadap galeri penuh (motifnya ada di galeri)
    benar   : apakah kelas Top-1 sama dengan kelas asli query (untuk known)
    unknown : leave-one-class-out (motifnya sengaja dikeluarkan dari galeri)
    """
    Q, G = l2norm(queries), l2norm(galeri)
    q_kelas, g_kelas = np.asarray(q_kelas), np.asarray(g_kelas)
    sim = Q @ G.T
    known = sim.max(axis=1)
    benar = g_kelas[sim.argmax(axis=1)] == q_kelas
    unknown = []
    for c in np.unique(q_kelas):
        sisa = g_kelas != c
        if sisa.any():
            unknown.append((Q[q_kelas == c] @ G[sisa].T).max(axis=1))
    return {"known": known, "benar": benar, "unknown": np.concatenate(unknown) if unknown else np.array([])}


def pilih_threshold(known: np.ndarray, unknown: np.ndarray) -> dict:
    """Ambang t (terima kalau skor >= t) yang memaksimalkan balanced accuracy antara
    'known diterima' dan 'unknown ditolak'. Balanced accuracy 0,5 = sama saja dengan menebak."""
    known, unknown = np.asarray(known), np.asarray(unknown)
    if len(known) == 0 or len(unknown) == 0:
        raise ValueError("Butuh minimal satu contoh known dan satu contoh unknown.")
    kandidat = np.unique(np.concatenate([known, unknown]))
    diterima = np.array([(known >= t).mean() for t in kandidat])
    ditolak = np.array([(unknown < t).mean() for t in kandidat])
    bal = (diterima + ditolak) / 2
    i = int(np.argmax(bal))
    return {
        "threshold": float(kandidat[i]),
        "balanced_accuracy": float(bal[i]),
        "known_diterima": float(diterima[i]),
        "unknown_ditolak": float(ditolak[i]),
    }


def ringkas(x: np.ndarray) -> dict[str, float]:
    x = np.asarray(x, dtype=float)
    q = np.quantile(x, [0.05, 0.25, 0.5, 0.75, 0.95])
    return {"n": int(len(x)), "min": float(x.min()), "p05": float(q[0]), "p25": float(q[1]),
            "median": float(q[2]), "p75": float(q[3]), "p95": float(q[4]), "max": float(x.max())}
