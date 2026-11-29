export default function KepalaHalaman({ judul, sub, children }) {
  return (
    <header className="relative overflow-hidden rounded-[28px] bg-[#2B170A] px-7 pb-14 pt-10 text-white shadow-lg lg:rounded-[32px] lg:px-14 lg:pb-16 lg:pt-14">
      <img
        src="/motif/kraton.jpg" onError={(e) => { e.currentTarget.style.display = 'none'; }}
        alt="Latar kain batik klasik khas Jawa"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-65"
        loading="lazy"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(120deg, rgba(43,23,10,0.88) 0%, rgba(67,41,18,0.72) 55%, rgba(43,23,10,0.82) 100%)",
        }}
        aria-hidden="true"
      />
      <div className="relative z-10">
        <h1 className="font-display text-5xl font-semibold leading-none text-white lg:text-6xl">{judul}</h1>
        {sub && <p className="mt-3 max-w-xl text-white/85 lg:text-lg">{sub}</p>}
        {children}
      </div>
      <div className="pita-tumpal relative z-10 mt-6" aria-hidden="true" />
    </header>
  );
}