import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { KATALOG } from "../../data/katalogMotif";
import { downloadFile, loadAdminConfig, loadUserPrefs, readStoredArray, toCsv } from "./extrasStorage";

const IMG_ADMIN = "/motif/banner-admin.jpg";
const IMG_DC = "/motif/banner-datacenter.jpg";

function formatBytes(text) {
  const bytes = new Blob([text]).size;
  if (bytes < 1024) return bytes + " B";
  return (bytes / 1024).toFixed(1) + " KB";
}

export default function ReportModule() {
  const { isAdmin, user } = useAuth();
  const { tampilkanToast } = useToast();

  const stats = useMemo(() => {
    const history = readStoredArray([
      "batikmatch_riwayat_v1",
      "batiklens_riwayat_v1",
      "batikmatch_history",
      "batikmatch_riwayat",
    ]);

    const emailKey = user?.email ? "batiklens:favorit-lokal:" + String(user.email).toLowerCase() : null;
    const favorites = readStoredArray([
      ...(emailKey ? [emailKey] : []),
      "batiklens:favorit-lokal",
      "batiklens_favorites",
      "batikmatch_favorit_v1",
      "batikmatch_favorites",
    ]);

    const feedbacks = readStoredArray(["batikmatch_feedback_v1"]);
    const catalog = Array.isArray(KATALOG) ? KATALOG : [];

    const catalogCsvContent = toCsv(
      catalog.map((m, i) => ({
        no: i + 1,
        nama_motif: m?.nama || m?.title || "Motif #" + (i + 1),
        asal_daerah: m?.asal || m?.daerah || "Nusantara",
      }))
    );

    const userJsonContent = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        role: isAdmin ? "admin" : "user",
        pengguna: user?.nama || (isAdmin ? "Admin" : "Pengguna"),
        ringkasan: {
          riwayatPemindaian: history.length,
          koleksiFavorit: favorites.length,
          umpanBalik: feedbacks.length,
          motifKatalog: catalog.length,
        },
        riwayat: history,
        favorit: favorites,
        preferensi: loadUserPrefs(),
      },
      null,
      2
    );

    const adminAuditJsonContent = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        scope: "admin_system_audit",
        admin: user?.nama || "Admin",
        konfigurasiModel: loadAdminConfig(),
        totalKelasMotif: catalog.length,
        totalRiwayatTercatat: history.length,
        totalFavoritTersimpan: favorites.length,
        totalUmpanBalik: feedbacks.length,
      },
      null,
      2
    );

    return {
      historyCount: history.length,
      favoritesCount: favorites.length,
      feedbackCount: feedbacks.length,
      catalogCount: catalog.length,
      catalogCsvContent,
      userJsonContent,
      adminAuditJsonContent,
    };
  }, [isAdmin, user]);

  const items = useMemo(() => {
    const base = [
      {
        id: "catalog-csv",
        badge: "CSV",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        title: isAdmin ? "Rekap Katalog Motif & Wilayah (CSV)" : "Daftar Motif Batik Referensi (CSV)",
        desc: isAdmin
          ? "Tabel daftar kelas motif dan daerah asal untuk keperluan kurasi."
          : "Tabel daftar motif batik yang tersedia di katalog referensi.",
        meta: stats.catalogCount + " motif • " + formatBytes(stats.catalogCsvContent),
        onDownload: () => {
          downloadFile(
            isAdmin ? "batikmatch-katalog-admin.csv" : "batikmatch-katalog-motif.csv",
            stats.catalogCsvContent,
            "text/csv;charset=utf-8;"
          );
          tampilkanToast?.("Berkas CSV berhasil diunduh.");
        },
      },
      {
        id: "summary-json",
        badge: "JSON",
        badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
        title: isAdmin ? "Ringkasan Metrik & Aktivitas (JSON)" : "Laporan Aktivitas & Preferensi Saya (JSON)",
        desc: isAdmin
          ? "Rekap jumlah riwayat, favorit, umpan balik, dan konfigurasi aktif."
          : "Berisi riwayat pindai, koleksi favorit, dan preferensi tampilan akun Anda.",
        meta: stats.historyCount + " riwayat • " + stats.favoritesCount + " favorit • " + stats.feedbackCount + " feedback • " + formatBytes(stats.userJsonContent),
        onDownload: () => {
          downloadFile(
            isAdmin ? "batikmatch-ringkasan-sistem.json" : "batikmatch-laporan-saya.json",
            stats.userJsonContent,
            "application/json"
          );
          tampilkanToast?.("Berkas JSON berhasil diunduh.");
        },
      },
    ];

    if (isAdmin) {
      base.push({
        id: "admin-audit-json",
        badge: "ADMIN",
        badgeClass: "bg-[#432912]/10 text-[#432912] border-[#432912]/25",
        title: "Laporan Audit Konfigurasi & Parameter Model (JSON)",
        desc: "Khusus Admin: ringkasan parameter ambang skor dan status data sistem.",
        meta: "Khusus Admin • " + formatBytes(stats.adminAuditJsonContent),
        onDownload: () => {
          downloadFile(
            "batikmatch-audit-admin.json",
            stats.adminAuditJsonContent,
            "application/json"
          );
          tampilkanToast?.("Laporan audit admin berhasil diunduh.");
        },
      });
    }

    return base;
  }, [isAdmin, stats, tampilkanToast]);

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
                {isAdmin ? "Laporan Sistem" : "Laporan Saya"}
              </span>
              <span className="rounded-full bg-[#85522F] px-2.5 py-0.5 text-[11px] font-bold text-white">
                {isAdmin ? "Mode Admin" : "Mode User"}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white">
              {isAdmin ? "Pusat Unduhan Laporan Sistem" : "Unduhan Data & Aktivitas Saya"}
            </h1>
            <p className="text-xs text-white/95">
              {isAdmin
                ? "Unduh rekap data katalog, ringkasan aktivitas, dan berkas parameter konfigurasi admin."
                : "Unduh daftar motif referensi dan ringkasan riwayat, favorit, serta preferensi akun Anda."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to={isAdmin ? "/data-center" : "/riwayat"}
              className="rounded-xl border border-white/50 bg-white/95 px-4 py-2.5 text-xs font-bold text-[#2B170A] shadow-sm transition hover:bg-white"
            >
              {isAdmin ? "Buka Data Center" : "Lihat Riwayat"}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-4">
          <p className="text-[11px] font-bold tracking-wider text-[#6E5440] uppercase">Riwayat Pindai</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#2B170A]">{stats.historyCount}</p>
        </div>
        <div className="rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-4">
          <p className="text-[11px] font-bold tracking-wider text-[#6E5440] uppercase">Koleksi Favorit</p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#2B170A]">{stats.favoritesCount}</p>
        </div>
        <div className="rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-4">
          <p className="text-[11px] font-bold tracking-wider text-[#6E5440] uppercase">
            {isAdmin ? "Umpan Balik Tercatat" : "Motif Katalog"}
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#2B170A]">
            {isAdmin ? stats.feedbackCount : stats.catalogCount}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-4 sm:flex-row sm:items-center sm:px-5"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span
                className={"flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-[11px] font-extrabold " + item.badgeClass}
              >
                {item.badge}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#2B170A]">{item.title}</p>
                <p className="mt-0.5 truncate text-xs text-[#6E5440]">{item.desc}</p>
                <p className="mt-1 text-[11px] font-semibold text-[#85522F]">{item.meta}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={item.onDownload}
              className="shrink-0 rounded-xl bg-[#85522F] px-4 py-2 text-xs font-bold text-white transition hover:brightness-105"
            >
              Unduh
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}