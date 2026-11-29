import { useState } from "react";
import { Link } from "react-router-dom";
import { KATALOG, unduhDatasetCSV, unduhDatasetJSON } from "../data/katalogMotif";
import { BatikMatchMascot } from "../components/BatikMatchLogo";

const METRIK_MODEL = [
  { label: "PRECISION@5 (P@5)", nilai: "82.5%", ket: "Relevansi 5 motif teratas pada 295 citra uji (D6 EfficientNet-B0)" },
  { label: "MEAN AVERAGE PRECISION (mAP)", nilai: "73.1%", ket: "Performa retrieval seluruh peringkat (P@10 mencapai 80.8%)" },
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

const FAQ_LIST = [
  {
    tanya: "Dari mana sumber dataset 15 motif batik pada BatikMatch?",
    jawab: "Dataset referensi mengacu pada koleksi 1.326 citra bersih (1.031 latih · 295 uji) yang mencakup 15 ragam motif klasik Nusantara dari Sumatra, Jawa, Bali, hingga Papua.",
  },
  {
    tanya: "Bagaimana cara mendapatkan akurasi terbaik saat menggunakan kamera?",
    jawab: "Posisikan pola berulang kain batik di dalam kotak pemandu 1:1 dengan pencahayaan merata dan hindari lipatan tajam.",
  },
  {
    tanya: "Apa perbedaan peran Guest, Kolektor (User), dan Admin?",
    jawab: "Guest dapat memindai dan membandingkan motif secara bebas; Kolektor dapat menyimpan koleksi favorit & riwayat; Admin dapat mengelola kelas dataset motif.",
  },
  {
    tanya: "Mengapa sistem menggunakan metode CBIR (Cosine Similarity) dibanding klasifikasi biasa?",
    jawab:
      "Pendekatan Content-Based Image Retrieval (CBIR) dengan ekstraksi fitur EfficientNet-B0 memungkinkan sistem mengukur kemiripan tekstur visual secara langsung terhadap seluruh galeri referensi, sehingga tetap mampu menampilkan motif terdekat meskipun corak kain memiliki variasi warna atau pencahayaan baru.",
  },
  {
    tanya: "Apa arti metrik Precision@5 (82.5%) dan mAP (73.1%) pada hasil evaluasi?",
    jawab:
      "Precision@5 sebesar 82.5% menunjukkan bahwa rata-rata lebih dari 4 dari 5 rekomendasi motif teratas yang ditampilkan sistem benar-benar sesuai dengan kelas motif asli pada data uji, sedangkan mAP 73.1% mengukur ketepatan urutan relevansi di seluruh peringkat pencarian.",
  },
  {
    tanya: "Bagaimana jika kain batik memiliki perpaduan dua motif sekaligus?",
    jawab:
      "Sistem akan menampilkan peringkat skor kemiripan teratas beserta persentase kecocokannya. Kamu juga dapat menggunakan fitur Pemotong Gambar (Cropper 1:1) untuk memfokuskan pemindaian pada salah satu bagian ornamen utama terlebih dahulu.",
  },
];

export default function AboutPage() {
  const [faqAktif, setFaqAktif] = useState(0);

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
          <div className="flex flex-col items-center rounded-[28px] border border-[#C69C72]/80 bg-[#EAD4BC]/92 p-6 text-center shadow-md backdrop-blur-md">
            <BatikMatchMascot size={88} />
            <p className="mt-3 text-sm font-extrabold text-[#2B170A]">BatikMatch AI</p>
            <p className="mt-1 inline-block rounded-full bg-[#2B170A]/65 px-3 py-0.5 text-[11px] font-medium text-[#F9E7D2]">Maskot Lensa &amp; Canting Kawung</p>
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

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {KATALOG.map((m, idx) => (
              <Link
                key={m.id}
                to="/hasil"
                state={{ contohId: m.id }}
                className="flex items-center gap-2 rounded-xl border border-[#C59C8A]/45 bg-white/75 px-3 py-2 text-xs font-bold text-[#432912] transition hover:bg-[#AD7559] hover:text-white"
              >
                <span className="font-mono text-[10px] opacity-60">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="truncate">{m.nama.replace("Batik ", "")}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-[#D8B898] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F5] to-[#F5F0EA] p-6 text-[#2B170A] sm:p-7">
          <span className="text-[10px] font-bold tracking-wider text-[#AD7559] uppercase">
            Panduan &amp; Bantuan
          </span>
          <h2 className="font-serif mt-0.5 text-base font-bold text-[#432912]">
            Pertanyaan yang Sering Diajukan
          </h2>

          <div className="mt-4 divide-y divide-[#432912]/10">
            {FAQ_LIST.map((item, idx) => {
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