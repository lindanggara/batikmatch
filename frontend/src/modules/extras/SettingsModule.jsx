import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { KATALOG } from "../../data/katalogMotif";
import {
  DEFAULT_ADMIN_CFG,
  DEFAULT_USER_PREFS,
  loadAdminConfig,
  loadUserPrefs,
  readStoredArray,
  saveAdminConfig,
  saveUserPrefs,
} from "./extrasStorage";

const IMG_ADMIN = "/motif/banner-admin.jpg";
const IMG_DC = "/motif/banner-datacenter.jpg";

function ToggleRow({ title, desc, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#EFE8DF] py-3.5 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-bold text-[#2B170A]">{title}</p>
        <p className="mt-0.5 text-xs text-[#6E5440]">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={"relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors " + (checked ? "bg-[#85522F]" : "bg-[#D8CFC4]")}
      >
        <span
          className={"pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition " + (checked ? "translate-x-5" : "translate-x-0")}
        />
      </button>
    </div>
  );
}

export default function SettingsModule() {
  const { isAdmin, user } = useAuth();
  const { tampilkanToast } = useToast();

  const [prefs, setPrefs] = useState(() => loadUserPrefs());
  const [adminCfg, setAdminCfg] = useState(() => loadAdminConfig());
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    saveUserPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    saveAdminConfig(adminCfg);
  }, [adminCfg]);

  useEffect(() => {
    if (!confirmReset) return;
    const t = setTimeout(() => setConfirmReset(false), 3500);
    return () => clearTimeout(t);
  }, [confirmReset]);

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setPrefs({ ...DEFAULT_USER_PREFS });
    setAdminCfg({ ...DEFAULT_ADMIN_CFG });
    saveUserPrefs(DEFAULT_USER_PREFS);
    saveAdminConfig(DEFAULT_ADMIN_CFG);
    tampilkanToast?.(
      isAdmin
        ? "Parameter sistem dikembalikan ke nilai awal."
        : "Preferensi tampilan dikembalikan ke nilai awal."
    );
  };

  const displayName = user?.nama || (isAdmin ? "Kurator Wastra" : "Pengguna");
  const emailText = user?.email || (isAdmin ? "admin@batikmatch.local" : "kolektor@batikmatch.local");
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join("") || (isAdmin ? "AD" : "US");

  const historyCount = readStoredArray(["batikmatch_riwayat_v1", "batiklens_riwayat_v1"]).length;
  const emailKey = user?.email ? "batiklens:favorit-lokal:" + String(user.email).toLowerCase() : null;
  const favCount = readStoredArray([
    ...(emailKey ? [emailKey] : []),
    "batiklens:favorit-lokal",
    "batiklens_favorites",
  ]).length;
  const catalogCount = Array.isArray(KATALOG) ? KATALOG.length : 15;

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <div className="relative overflow-hidden rounded-3xl border border-[#D8B898]/80 bg-[#2B170A] p-6 text-white">
        <img
          src={IMG_ADMIN}
          alt=""
          aria-hidden="true"
          onError={(e) => {
            if (!e.currentTarget.dataset.fb) {
              e.currentTarget.dataset.fb = "1";
              e.currentTarget.src = IMG_DC;
            }
          }}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#2B170A]/70 via-[#2B170A]/35 to-transparent"
        />
        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5 [text-shadow:0_2px_10px_rgba(43,23,10,0.85)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#2B170A]/75 px-3 py-0.5 text-[11px] font-bold text-[#F5D6C3]">
                {isAdmin ? "Panel Admin • Kalibrasi" : "Akun Pengguna • Preferensi"}
              </span>
              <span className="rounded-full bg-[#85522F] px-2.5 py-0.5 text-[11px] font-bold text-white">
                {isAdmin ? "Mode Admin" : "Mode User"}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white">
              {isAdmin ? "Pengaturan Sistem & Evaluasi" : "Pengaturan Preferensi Saya"}
            </h1>
            <p className="text-xs text-white/95">
              {isAdmin
                ? "Atur ambang batas evaluasi model, diagnostik cache, dan akses audit admin."
                : "Sesuaikan kenyamanan tampilan hasil pindai, jumlah motif mirip, dan data lokal akun Anda."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-[#2B170A]/70 px-3.5 py-2 text-xs font-bold text-emerald-200 backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Tersimpan Otomatis
            </span>
          </div>
        </div>
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="rounded-3xl bg-[#3B210E] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md p-5 text-white shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-sm font-extrabold text-white">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold text-white">{displayName}</p>
                <p className="truncate text-xs text-white/75">{emailText}</p>
                <span className="mt-2 inline-block rounded-md bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {isAdmin ? "Administrator" : "Pengguna Aktif"}
                </span>
              </div>
            </div>

            {!isAdmin && (
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/15 pt-3.5 text-center">
                <div className="rounded-xl bg-white/10 py-2">
                  <p className="text-sm font-extrabold text-white">{historyCount}</p>
                  <p className="text-[10px] text-white/75">Riwayat</p>
                </div>
                <div className="rounded-xl bg-white/10 py-2">
                  <p className="text-sm font-extrabold text-white">{favCount}</p>
                  <p className="text-[10px] text-white/75">Favorit</p>
                </div>
                <div className="rounded-xl bg-white/10 py-2">
                  <p className="text-sm font-extrabold text-white">{catalogCount}</p>
                  <p className="text-[10px] text-white/75">Katalog</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between space-y-4 rounded-3xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#2B170A]">
                  {isAdmin ? "Diagnostik & Pintasan Admin" : "Data Lokal & Pintasan"}
                </h2>
                <span className="rounded-md bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-bold text-[#85522F]">
                  {isAdmin ? "ADMIN" : "USER"}
                </span>
              </div>

              {isAdmin ? (
                <div className="divide-y divide-[#EFE8DF] text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#6E5440]">Ambang Aktif</span>
                    <span className="font-bold text-[#2B170A]">
                      {Math.round(adminCfg.confidenceThreshold * 100)}% / {Math.round(adminCfg.similarityMinScore * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#6E5440]">Cakupan Dataset</span>
                    <Link to="/data-center" className="font-bold text-[#85522F] hover:underline">
                      Buka Data Center
                    </Link>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#6E5440]">Audit & Ekspor</span>
                    <Link to="/laporan" className="font-bold text-[#85522F] hover:underline">
                      Buka Laporan
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#EFE8DF] text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#6E5440]">Simpan Preferensi</span>
                    <span className="font-bold text-[#2B170A]">Peramban Lokal</span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#6E5440]">Koleksi & Riwayat</span>
                    <Link to="/favorit" className="font-bold text-[#85522F] hover:underline">
                      Lihat Favorit
                    </Link>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#6E5440]">Unduh Rekap Saya</span>
                    <Link to="/laporan" className="font-bold text-[#85522F] hover:underline">
                      Buka Laporan
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#EFE8DF] bg-[#FAF8F5] px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2B170A]">
                  {isAdmin ? "Reset Parameter Sistem" : "Reset Preferensi Lokal"}
                </p>
                <p className="text-[11px] text-[#6E5440]">
                  {isAdmin ? "Kembalikan ambang skor ke standar." : "Kembalikan pengaturan ke bawaan."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetClick}
                className={"shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition " + (confirmReset ? "bg-rose-600 text-white shadow-xs" : "border border-[#E8DFD5] bg-white text-[#85522F] hover:bg-[#F3ECE4]")}
              >
                {confirmReset ? "Yakin Reset?" : "Reset"}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:col-span-7">
          {!isAdmin ? (
            <div className="flex h-full flex-col justify-between gap-5 rounded-3xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-6">
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#2B170A]">Preferensi Pemindaian & Tampilan</h2>
                  <p className="mt-0.5 text-xs text-[#6E5440]">
                    Perubahan langsung tersimpan otomatis untuk pengalaman pindai & jelajah motif Anda.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EFE8DF] bg-[#FAF8F5]/60 px-4">
                  <ToggleRow
                    title="Tampilkan Lencana Keyakinan"
                    desc="Tampilkan indikator skor kecocokan pada hasil pemindaian motif."
                    checked={!!prefs.showConfidenceBadge}
                    onChange={(val) => setPrefs((p) => ({ ...p, showConfidenceBadge: val }))}
                  />
                  <ToggleRow
                    title="Tata Letak Kartu Ringkas"
                    desc="Padatkan jarak antar kartu agar lebih banyak motif terlihat di layar."
                    checked={!!prefs.compactCards}
                    onChange={(val) => setPrefs((p) => ({ ...p, compactCards: val }))}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#2B170A]">
                      Jumlah Motif Mirip
                    </label>
                    <select
                      value={prefs.topK}
                      onChange={(e) => setPrefs((p) => ({ ...p, topK: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-[#E2D9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-semibold text-[#2B170A] outline-none focus:border-[#85522F]"
                    >
                      <option value={3}>3 Motif Teratas</option>
                      <option value={5}>5 Motif Teratas</option>
                      <option value={8}>8 Motif Teratas</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#2B170A]">
                      Rasio Bingkai Potong
                    </label>
                    <select
                      value={prefs.cropRatioLabel}
                      onChange={(e) => setPrefs((p) => ({ ...p, cropRatioLabel: e.target.value }))}
                      className="w-full rounded-xl border border-[#E2D9CE] bg-[#FAF8F5] px-3.5 py-2.5 text-xs font-semibold text-[#2B170A] outline-none focus:border-[#85522F]"
                    >
                      <option value="1:1 (Fokus Pola)">1:1 (Fokus Pola)</option>
                      <option value="4:3 (Kain Penuh)">4:3 (Kain Penuh)</option>
                      <option value="Bebas">Bebas</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#EFE8DF] bg-[#FAF8F5] p-4 sm:flex-row sm:items-center">
                <p className="text-xs text-[#2B170A]">
                  Hasil pindai memakai <span className="font-bold">Top-{prefs.topK}</span> motif mirip, bingkai <span className="font-bold">{prefs.cropRatioLabel}</span>, lencana skor <span className="font-bold">{prefs.showConfidenceBadge ? "ditampilkan" : "disembunyikan"}</span>, dan tampilan kartu <span className="font-bold">{prefs.compactCards ? "padat" : "normal"}</span>.
                </p>
                <Link
                  to="/studio"
                  className="shrink-0 rounded-xl bg-[#85522F] px-4 py-2.5 text-xs font-bold text-white transition hover:brightness-105"
                >
                  Buka Studio Pindai
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between gap-5 rounded-3xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#2B170A]">Kalibrasi & Parameter Evaluasi</h2>
                    <p className="mt-0.5 text-xs text-[#6E5440]">
                      Khusus Admin: atur ambang skor klasifikasi dan batas kemiripan motif serupa.
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-bold text-[#85522F]">
                    Parameter Admin
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 rounded-2xl border border-[#EFE8DF] bg-[#FAF8F5]/70 p-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#2B170A]">Ambang Keyakinan Minimum</label>
                      <span className="rounded-md border border-[#E8DFD5] bg-white px-2 py-0.5 text-xs font-extrabold text-[#85522F]">
                        {Math.round(adminCfg.confidenceThreshold * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.3"
                      max="0.95"
                      step="0.05"
                      value={adminCfg.confidenceThreshold}
                      onChange={(e) =>
                        setAdminCfg((c) => ({ ...c, confidenceThreshold: Number(e.target.value) }))
                      }
                      className="w-full accent-[#85522F]"
                    />
                    <p className="text-[11px] text-[#6E5440]">
                      Batas bawah skor agar prediksi dianggap yakin.
                    </p>
                  </div>

                  <div className="space-y-2 rounded-2xl border border-[#EFE8DF] bg-[#FAF8F5]/70 p-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-[#2B170A]">Skor Kemiripan Minimum</label>
                      <span className="rounded-md border border-[#E8DFD5] bg-white px-2 py-0.5 text-xs font-extrabold text-[#85522F]">
                        {Math.round(adminCfg.similarityMinScore * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.2"
                      max="0.9"
                      step="0.05"
                      value={adminCfg.similarityMinScore}
                      onChange={(e) =>
                        setAdminCfg((c) => ({ ...c, similarityMinScore: Number(e.target.value) }))
                      }
                      className="w-full accent-[#85522F]"
                    />
                    <p className="text-[11px] text-[#6E5440]">
                      Filter minimal kemiripan untuk daftar motif serupa.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EFE8DF] bg-[#FAF8F5] p-4 text-xs">
                <span className="text-[#6E5440]">
                  Perlu kelola kelas dataset atau moderasi umpan balik?
                </span>
                <Link
                  to="/admin"
                  className="rounded-xl bg-[#85522F] px-3.5 py-2 font-bold text-white transition hover:brightness-105"
                >
                  Buka Dashboard Admin
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}