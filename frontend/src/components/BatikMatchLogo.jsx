export function BatikMatchMascot({ size = 40, className = "" }) {
  return (
    <span
      style={{ width: `${size}px`, height: `${size}px`, minWidth: `${size}px`, minHeight: `${size}px` }}
      className={`group/logo relative inline-flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#B89778] bg-[#F5EFE6] shadow-2xs transition-all duration-200 hover:border-[#85522F] hover:shadow-sm ${className}`.trim()}
    >
      <img
        src="/logo-batikmatch.jpg"
        alt="BatikMatch Logo"
        className="h-full w-full scale-120 object-cover object-center mix-blend-multiply brightness-95 contrast-105 transition-transform duration-300 group-hover/logo:scale-125 select-none"
      />
    </span>
  );
}

export default function BatikMatchLogo({ size = 40, showTagline = true }) {
  return (
    <div className="inline-flex min-w-0 items-center gap-2.5 select-none">
      <BatikMatchMascot size={size} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xl font-extrabold tracking-tight leading-snug">
          <span className="text-[#432912]">Batik</span>
          <span className="text-[#AD7559]">Match</span>
          <span className="text-xs text-[#AD7559]">✦</span>
        </div>
        {showTagline && (
          <span className="mt-0.5 block whitespace-nowrap text-[8px] font-bold tracking-[0.08em] text-[#85522F] uppercase">
            Studio Pencocokan Wastra
          </span>
        )}
      </div>
    </div>
  );
}
export function BatikLensMascotIcon({ size = 44, animated = true, glow = true, className = "" }) {
  return (
    <span
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`group/mascot relative inline-flex shrink-0 items-center justify-center select-none ${className}`.trim()}
    >
      {glow && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0.5 rounded-full bg-[#AD7559]/25 blur-md transition-opacity duration-300 group-hover/mascot:opacity-95 ${animated ? "animate-batik-mascot-halo" : "opacity-30"}`}
        />
      )}
      <img
        src="/icon-batiklens.jpg"
        alt="Maskot Kamera BatikLens"
        width={size}
        height={size}
        style={{ width: `${size}px`, height: `${size}px` }}
        className={`relative z-10 h-full w-full rounded-2xl object-contain mix-blend-multiply drop-shadow-[0_4px_10px_rgba(67,41,18,0.14)] transition-all duration-300 group-hover/mascot:scale-115 group-hover/mascot:-rotate-6 group-hover/mascot:drop-shadow-[0_8px_16px_rgba(173,117,89,0.28)] active:scale-95 ${animated ? "animate-batik-mascot" : ""}`.trim()}
      />
    </span>
  );
}
