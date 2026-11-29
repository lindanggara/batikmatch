import { useRef, useState } from "react";

const MAKS_MB = 10;

const CONTOH_MOTIF = [
  { id: "kawung", nama: "Kawung", src: "/motif/kawung.jpg" },
  { id: "parang", nama: "Parang", src: "/motif/parang.jpg" },
  { id: "megamendung", nama: "Megamendung", src: "/motif/megamendung.jpg" },
  { id: "sekar-jagad", nama: "Sekar Jagad", src: "/motif/sekar-jagad.jpg" },
];

// Props: onFile(file) dipanggil saat foto valid dipilih. onCamera() opsional untuk tombol kamera.
// Kalau komponen lama memakai nama prop lain (onSelect / onChange), tetap dikenali.
export default function UploadBox({ onFile, onSelect, onChange, onCamera, disabled }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [memuatContoh, setMemuatContoh] = useState(null);
  const kirim = onFile || onSelect || onChange;

  function proses(file) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("File harus berupa foto (JPG atau PNG).");
      return;
    }
    if (file.size > MAKS_MB * 1024 * 1024) {
      setError(`Ukuran foto maksimal ${MAKS_MB} MB.`);
      return;
    }
    kirim?.(file);
  }

  async function pilihContoh(item) {
    if (disabled || memuatContoh) return;
    setError("");
    setMemuatContoh(item.id);
    try {
      const res = await fetch(item.src);
      if (!res.ok) throw new Error("Gagal memuat contoh motif.");
      const blob = await res.blob();
      const tipe = blob.type && blob.type.startsWith("image/") ? blob.type : "image/jpeg";
      const file = new File([blob], `${item.id}.jpg`, { type: tipe });
      kirim?.(file);
    } catch {
      setError(`Contoh ${item.nama} gagal dimuat. Coba unggah foto manual.`);
    } finally {
      setMemuatContoh(null);
    }
  }

  return (
    <section
      aria-label="Unggah foto batik"
      className="pola-ceplok rounded-[32px] p-2.5"
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); proses(e.dataTransfer.files?.[0]); }}
    >
      <div
        className={`flex flex-col items-center gap-4 rounded-3xl bg-kain px-6 py-8 ${
          drag ? "ring-4 ring-malam" : ""
        }`}
      >
        <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-nila text-malam">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
        </span>

        <button
          type="button"
          disabled={disabled}
          onClick={() => (onCamera ? onCamera() : inputRef.current?.click())}
          className="h-[52px] w-full rounded-full bg-malam text-lg font-semibold text-nila disabled:opacity-50"
        >
          Ambil Foto
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="h-12 w-full rounded-full border-2 border-nila font-semibold text-nila disabled:opacity-50"
        >
          Pilih dari Galeri
        </button>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => { proses(e.target.files?.[0]); e.target.value = ""; }}
        />

        <p className="text-center text-sm text-mute">JPG, PNG, atau WEBP • Maksimal {MAKS_MB} MB</p>

        <div className="w-full border-t border-nila/15 pt-4">
          <p className="mb-2.5 text-center text-[11px] font-bold tracking-wider text-mute uppercase">
            Uji Coba Cepat Contoh Motif
          </p>
          <div className="grid grid-cols-4 gap-2">
            {CONTOH_MOTIF.map((item) => {
              const sedangDimuat = memuatContoh === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled || Boolean(memuatContoh)}
                  onClick={() => pilihContoh(item)}
                  className="group flex flex-col items-center gap-1.5 rounded-2xl border border-nila/15 bg-white/70 p-1.5 text-center transition hover:-translate-y-0.5 hover:border-nila/40 hover:bg-white disabled:opacity-50"
                >
                  <img
                    src={item.src}
                    alt={item.nama}
                    className="h-11 w-full rounded-xl object-cover"
                    loading="lazy"
                  />
                  <span className="w-full truncate text-[10px] font-bold text-malam">
                    {sedangDimuat ? "..." : item.nama}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-2 text-center text-sm font-medium text-red-800">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}