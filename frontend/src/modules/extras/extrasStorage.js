const PREF_KEY = "batikmatch_user_prefs_v1";
const ADMIN_CFG_KEY = "batikmatch_admin_cfg_v1";

export const DEFAULT_USER_PREFS = {
  topK: 5,
  cropRatioLabel: "1:1 (Fokus Pola)",
  showConfidenceBadge: true,
  compactCards: false,
};

export const DEFAULT_ADMIN_CFG = {
  confidenceThreshold: 0.65,
  similarityMinScore: 0.45,
  autoValidateDataset: true,
  auditRetentionDays: 30,
};

export function loadUserPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    return raw ? { ...DEFAULT_USER_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_USER_PREFS };
  } catch {
    return { ...DEFAULT_USER_PREFS };
  }
}

export function saveUserPrefs(prefs) {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch {}
}

export function loadAdminConfig() {
  try {
    const raw = localStorage.getItem(ADMIN_CFG_KEY);
    return raw ? { ...DEFAULT_ADMIN_CFG, ...JSON.parse(raw) } : { ...DEFAULT_ADMIN_CFG };
  } catch {
    return { ...DEFAULT_ADMIN_CFG };
  }
}

export function saveAdminConfig(cfg) {
  try {
    localStorage.setItem(ADMIN_CFG_KEY, JSON.stringify(cfg));
  } catch {}
}

export function readStoredArray(keys) {
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.items)) return parsed.items;
    } catch {}
  }
  return [];
}

export function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toCsv(rows) {
  if (!rows || rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escapeCell = (val) => {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };
  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(",")),
  ];
  return lines.join("\r\n");
}

export function getScanRequestParams() {
  const prefs = loadUserPrefs();
  const cfg = loadAdminConfig();
  return {
    top_k: Number(prefs?.topK ?? 5),
    crop_ratio_label: String(prefs?.cropRatioLabel ?? '1:1 (Fokus Pola)'),
    confidence_threshold: Number(cfg?.confidenceThreshold ?? 0.65),
    similarity_min_score: Number(cfg?.similarityMinScore ?? 0.45),
  };
}