import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { KATALOG } from "../data/katalogMotif";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import BatikMatchLogo from "../components/BatikMatchLogo";
import {
  ambilAktivitas,
  ambilDaftarPengguna,
  ambilKoleksi,
  ambilStatistik,
  ambilUmpanBalik,
  BackendMati,
  hapusMotif,
  SesiHabis,
  tambahFotoMotif,
  tambahMotif,
  tandaiUmpanBalikSelesai,
} from "../api/admin";

const LABEL_AKSI = {
  register: { teks: "Daftar", kelas: "bg-emerald-700/15 text-emerald-950 border border-emerald-800/20" },
  login: { teks: "Login", kelas: "bg-sky-700/15 text-sky-950 border border-sky-800/20" },
  scan: { teks: "Pindai", kelas: "bg-[#AD7559]/20 text-[#5A341B] border border-[#AD7559]/30" },
  feedback: { teks: "Feedback", kelas: "bg-purple-700/15 text-purple-950 border border-purple-800/20" },
  admin_login: { teks: "Admin", kelas: "bg-[#432912]/15 text-[#432912] border border-[#432912]/20" },
};

function bersihkanSlug(teks = "") {
  return String(teks)
    .toLowerCase()
    .replace(/^batik[\s_-]+/, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalisasiKunci(teks = "") {
  return bersihkanSlug(teks).replace(/-/g, "");
}

function daftarKandidatGambar(motif) {
  const kandidat = [];
  const tambah = (u) => {
    if (!u || typeof u !== "string") return;
    const bersih = u.startsWith("http") || u.startsWith("/") ? u : `/${u.replace(/^\.?\//, "")}`;
    if (!kandidat.includes(bersih)) kandidat.push(bersih);
  };

  const kId = normalisasiKunci(motif?.id);
  const kNama = normalisasiKunci(motif?.nama);

  const cocokKatalog = KATALOG.find((k) => {
    const cId = normalisasiKunci(k.id);
    const cNama = normalisasiKunci(k.nama);
    return (
      (kId && (cId === kId || cNama === kId)) ||
      (kNama && (cNama === kNama || cId === kNama))
    );
  });

  if (cocokKatalog?.gambar) tambah(cocokKatalog.gambar);

  const slugDasar = bersihkanSlug(motif?.nama || motif?.id || "");
  const slugPolos = normalisasiKunci(motif?.nama || motif?.id || "");

  if (slugDasar) tambah(`/motif/${slugDasar}.jpg`);
  if (slugPolos) tambah(`/motif/${slugPolos}.jpg`);
  if (kId) tambah(`/motif/${kId}.jpg`);

  if (typeof motif?.gambar === "string" && motif.gambar.trim()) {
    tambah(motif.gambar.trim());
  }

  return kandidat;
}

function formatWaktu(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function GambarKartuAdmin({ motif }) {
  const [idx, setIdx] = useState(0);
  const kandidat = daftarKandidatGambar(motif);
  const src = kandidat[idx] || null;

  return (
    <div className="relative h-36 w-full overflow-hidden bg-[#2E190B]">
      {src ? (
        <img
          src={src}
          alt={motif?.nama || "Motif batik"}
          onError={() => setIdx((prev) => prev + 1)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      ) : (
        <div
          className="h-full w-full opacity-80"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 120 120'%3E%3Cg fill='none' stroke='%23E5BFA9' stroke-width='1.5'%3E%3Cellipse cx='60' cy='32' rx='14' ry='24'/%3E%3Cellipse cx='60' cy='88' rx='14' ry='24'/%3E%3Cellipse cx='32' cy='60' rx='24' ry='14'/%3E%3Cellipse cx='88' cy='60' rx='24' ry='14'/%3E%3Ccircle cx='60' cy='60' r='8'/%3E%3C/g%3E%3C/svg%3E")`,
            backgroundSize: "72px 72px",
          }}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#241206]/85 via-[#241206]/20 to-transparent" />

      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
        <span className="truncate rounded-full border border-white/25 bg-black/40 px-2.5 py-0.5 text-[10px] font-bold text-[#F4D5B8] backdrop-blur-md">
          {motif.daerah}
        </span>
        {typeof motif.jumlah_gambar === "number" && (
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md ${motif.jumlah_gambar >= 20 ? "border-emerald-300/35 bg-emerald-950/60 text-emerald-200" : "border-amber-300/35 bg-amber-950/65 text-amber-200"}`}
          >
            {motif.jumlah_gambar} foto &bull; {motif.jumlah_gambar >= 20 ? "Siap" : "Perlu Foto"}
          </span>
        )}
      </div>

      <h3 className="absolute bottom-3 left-3.5 right-3.5 truncate text-base font-extrabold text-white drop-shadow-xs">
        {motif.nama}
      </h3>
    </div>
  );
}
export default function AdminDashboardPage() {
  const nav = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { tampilkanToast } = useToast();
  const [tab, setTab] = useState("dataset");
  const [modeApi, setModeApi] = useState(true);
  const [memuat, setMemuat] = useState(true);

  const [stats, setStats] = useState({
    total_queries: 0,
    total_motifs: KATALOG.length,
    total_users: 0,
    feedback_positif: 0,
    feedback_negatif: 0,
    pencarian_tidak_dikenal: 0,
  });

  const [daftarMotif, setDaftarMotif] = useState(KATALOG);
  const [namaBaru, setNamaBaru] = useState("");
  const [daerahBaru, setDaerahBaru] = useState("");
  const [ciriBaru, setCiriBaru] = useState("");
  const [uploadingId, setUploadingId] = useState(null);
  const [kataKunci, setKataKunci] = useState("");
  const [filterGaleri, setFilterGaleri] = useState("semua");
  const [editMotif, setEditMotif] = useState(null);
  const [editNama, setEditNama] = useState("");
  const [editDaerah, setEditDaerah] = useState("");
  const [editCiri, setEditCiri] = useState("");

  const [feedbackList, setFeedbackList] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [activityList, setActivityList] = useState([]);

  async function muatSemua() {
    setMemuat(true);
    try {
      const [st, kol, fb, us, act] = await Promise.all([
        ambilStatistik(),
        ambilKoleksi(),
        ambilUmpanBalik(),
        ambilDaftarPengguna(),
        ambilAktivitas(),
      ]);
      setModeApi(true);
      setStats(st);
      setDaftarMotif(kol);
      setFeedbackList(fb);
      setUsersList(us);
      setActivityList(act);
    } catch (err) {
      if (err instanceof SesiHabis) {
        logout();
        tampilkanToast(err.message, "error");
        nav("/admin/login");
        return;
      }
      if (err instanceof BackendMati) {
        setModeApi(false);
        const lokalFb = JSON.parse(localStorage.getItem("batikmatch_feedback_v1") || "[]");
        setFeedbackList(
          lokalFb.map((x) => ({
            query_id: String(x.id),
            motif_nama: x.motif,
            cocok: x.status === "Akurat",
            created_at: x.waktu,
            skor: 0.92,
          }))
        );
      }
    } finally {
      setMemuat(false);
    }
  }

  useEffect(() => {
    if (!isAdmin) return;
    muatSemua();
  }, [isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleTambahMotif(e) {
    e.preventDefault();
    if (!namaBaru.trim() || !daerahBaru.trim()) {
      tampilkanToast("Nama motif dan daerah asal wajib diisi.", "error");
      return;
    }

    if (modeApi) {
      try {
        const baru = await tambahMotif({
          nama: namaBaru.trim(),
          daerah: daerahBaru.trim(),
          ciri: ciriBaru.trim() || `Motif batik tradisional khas ${daerahBaru.trim()}.`,
        });
        setDaftarMotif([baru, ...daftarMotif]);
        setStats((s) => ({ ...s, total_motifs: s.total_motifs + 1 }));
        setNamaBaru("");
        setDaerahBaru("");
        setCiriBaru("");
        tampilkanToast(`${baru.nama} berhasil disimpan ke server backend.`);
      } catch (err) {
        if (err instanceof SesiHabis) {
          logout();
          nav("/admin/login");
          return;
        }
        tampilkanToast(err.message, "error");
      }
    } else {
      const itemBaru = {
        id: namaBaru.toLowerCase().replace(/\s+/g, "-"),
        nama: namaBaru.trim(),
        daerah: daerahBaru.trim(),
        ciri: ciriBaru.trim() || `Motif batik tradisional khas ${daerahBaru.trim()}.`,
        tambahan: true,
      };
      setDaftarMotif([itemBaru, ...daftarMotif]);
      setNamaBaru("");
      setDaerahBaru("");
      setCiriBaru("");
      tampilkanToast(`${itemBaru.nama} ditambahkan (Mode Simulasi Lokal).`);
    }
  }

  function bukaEditMotif(motif) {
    setEditMotif(motif);
    setEditNama(motif.nama || "");
    setEditDaerah(motif.daerah || "");
    setEditCiri(motif.ciri || "");
  }

  function handleSimpanEditMotif(e) {
    e.preventDefault();
    if (!editMotif) return;
    if (!editNama.trim() || !editDaerah.trim()) {
      tampilkanToast("Nama motif dan daerah asal wajib diisi.", "error");
      return;
    }
    setDaftarMotif((prev) =>
      prev.map((item) =>
        item.id === editMotif.id
          ? {
              ...item,
              nama: editNama.trim(),
              daerah: editDaerah.trim(),
              ciri: editCiri.trim() || item.ciri,
            }
          : item
      )
    );
    tampilkanToast(`Metadata ${editNama.trim()} diperbarui.`);
    setEditMotif(null);
  }

  async function handleUploadFotoReferensi(motifId, file) {
    if (!file) return;
    if (!modeApi) {
      tampilkanToast("Nyalakan server backend untuk mengunggah gambar referensi galeri.", "error");
      return;
    }
    setUploadingId(motifId);
    try {
      const updated = await tambahFotoMotif(motifId, file);
      setDaftarMotif((prev) => prev.map((m) => (m.id === motifId ? updated : m)));
      tampilkanToast(`Foto ditambahkan ke ${updated.nama}! Siap dikenali tanpa retrain.`);
    } catch (err) {
      if (err instanceof SesiHabis) {
        logout();
        nav("/admin/login");
        return;
      }
      tampilkanToast(err.message, "error");
    } finally {
      setUploadingId(null);
    }
  }

  async function handleHapusMotif(motif) {
    if (modeApi) {
      try {
        await hapusMotif(motif.id);
        setDaftarMotif(daftarMotif.filter((x) => x.id !== motif.id));
        setStats((s) => ({ ...s, total_motifs: Math.max(0, s.total_motifs - 1) }));
        tampilkanToast(`${motif.nama} dihapus dari server.`);
      } catch (err) {
        if (err instanceof SesiHabis) {
          logout();
          nav("/admin/login");
          return;
        }
        tampilkanToast(err.message, "error");
      }
    } else {
      setDaftarMotif(daftarMotif.filter((x) => x.id !== motif.id));
      tampilkanToast(`${motif.nama} dihapus (Mode Lokal).`);
    }
  }

  async function handleSelesaiFeedback(queryId) {
    if (modeApi) {
      try {
        await tandaiUmpanBalikSelesai(queryId);
        setFeedbackList((prev) => prev.filter((f) => f.query_id !== queryId));
        tampilkanToast("Laporan feedback ditandai selesai ditinjau.");
      } catch (err) {
        if (err instanceof SesiHabis) {
          logout();
          nav("/admin/login");
          return;
        }
        tampilkanToast(err.message, "error");
      }
    } else {
      const sisa = feedbackList.filter((f) => f.query_id !== queryId);
      setFeedbackList(sisa);
      tampilkanToast("Feedback dihapus dari daftar lokal.");
    }
  }

  const kartuStatistik = [
    { label: "Total Kelas", nilai: daftarMotif.length, warna: "text-[#432912]", target: "dataset" },
    { label: "Kolektor", nilai: usersList.length, warna: "text-[#6E4224]", target: "aktivitas" },
    { label: "Total Pindai", nilai: stats.total_queries, warna: "text-[#2D1A0B]", target: "aktivitas" },
    { label: "Feedback Akurat", nilai: stats.feedback_positif, warna: "text-emerald-800", target: "feedback" },
    { label: "Tidak Dikenal", nilai: stats.pencarian_tidak_dikenal, warna: "text-amber-800", target: "aktivitas" },
  ];

  return (
    <div className="min-h-screen p-5 text-[#432912] sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header Editorial Ringan dengan Ornamen Batik Kawung Samar */}
        <header className="relative overflow-hidden rounded-[28px] border border-[#D8B898]/80 bg-[#432912] px-5 py-5 text-white shadow-[0_14px_34px_rgba(43,23,10,0.12)] sm:px-6">
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSsImEMAGlmE4dl4-zah_OxmKxlRycx7UTSt090AItcjw&s=10"
            alt=""
            aria-hidden="true"
            onError={(e) => {
              if (!e.currentTarget.dataset.fb) {
                e.currentTarget.dataset.fb = "1";
                e.currentTarget.src = "https://cdn-1.timesmedia.co.id/images/2023/10/02/batik-9.jpg";
              }
            }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#2B170A]/75 via-[#2B170A]/45 to-[#2B170A]/25"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-white/95 px-2.5 py-1.5 shadow-2xs">
                <BatikMatchLogo size={36} showTagline={false} />
              </div>
              <div className="h-9 w-px bg-white/25" />
              <div className="[text-shadow:0_2px_10px_rgba(43,23,10,0.85)]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold tracking-widest text-[#F5D6C3] uppercase">
                    Panel Kurator &bull; {user?.email || user?.nama}
                  </span>
                  <span
                    className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold " + (modeApi ? "bg-emerald-500/25 text-emerald-100 border border-emerald-300/35" : "bg-amber-400/25 text-amber-100 border border-amber-300/35")}
                  >
                    <span
                      className={"h-1.5 w-1.5 rounded-full " + (modeApi ? "bg-emerald-300" : "bg-amber-200")}
                    />
                    {modeApi ? "Terhubung Backend" : "Mode Lokal"}
                  </span>
                </div>
                <h1 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  Dashboard Manajemen Wastra
                </h1>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/studio"
                className="rounded-full border border-white/40 bg-white/95 px-4 py-2 text-xs font-bold text-[#2B170A] shadow-2xs transition hover:bg-white"
              >
                Buka Studio
              </Link>
              <button
                type="button"
                onClick={() => {
                  keluar();
                  tampilkanToast("Berhasil keluar dari akun.");
                  navigate("/", { replace: true });
                }}
                className="rounded-full bg-[#85522F] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#9B623B]"
              >
                Keluar
              </button>
            </div>
          </div>
        </header>

        {/* Kartu Ringkasan Statistik */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-5">
          {kartuStatistik.map((item) => {
            const aktif = tab === item.target;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setTab(item.target)}
                className={`glass-card-motion rounded-2xl border border-[#C59C8A]/45 bg-white/75 p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:bg-white/95 ${
                  aktif ? "ring-2 ring-[#AD7559]" : ""
                }`}
              >
                <span className="block text-[10px] font-bold tracking-wider text-[#85522F] uppercase">
                  {item.label}
                </span>
                <p className={`mt-1 text-2xl font-extrabold tracking-tight ${item.warna}`}>
                  {item.nilai}
                </p>
              </button>
            );
          })}
        </div>

        {/* Switcher Tab Admin & Aksi Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 rounded-full border border-[#C59C8A]/40 bg-white/65 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setTab("dataset")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === "dataset"
                  ? "bg-[#AD7559] text-white shadow-xs"
                  : "text-[#432912]/75 hover:text-[#432912]"
              }`}
            >
              Kelola Kelas &amp; Galeri ({daftarMotif.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("feedback")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === "feedback"
                  ? "bg-[#AD7559] text-white shadow-xs"
                  : "text-[#432912]/75 hover:text-[#432912]"
              }`}
            >
              Moderasi Feedback ({feedbackList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("aktivitas")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                tab === "aktivitas"
                  ? "bg-[#AD7559] text-white shadow-xs"
                  : "text-[#432912]/75 hover:text-[#432912]"
              }`}
            >
              Pengguna &amp; Aktivitas ({usersList.length})
            </button>
          </div>

          <button
            type="button"
            onClick={muatSemua}
            disabled={memuat}
            className="rounded-full border border-[#C59C8A]/70 bg-white/90 px-4 py-2 text-xs font-bold text-[#432912] shadow-2xs transition hover:bg-white disabled:opacity-60"
          >
            {memuat ? "Menyegarkan..." : "Segarkan Data"}
          </button>
        </div>

        {memuat ? (
          <div className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] rounded-[28px] p-10 text-center text-xs font-bold text-[#85522F]">
            Memuat data dari server BatikMatch...
          </div>
        ) : tab === "dataset" ? (
          <>
            {/* Form Tambah Kelas Baru */}
            <form
              onSubmit={handleTambahMotif}
              className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] rounded-[28px] border border-[#C59C8A]/45 p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider text-[#85522F] uppercase">
                  Tambah Kelas Motif Baru
                </span>
                <span className="text-[11px] text-[#432912]/60">
                  Lengkapi nama, daerah asal, dan ciri ornamen
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1.3fr_auto]">
                <input
                  type="text"
                  placeholder="Nama Motif (mis. Batik Nitik)"
                  value={namaBaru}
                  onChange={(e) => setNamaBaru(e.target.value)}
                  className="rounded-2xl border border-[#C59C8A]/60 bg-white/90 px-4 py-2.5 text-xs font-medium text-[#432912] placeholder:text-[#432912]/45 focus:border-[#AD7559] focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Daerah Asal (mis. Yogyakarta)"
                  value={daerahBaru}
                  onChange={(e) => setDaerahBaru(e.target.value)}
                  className="rounded-2xl border border-[#C59C8A]/60 bg-white/90 px-4 py-2.5 text-xs font-medium text-[#432912] placeholder:text-[#432912]/45 focus:border-[#AD7559] focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Ciri Visual Utama"
                  value={ciriBaru}
                  onChange={(e) => setCiriBaru(e.target.value)}
                  className="rounded-2xl border border-[#C59C8A]/60 bg-white/90 px-4 py-2.5 text-xs font-medium text-[#432912] placeholder:text-[#432912]/45 focus:border-[#AD7559] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#AD7559] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
                >
                  + Tambah Kelas Baru
                </button>
              </div>
            </form>

            {/* Grid Kartu Kelas Motif Bergambar Asli */}
            <section className="space-y-4">
              <div className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#C59C8A]/45 p-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#432912]">
                    Katalog Kelas Motif &amp; Galeri Referensi
                  </h2>
                  <p className="text-xs text-[#432912]/65">
                    Unggah foto referensi tambahan langsung ke setiap kelas motif tanpa perlu melatih ulang model
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Cari motif atau daerah..."
                    value={kataKunci}
                    onChange={(e) => setKataKunci(e.target.value)}
                    className="rounded-full border border-[#C59C8A]/60 bg-white/90 px-4 py-1.5 text-xs font-medium text-[#432912] placeholder:text-[#432912]/45 focus:border-[#AD7559] focus:bg-white focus:outline-none"
                  />
                  <div className="inline-flex rounded-full bg-[#432912]/[0.07] p-0.5 text-[11px] font-bold">
                    {[
                      { id: "semua", teks: "Semua" },
                      { id: "siap", teks: "Siap (>=20)" },
                      { id: "minim", teks: "Perlu Foto" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilterGaleri(opt.id)}
                        className={`rounded-full px-3 py-1 transition ${
                          filterGaleri === opt.id
                            ? "bg-[#85522F] text-white"
                            : "text-[#432912]/75 hover:text-[#432912]"
                        }`}
                      >
                        {opt.teks}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {(() => {
                const totalFotoGaleri = daftarMotif.reduce(
                  (acc, item) => acc + (typeof item.jumlah_gambar === "number" ? item.jumlah_gambar : 0),
                  0
                );
                const unknownRate =
                  stats.total_queries > 0
                    ? ((stats.pencarian_tidak_dikenal / stats.total_queries) * 100).toFixed(1)
                    : "0.0";
                const q = kataKunci.trim().toLowerCase();
                const hasilFilter = daftarMotif.filter((m) => {
                  const cocokTeks =
                    !q ||
                    String(m.nama || "").toLowerCase().includes(q) ||
                    String(m.daerah || "").toLowerCase().includes(q);
                  const jml = typeof m.jumlah_gambar === "number" ? m.jumlah_gambar : null;
                  const cocokGaleri =
                    filterGaleri === "semua" ||
                    jml === null ||
                    (filterGaleri === "siap" ? jml >= 20 : jml < 20);
                  return cocokTeks && cocokGaleri;
                });

                if (hasilFilter.length === 0) {
                  return (
                    <div className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] rounded-[24px] border border-[#C59C8A]/45 p-8 text-center text-xs font-semibold text-[#432912]/70">
                      Tidak ada kelas motif yang cocok dengan pencarian atau filter saat ini.
                    </div>
                  );
                }

                return (
                  <div className="space-y-4">
                    <div className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C59C8A]/40 px-4 py-3 text-xs">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="font-semibold text-[#432912]">
                          Total Foto Galeri: <strong className="font-extrabold text-[#85522F]">{totalFotoGaleri}</strong> citra
                        </span>
                        <span className="hidden h-3.5 w-px bg-[#432912]/15 sm:inline-block" />
                        <span className="font-semibold text-[#432912]">
                          Rasio Tidak Dikenal: <strong className="font-extrabold text-amber-800">{unknownRate}%</strong> ({stats.pencarian_tidak_dikenal}/{stats.total_queries})
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-[#432912]/65">
                        Menampilkan {hasilFilter.length} dari {daftarMotif.length} kelas
                      </span>
                    </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {hasilFilter.map((m) => (
                      <article
                        key={m.id}
                        className="glass-card-motion group flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#C59C8A]/50 bg-white/80 shadow-xs"
                      >
                        <div>
                          <GambarKartuAdmin motif={m} />
                          <div className="p-4 pb-2">
                            <p className="line-clamp-2 text-xs leading-relaxed text-[#432912]/75">
                              {m.ciri}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 p-4 pt-2">
                          <Link
                            to="/hasil"
                            state={{ contohId: m.id }}
                            className="rounded-full border border-[#C59C8A]/60 bg-white/90 px-3 py-2 text-[11px] font-bold text-[#432912] transition hover:bg-white"
                          >
                            Detail
                          </Link>
                          <button
                            type="button"
                            onClick={() => bukaEditMotif(m)}
                            className="rounded-full border border-[#C59C8A]/60 bg-white/90 px-3 py-2 text-[11px] font-bold text-[#6E4224] transition hover:bg-white"
                          >
                            Edit
                          </button>

                          <label className="flex-1 cursor-pointer rounded-full border border-[#C59C8A]/70 bg-[#FFFFFF] py-2 text-center text-[11px] font-bold text-[#432912] transition hover:border-[#AD7559] hover:bg-[#AD7559] hover:text-white">
                            {uploadingId === m.id ? "Mengunggah..." : "+ Foto Referensi"}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={uploadingId === m.id}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = "";
                                handleUploadFotoReferensi(m.id, f);
                              }}
                            />
                          </label>

                          {(m.tambahan || !modeApi) && (
                            <button
                              type="button"
                              onClick={() => handleHapusMotif(m)}
                              className="rounded-full bg-red-900/10 px-3.5 py-2 text-[11px] font-bold text-red-800 transition hover:bg-red-900/20"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                  </div>
                );
              })()}
            </section>

            {editMotif && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#241206]/55 p-4 backdrop-blur-xs">
                <form
                  onSubmit={handleSimpanEditMotif}
                  className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] w-full max-w-md space-y-4 rounded-[28px] border border-[#C59C8A]/60 bg-[#FFFFFF] p-6 text-[#432912] shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-[#432912]/10 pb-3">
                    <div>
                      <span className="text-[10px] font-bold tracking-wider text-[#85522F] uppercase">
                        Kurasi Metadata Motif
                      </span>
                      <h3 className="text-base font-extrabold">{editMotif.nama}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditMotif(null)}
                      className="rounded-full px-2.5 py-1 text-xs font-bold text-[#432912]/70 hover:bg-[#432912]/10"
                    >
                      &times;
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#432912]/80">
                        Nama Motif
                      </label>
                      <input
                        type="text"
                        value={editNama}
                        onChange={(e) => setEditNama(e.target.value)}
                        className="w-full rounded-2xl border border-[#C59C8A]/60 bg-white px-4 py-2 text-xs font-medium focus:border-[#AD7559] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#432912]/80">
                        Daerah Asal
                      </label>
                      <input
                        type="text"
                        value={editDaerah}
                        onChange={(e) => setEditDaerah(e.target.value)}
                        className="w-full rounded-2xl border border-[#C59C8A]/60 bg-white px-4 py-2 text-xs font-medium focus:border-[#AD7559] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#432912]/80">
                        Ciri Visual Utama
                      </label>
                      <textarea
                        rows={3}
                        value={editCiri}
                        onChange={(e) => setEditCiri(e.target.value)}
                        className="w-full rounded-2xl border border-[#C59C8A]/60 bg-white px-4 py-2 text-xs font-medium focus:border-[#AD7559] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditMotif(null)}
                      className="rounded-full border border-[#C59C8A]/70 bg-white px-4 py-2 text-xs font-bold text-[#432912]"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="rounded-full bg-[#85522F] px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#6D4123]"
                    >
                      Simpan Perubahan
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        ) : tab === "feedback" ? (
          <div className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] rounded-[28px] border border-[#C59C8A]/45 p-6">
            <h2 className="text-base font-bold text-[#432912]">Log Evaluasi Akurasi dari Pengguna</h2>
            <div className="mt-4 divide-y divide-[#432912]/10">
              {feedbackList.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#432912]/60">
                  Semua laporan evaluasi sudah ditinjau.
                </p>
              ) : (
                feedbackList.map((f) => (
                  <div key={f.query_id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                          f.cocok
                            ? "bg-emerald-700/15 text-emerald-900"
                            : "bg-amber-700/15 text-amber-900"
                        }`}
                      >
                        {f.cocok ? "Akurat" : "Kurang Tepat"}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-[#432912]">
                          {f.motif_nama || f.motif_id || "Hasil Pencarian"}{" "}
                          {typeof f.skor === "number" && `(${f.skor.toFixed(2)})`}
                        </p>
                        <p className="text-[10px] text-[#432912]/55">
                          ID: {f.query_id?.slice(0, 8)} &bull; {formatWaktu(f.created_at)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelesaiFeedback(f.query_id)}
                      className="rounded-full border border-[#C59C8A]/60 bg-white/85 px-3.5 py-1 text-[11px] font-bold text-[#432912] transition hover:bg-[#85522F] hover:text-white"
                    >
                      Tandai Selesai
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Daftar Akun Kolektor */}
            <div className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] rounded-[28px] border border-[#C59C8A]/45 p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#432912]">Daftar Akun Kolektor</h2>
                  <p className="text-xs text-[#432912]/60">
                    Pengguna yang sudah mendaftar di BatikMatch
                  </p>
                </div>
                <span className="rounded-full bg-[#AD7559]/15 px-3 py-1 text-xs font-bold text-[#6E4224]">
                  {usersList.length} Akun
                </span>
              </div>

              <div className="mt-4 divide-y divide-[#432912]/10">
                {!modeApi ? (
                  <p className="py-6 text-center text-xs text-[#432912]/60">
                    Nyalakan backend untuk melihat daftar akun kolektor.
                  </p>
                ) : usersList.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#432912]/60">
                    Belum ada kolektor yang mendaftar.
                  </p>
                ) : (
                  usersList.map((u) => (
                    <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                      <div>
                        <p className="text-sm font-bold text-[#432912]">{u.nama}</p>
                        <p className="text-xs text-[#432912]/70">{u.email}</p>
                      </div>
                      <div className="text-right text-[11px] text-[#432912]/70">
                        <p className="font-semibold text-[#432912]">
                          Login terakhir: {formatWaktu(u.last_login_at)}
                        </p>
                        <p>
                          Daftar: {formatWaktu(u.created_at)} &bull; {u.total_aktivitas} aktivitas
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Log Aktivitas Pengguna */}
            <div className="border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] text-[#2B170A] rounded-[28px] border border-[#C59C8A]/45 p-6">
              <div>
                <h2 className="text-base font-bold text-[#432912]">Log Aktivitas Terbaru</h2>
                <p className="text-xs text-[#432912]/60">
                  Catatan pendaftaran, login, pemindaian motif, dan umpan balik
                </p>
              </div>

              <div className="mt-4 divide-y divide-[#432912]/10">
                {!modeApi ? (
                  <p className="py-6 text-center text-xs text-[#432912]/60">
                    Nyalakan backend untuk melihat log aktivitas.
                  </p>
                ) : activityList.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#432912]/60">
                    Belum ada aktivitas tercatat.
                  </p>
                ) : (
                  activityList.map((a) => {
                    const badge = LABEL_AKSI[a.aksi] || {
                      teks: a.aksi,
                      kelas: "bg-[#432912]/10 text-[#432912]",
                    };
                    return (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${badge.kelas}`}>
                            {badge.teks}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-[#432912]">
                              {a.user_nama || "Tamu"}{" "}
                              {a.user_email && (
                                <span className="font-normal text-[#432912]/65">({a.user_email})</span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#432912]/70">{a.detail}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-[#432912]/55">
                          {formatWaktu(a.created_at)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}