import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { KATALOG } from "../../data/katalogMotif";

const IMG_DC = "/motif/banner-datacenter.jpg";
const IMG_ADMIN = "/motif/banner-admin.jpg";

export default function DataCenterModule() {
  const { isAdmin } = useAuth();

  const summary = useMemo(() => {
    const list = Array.isArray(KATALOG) ? KATALOG : [];
    const counts = {};
    list.forEach((item) => {
      const r = item?.asal || item?.daerah || item?.region || "Nusantara";
      counts[r] = (counts[r] || 0) + 1;
    });
    const sortedRegions = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const maxCount = sortedRegions.length > 0 ? sortedRegions[0][1] : 1;

    return {
      totalMotif: list.length,
      totalRegion: sortedRegions.length,
      topRegions: sortedRegions.slice(0, 6),
      maxCount,
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <div className="relative overflow-hidden rounded-3xl border border-[#D8B898]/80 bg-[#2B170A] p-6 text-white">
        <img
          src={IMG_DC}
          alt=""
          aria-hidden="true"
          onError={(e) => {
            if (!e.currentTarget.dataset.fb) {
              e.currentTarget.dataset.fb = "1";
              e.currentTarget.src = IMG_ADMIN;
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
                {isAdmin ? "Data Center" : "Direktori Motif"}
              </span>
              <span className="rounded-full bg-[#85522F] px-2.5 py-0.5 text-[11px] font-bold text-white">
                {isAdmin ? "Mode Admin" : "Mode User"}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white">
              {isAdmin ? "Pusat Data & Kesiapan Sistem" : "Direktori Motif & Wilayah Batik"}
            </h1>
            <p className="text-xs text-white/95">
              {isAdmin
                ? "Ringkasan cakupan kelas motif, sebaran asal daerah, dan kesiapan layanan sistem."
                : "Jelajahi jumlah ragam motif batik dan daerah asalnya sebelum mulai memindai."}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to="/studio"
              className="rounded-xl bg-[#85522F] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
            >
              + Pindai Foto
            </Link>
            <Link
              to="/jelajah"
              className="rounded-xl border border-white/50 bg-white/95 px-4 py-2.5 text-xs font-bold text-[#2B170A] shadow-sm transition hover:bg-white"
            >
              Jelajah Katalog
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#6E5440] uppercase">
              {isAdmin ? "Kelas Motif" : "Ragam Motif"}
            </p>
            <span className="rounded-md bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-bold text-[#85522F]">
              Katalog
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold text-[#2B170A]">{summary.totalMotif}</p>
          <p className="mt-1 text-xs text-[#6E5440]">
            {isAdmin ? "Kelas motif siap dikenali" : "Motif batik tersedia untuk dipindai"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#6E5440] uppercase">Asal Daerah</p>
            <span className="rounded-md bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-bold text-[#85522F]">
              Wilayah
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-extrabold text-[#2B170A]">{summary.totalRegion}</p>
          <p className="mt-1 text-xs text-[#6E5440]">Sebaran daerah budaya</p>
        </div>

        <div className="rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-wider text-[#6E5440] uppercase">
              {isAdmin ? "Kesiapan Layanan" : "Status Studio"}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Aktif
            </span>
          </div>
          <p className="mt-2.5 text-lg font-bold text-[#2B170A]">
            {isAdmin ? "Model & Katalog Sinkron" : "Siap Pemindaian"}
          </p>
          <p className="mt-1 text-xs text-[#6E5440]">
            {isAdmin ? "Akses penuh diagnostik & laporan" : "Deteksi motif & motif serupa"}
          </p>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#E8DFD5] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:shadow-md p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#2B170A]">Sebaran Wilayah Teratas</h2>
            <p className="text-xs text-[#6E5440]">
              {isAdmin
                ? "Distribusi motif per wilayah pada katalog referensi saat ini."
                : "Wilayah dengan jumlah motif terbanyak pada katalog."}
            </p>
          </div>
          <Link
            to="/jelajah"
            className="rounded-xl border border-[#E8DFD5] bg-[#FAF8F5] px-3 py-1.5 text-xs font-bold text-[#85522F] transition hover:bg-[#F5F0EA]"
          >
            Lihat Semua Motif
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {summary.topRegions.map(([region, count]) => {
            const pct = Math.max(20, Math.round((count / summary.maxCount) * 100));
            return (
              <div
                key={region}
                title={region}
                className="space-y-2 rounded-2xl border border-[#E8DFD5] bg-[#FAF8F5]/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#85522F]/55 hover:bg-white hover:shadow-xs p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-[#2B170A]">{region}</span>
                  <span className="shrink-0 rounded-full border border-[#E8DFD5] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#85522F]">
                    {count} motif
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8DFD5]/80">
                  <div
                    className="h-full rounded-full bg-[#85522F] transition-all duration-300"
                    style={{ width: pct + "%" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}