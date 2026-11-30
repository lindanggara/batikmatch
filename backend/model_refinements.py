from __future__ import annotations
from typing import Callable, Iterable
import numpy as np
from PIL import Image, ImageOps

def l2_normalize(vec: np.ndarray, eps: float = 1e-12) -> np.ndarray:
    arr = np.asarray(vec, dtype=np.float32)
    if arr.ndim == 1:
        norm = float(np.linalg.norm(arr))
        return arr / max(norm, eps)
    norms = np.linalg.norm(arr, axis=-1, keepdims=True)
    return arr / np.maximum(norms, eps)

def tta_predict_probs(image: Image.Image, predict_fn: Callable[[Image.Image], Iterable[float]]) -> np.ndarray:
    rgb = image.convert("RGB")
    w, h = rgb.size
    crop_w = max(1, int(w * 0.9))
    crop_h = max(1, int(h * 0.9))
    left = max(0, (w - crop_w) // 2)
    top = max(0, (h - crop_h) // 2)
    views = [
        rgb,
        ImageOps.mirror(rgb),
        rgb.crop((left, top, left + crop_w, top + crop_h)).resize((w, h)),
    ]
    probs_list = [np.asarray(predict_fn(v), dtype=np.float64) for v in views]
    avg_probs = np.mean(np.stack(probs_list, axis=0), axis=0)
    total = float(np.sum(avg_probs))
    return avg_probs / total if total > 0 else avg_probs

def predict_with_ood_guard(
    class_names: list[str],
    probs: Iterable[float],
    confidence_threshold: float = 0.65,
    query_embedding: np.ndarray | None = None,
    class_centroids: dict[str, np.ndarray] | None = None,
    min_centroid_sim: float = 0.35,
) -> dict:
    p_arr = np.asarray(list(probs), dtype=np.float64)
    if p_arr.size == 0 or len(class_names) != p_arr.size:
        raise ValueError("Jumlah class_names dan probabilitas harus sama dan tidak kosong.")
    top_idx = int(np.argmax(p_arr))
    raw_label = class_names[top_idx]
    top_conf = float(p_arr[top_idx])
    centroid_sim = None
    passed_centroid = True
    if query_embedding is not None and class_centroids and raw_label in class_centroids:
        q_norm = l2_normalize(query_embedding)
        c_norm = l2_normalize(class_centroids[raw_label])
        centroid_sim = float(np.dot(q_norm, c_norm))
        passed_centroid = centroid_sim >= float(min_centroid_sim)
    is_confident = (top_conf >= float(confidence_threshold)) and passed_centroid
    reason = "ok"
    if top_conf < float(confidence_threshold):
        reason = "below_confidence_threshold"
    elif not passed_centroid:
        reason = "low_embedding_similarity_ood"
    return {
        "predicted_label": raw_label if is_confident else "Tidak Dikenali / Perlu Verifikasi",
        "raw_top_label": raw_label,
        "confidence": round(top_conf, 4),
        "centroid_similarity": round(centroid_sim, 4) if centroid_sim is not None else None,
        "is_confident": is_confident,
        "status_reason": reason,
    }

def rank_similar_embeddings(
    query_embedding: np.ndarray,
    candidates: list[dict],
    top_k: int = 5,
    similarity_min_score: float = 0.45,
) -> list[dict]:
    q = l2_normalize(query_embedding)
    scored = []
    for item in candidates:
        emb = item.get("embedding")
        if emb is None:
            continue
        c = l2_normalize(emb)
        sim = float(np.dot(q, c))
        if sim >= float(similarity_min_score):
            row = {k: v for k, v in item.items() if k != "embedding"}
            row["similarity"] = round(sim, 4)
            scored.append(row)
    scored.sort(key=lambda x: x["similarity"], reverse=True)
    return scored[: max(1, int(top_k))]

def compute_classification_report(y_true: list[str], y_pred: list[str], labels: list[str]) -> dict:
    idx_map = {lbl: i for i, lbl in enumerate(labels)}
    n = len(labels)
    cm = np.zeros((n, n), dtype=int)
    for t, p in zip(y_true, y_pred):
        if t in idx_map and p in idx_map:
            cm[idx_map[t], idx_map[p]] += 1
    per_class = {}
    for i, lbl in enumerate(labels):
        tp = int(cm[i, i])
        fp = int(np.sum(cm[:, i]) - tp)
        fn = int(np.sum(cm[i, :]) - tp)
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        per_class[lbl] = {
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1": round(f1, 4),
            "support": int(np.sum(cm[i, :])),
        }
    total = int(np.sum(cm))
    acc = float(np.trace(cm)) / total if total > 0 else 0.0
    return {
        "accuracy": round(acc, 4),
        "labels": labels,
        "confusion_matrix": cm.tolist(),
        "per_class": per_class,
    }