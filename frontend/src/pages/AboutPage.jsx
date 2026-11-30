import { useState } from "react";
import { Link } from "react-router-dom";
import { KATALOG, unduhDatasetCSV, unduhDatasetJSON } from "../data/katalogMotif";
import { BatikMatchMascot } from "../components/BatikMatchLogo";
import { useAuth } from "../context/AuthContext";

const METRIK_MODEL = [
  { label: "PRECISION@5 (P@5)", nilai: "78.6%", ket: "Relevansi 5 motif teratas pada 295 citra uji (D6 EfficientNet-B0)" },
  { label: "MEAN AVERAGE PRECISION (mAP)", nilai: "71.0%", ket: "Performa retrieval seluruh peringkat (P@10 mencapai 78.0%)" },
  { label: "Latensi Inferensi", nilai: "< 180 ms", ket: "Ekstraksi vektor embedding 224×224 px" },
  { label: "Dataset Kaggle", nilai: "15 Kelas", ket: "1.326 citra bersih (1.031 latih · 295 uji)" },
];

const PIPELINE = [
  {
    step: "01",
    judul: "Framing & Normalisasi Citra",
    metrik: "224 × 224 px RGB",
    isi: "Pemotongan rasio persegi 1:1 dan normalisasi kanal warna untuk menjaga kestabilan pencahayaan kamera.",
  },
  {
    step: "02",
    judul: "CNN Feature Extraction",
    metrik: "512-D Embedding",
    isi: "Blok konvolusi mengekstraksi struktur geometris makro (parang/kawung) sekaligus tekstur mikro isen-isen.",
  },
  {
    step: "03",
    judul: "Cosine Similarity Ranking",
    metrik: "L2-Normalized Vector",
    isi: "Menghitung kemiripan sudut vektor fitur terhadap 15 kelas referensi untuk menyusun peringkat prediksi.",
  },
];

const FAQ_BY_ROLE = {
  user: [
    {
      tanya: "Bagaimana cara memotret kain batik agar hasil pencocokan motif lebih akurat?",
      jawab:
        "Gunakan pencahayaan yang merata tanpa bayangan tajam atau pantulan silau, posisikan motif utama sejajar kamera, dan manfaatkan cropper 1:1 untuk memfokuskan satu pola berulang bila kain memiliki motif campuran atau ornamen padat.",
    },
    {
      tanya: "Bagaimana cara membaca hasil pencocokan kemiripan visual dan metrik evaluasi test set?",
      jawab:
        "Sistem mengurutkan kandidat motif berdasarkan kemiripan fitur visual (CBIR dengan embedding EfficientNet-B0) terhadap galeri referensi. Sebagai acuan pada data uji (295 citra, 15 kelas), performa model berada di P@5 78.6% (78.64%), P@10 78.0% (77.97%), dan mAP 71.0% (70.95%).",
    },
    {
      tanya: "Mengapa motif seperti Batik Lasem, Batik Bali, atau Batik Pala perlu dicek lebih teliti?",
      jawab:
        "Beberapa ragam motif memiliki variasi corak, pewarnaan, atau kemiripan visual lintas kelas yang lebih tinggi pada evaluasi test set sehingga skor AP atau Top-1-nya lebih menantang. Selalu bandingkan tebakan teratas dengan daftar motif serupa di bawahnya.",
    },
    {
      tanya: "Apa arti skor rendah atau status motif belum dikenal?",
      jawab:
        "Bila kemiripan berada di bawah ambang kalibrasi model (0.4612 untuk efficientnet_b0_finetuned) atau margin antar kandidat terlalu tipis, hasil perlu diperlakukan sebagai indikasi awal. Coba ambil foto ulang pada area motif yang lebih jelas atau bandingkan beberapa kandidat teratas.",
    },
    {
      tanya: "Apa perbedaan akses Guest, Kolektor (User), dan Admin/Kurator?",
      jawab:
        "Guest dapat mencoba pencocokan dan melihat katalog motif; Kolektor (User) dapat mengelola koleksi tersimpan dan riwayat pencarian; sedangkan Admin/Kurator menangani pengelolaan data motif, pemantauan feedback, dan kualitas galeri.",
    },
  ],
  admin: [
    {
      tanya: "Apa saja yang perlu diperiksa saat menambah data atau memperbarui galeri motif?",
      jawab:
        "Pastikan label kelas sesuai dengan 15 ragam motif, kualitas/resolusi citra layak pakai, serta tidak ada duplikasi berlebih atau kebocoran data (leakage) antar pembagian data latih, validasi, dan uji.",
    },
    {
      tanya: "Bagaimana memanfaatkan log feedback pengguna dan query dengan skor rendah?",
      jawab:
        "Tinjau umpan balik (cocok/tidak cocok) dan pencarian di bawah ambang untuk menemukan motif yang sering tertukar atau kurang terwakili di galeri?khususnya kelas dengan tantangan tinggi seperti Batik Lasem dan Batik Bali.",
    },
    {
      tanya: "Kapan ambang threshold dan evaluasi model perlu dikalibrasi ulang?",
      jawab:
        "Lakukan evaluasi ulang dan perbarui kalibrasi ambang (artifacts/thresholds.json, saat ini 0.4612 untuk efficientnet_b0_finetuned) setiap kali terjadi pembaruan bobot model, perubahan embedding galeri, atau penambahan kelas/distribusi data.",
    },
    {
      tanya: "Apa praktik terbaik menjaga konsistensi katalog dan riwayat operasional?",
      jawab:
        "Catat perubahan galeri atau konfigurasi secara terstruktur, hindari pencampuran data mentah belum terkurasi ke galeri utama, dan verifikasi kembali metrik evaluasi setelah perubahan signifikan.",
    },
  ],
};

export default function AboutPage() {
  const { role, isAdmin } = useAuth();
  const roleAktif = isAdmin || role === "admin" ? "admin" : "user";
  const [faqAktif, setFaqAktif] = useState(0);
  const daftarFaq = FAQ_BY_ROLE[roleAktif] || FAQ_BY_ROLE.user;

  return (
    <div className="space-y-8">
      {/* 1. Hero dengan Maskot BatikMatch & Tombol Unduh Dataset */}
      <section className="relative overflow-hidden rounded-[32px] border border-[#D4B396]/80 bg-[#DFC3A8] p-7 text-[#2B170A] shadow-[0_18px_42px_rgba(107,62,33,0.14)] sm:p-10">
        <img
          src="https://img.cnt.traveloka.com/tvlk/blog/2024/08/shutterstock_2306542419.jpg?tr=q-70,c-at_max,w-1000,h-600"
          onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/motif/gentongan.jpg"; }}
          alt="Latar kain batik Nusantara"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          loading="eager"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "linear-gradient(95deg, rgba(66, 38, 18, 0.64) 0%, rgba(92, 54, 26, 0.46) 55%, rgba(66, 38, 18, 0.36) 100%)",
          }}
          aria-hidden="true"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-semibold text-[#C59C8A] backdrop-blur-md" style={{ backgroundColor: "rgba(43, 23, 10, 0.72)", color: "#FFF8F0", borderColor: "rgba(255, 248, 240, 0.35)" }}>
              <span>✦ Arsitektur Sistem &amp; Dokumentasi Dataset</span>
            </div>
            <h1 className="font-serif relative z-20 mt-4 text-2xl font-bold tracking-tight text-white sm:text-4xl" style={{ color: "#FFFFFF" }}>
              Tentang BatikMatch
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-[#FFF8F0] sm:text-sm" style={{ color: "#FFFDF9" }}>
              BatikMatch adalah studio pengenalan dan komparasi motif batik berbasis Computer Vision (CNN + Content-Based Image Retrieval) yang dirancang untuk mendokumentasikan 15 ragam wastra Nusantara secara interaktif.
            </p>

            <div className="relative z-20 mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => unduhDatasetCSV()}
                className="rounded-full bg-[#AD7559] px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:brightness-105"
              >
                ⬇ Unduh Dataset (.CSV)
              </button>
              <button
                type="button"
                onClick={() => unduhDatasetJSON()}
                className="rounded-full border border-[#F4D5B8]/35 bg-[#2B170A]/75 px-5 py-2.5 text-xs font-bold text-white shadow-sm backdrop-blur-md transition hover:bg-[#2B170A]/90"
              >
                ⬇ Metadata (.JSON)
              </button>
              <a
                href="https://www.kaggle.com/datasets/alfanme/indonesian-batik-motifs-corak-app"
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#432912] transition hover:scale-[1.02]"
              >
                Lihat di Kaggle ↗
              </a>
            </div>
          </div>

          {/* Kartu Maskot BatikMatch */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[#D8B898]/70 bg-[#F5EFE6]/65 px-6 py-7 text-center backdrop-blur-xl">
            <BatikMatchMascot size={96} />
            <p className="mt-4 text-base font-extrabold tracking-tight text-[#432912]">
              BatikMatch
            </p>
            <p className="mt-1 text-xs font-medium text-[#85522F]">
              Pencocokan Motif &bull; CBIR
            </p>
          </div>
        </div>
      </section>

      {/* 2. Metrik Validasi Model & Dataset Card */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {METRIK_MODEL.map((m) => (
          <div key={m.label} className="card-motion motion-breath motion-reveal rounded-2xl border border-[#D8B898] bg-gradient-to-br from-[#F7E9D9] via-[#FAF8F5] to-[#E4C7A8] p-5 text-[#2B170A]">
            <span className="text-[10px] font-bold tracking-wider text-[#85522F] uppercase">
              {m.label}
            </span>
            <p className="mt-1.5 text-xl font-extrabold text-[#2B170A]">{m.nilai}</p>
            <p className="mt-1 text-[11px] leading-snug text-[#4E2E17]/80">{m.ket}</p>
          </div>
        ))}
      </section>

      {/* 3. Pipeline Arsitektur CNN */}
      <section className="grid gap-5 lg:grid-cols-3">
        {PIPELINE.map((p) => (
          <div key={p.step} className="card-motion motion-tilt motion-reveal rounded-[26px] border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] p-6 text-[#2B170A]">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#AD7559] text-sm font-bold text-white">
                {p.step}
              </span>
              <span className="rounded-full bg-white/80 px-3 py-1 font-mono text-[10px] font-bold text-[#85522F]">
                {p.metrik}
              </span>
            </div>
            <h2 className="font-serif mt-4 text-base font-bold text-[#432912]">{p.judul}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#432912]/75">{p.isi}</p>
          </div>
        ))}
      </section>

      {/* 4. Daftar 15 Kelas Dataset & FAQ */}
      <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-[28px] border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] p-6 text-[#2B170A] sm:p-7">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold tracking-wider text-[#AD7559] uppercase">
                Struktur Kelas Dataset
              </span>
              <h2 className="font-serif mt-0.5 text-base font-bold text-[#432912]">
                15 Label Kelas Motif Terdaftar
              </h2>
            </div>
            <Link to="/jelajah" className="text-xs font-bold text-[#AD7559] hover:underline">
              Katalog Lengkap &rarr;
            </Link>
          </div>

          <p className="mt-1 text-xs text-[#432912]/65">
            Pilih motif untuk membuka contoh hasil pencocokan.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {KATALOG.map((m, idx) => {
              const labelMotif = m.nama.replace(/^Batik\s+/i, "");
              const gbrLokal = `/motif/${m.id}.jpg`;
              const temaKartu = [
                {
                  card: "border-[#D8B898]",
                  overlay: "bg-gradient-to-br from-white/10 via-[#FAF8F5]/15 to-[#EAD2B5]/25",
                  badge: "bg-[#FAF8F5]/95 text-[#6E4223] shadow-xs",
                },
                {
                  card: "border-[#DFB8A6]",
                  overlay: "bg-gradient-to-br from-white/10 via-[#FAF8F5]/15 to-[#EBC8B7]/25",
                  badge: "bg-[#FAF8F5]/95 text-[#7A3E26] shadow-xs",
                },
                {
                  card: "border-[#BFD2C2]",
                  overlay: "bg-gradient-to-br from-white/10 via-[#FAF8F5]/15 to-[#CEE3D1]/25",
                  badge: "bg-[#FAF8F5]/95 text-[#2F5738] shadow-xs",
                },
                {
                  card: "border-[#C2CDE0]",
                  overlay: "bg-gradient-to-br from-white/10 via-[#FAF8F5]/15 to-[#C8D6EA]/25",
                  badge: "bg-[#FAF8F5]/95 text-[#2B4268] shadow-xs",
                },
              ][idx % 4];

              return (
                <Link
                  key={m.id}
                  to="/hasil"
                  state={{ contohId: m.id }}
                  className={`group relative flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl border bg-[#FAF8F5] p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#432912]/60 hover:shadow-sm ${temaKartu.card}`}
                >
                  <img
                    src={gbrLokal}
                    alt={labelMotif}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      if (m.gambar) {
                        e.currentTarget.src = m.gambar;
                      }
                    }}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-85"
                    loading="lazy"
                  />
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-white/5 ${temaKartu.overlay}`}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${temaKartu.badge}`}>
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="rounded-full bg-[#FAF8F5]/95 px-2.5 py-0.5 text-[10px] font-semibold text-[#432912] shadow-xs transition group-hover:bg-[#432912] group-hover:text-white">
                      Buka &rarr;
                    </span>
                  </div>
                  <p className="relative z-10 mt-3 inline-block w-fit rounded-lg bg-[#FAF8F5]/95 px-2.5 py-0.5 text-xs font-bold leading-snug text-[#432912] shadow-xs">
                    {labelMotif}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>

<div className="rounded-[28px] border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] p-6 text-[#2B170A] sm:p-7">
          <span className="text-[10px] font-bold tracking-wider text-[#AD7559] uppercase">
            Panduan &amp; Bantuan
          </span>
          <h2 className="font-serif mt-0.5 text-base font-bold text-[#432912]">
            Pertanyaan yang Sering Diajukan
          </h2>

          <p className="mt-2 text-[11px] font-medium text-[#432912]/65">
            {roleAktif === "admin"
              ? "Mode Admin / Kurator: fokus pada kurasi data, feedback, dan kalibrasi ambang"
              : "Mode Pengguna: fokus pada pemindaian motif, skor kemiripan, dan riwayat"}
          </p>

          <div className="mt-4 divide-y divide-[#432912]/10">
            {daftarFaq.map((item, idx) => {
              const terbuka = faqAktif === idx;
              return (
                <div key={item.tanya} className="py-3.5 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    onClick={() => setFaqAktif(terbuka ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-xs font-bold text-[#432912]"
                  >
                    <span>{item.tanya}</span>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E6DDD3]/70 text-xs">
                      {terbuka ? "−" : "+"}
                    </span>
                  </button>
                  {terbuka && (
                    <p className="mt-2 text-xs leading-relaxed text-[#432912]/75">
                      {item.jawab}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
