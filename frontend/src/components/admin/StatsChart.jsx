export default function StatsChart({ stats }) {
  const total = stats.feedback_positif + stats.feedback_negatif || 1
  const pct = Math.round((stats.feedback_positif / total) * 100)
  return (
    <div className="card space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-batik-800">Kepuasan pengguna</h3>
        <span className="text-xs font-bold text-[#85522F]">{pct}%</span>
      </div>
      <div className="h-3.5 w-full overflow-hidden rounded-full bg-gradient-to-r from-[#F3E8DC] via-[#EAD8C5] to-[#E2CBB3] p-0.5 shadow-inner">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#7C4724] via-[#B56E42] to-[#D99B52] shadow-[0_1px_6px_rgba(181,110,66,0.35)] transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-sm text-batik-700">{pct}% umpan balik positif ({stats.feedback_positif}/{total})</p>
    </div>
  )
}