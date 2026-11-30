import { confidenceLabel, persen } from '../utils/formatScore'

const BADGE_STYLE = {
  tinggi: 'bg-emerald-100 text-emerald-800',
  menengah: 'bg-amber-100 text-amber-800',
  perlu_verifikasi: 'bg-rose-100 text-rose-800',
}

const BADGE_TEXT = {
  tinggi: 'Keandalan Kelas Tinggi',
  menengah: 'Keandalan Kelas Menengah',
  perlu_verifikasi: 'Perlu Verifikasi Tambahan',
}

export default function PredictionCard({ terdeteksi, belumDikenal }) {
  if (belumDikenal) {
    return (
      <div className="card border-amber-200 bg-amber-50">
        <h3 className="font-semibold text-amber-800">Motif belum dikenal</h3>
        <p className="mt-1 text-sm text-amber-700">
          Kemungkinan motif ini belum ada di basis data. Coba foto dari sudut lain, atau jelajahi motif serupa di bawah.
        </p>
      </div>
    )
  }
  if (!terdeteksi) return null

  const evalInfo = terdeteksi.evaluasi_kelas
  const tingkat = evalInfo?.tingkat_keandalan
  const perluCekUlang =
    tingkat === 'perlu_verifikasi' || (typeof evalInfo?.top1_benar === 'number' && evalInfo.top1_benar < 0.65)

  return (
    <div className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-batik-500">Tebakan motif</p>
          <h2 className="text-2xl font-bold text-batik-800">{terdeteksi.label}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-batik-100 px-3 py-1 text-xs font-semibold text-batik-700">
            {confidenceLabel(terdeteksi.confidence)} · {persen(terdeteksi.confidence)}
          </span>
          {tingkat && (
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE_STYLE[tingkat] || 'bg-slate-100 text-slate-700'}`}>
              {BADGE_TEXT[tingkat] || tingkat}
            </span>
          )}
        </div>
      </div>

      {evalInfo && (
        <p className="mt-2 text-xs text-slate-600">
          Acuan uji test set (n={evalInfo.n_query}): AP {evalInfo.ap} · Top-1 {persen(evalInfo.top1_benar)} · P@5 {evalInfo.p_at_5}
        </p>
      )}

      {perluCekUlang && (
        <p className="mt-2 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">
          Motif ini memiliki variasi visual atau skor evaluasi uji yang lebih menantang. Bandingkan juga dengan kandidat motif serupa di bawah.
        </p>
      )}
    </div>
  )
}
